import { Op } from 'sequelize';
import { User, UserRole, RefreshToken, logger } from '../models';
import { hashPassword, comparePassword, generateSecureToken } from '../utils/bcrypt';
import { 
  generateAccessToken, 
  generateRefreshToken as generateJWT, 
  verifyToken,
  calculateExpirationDate
} from '../utils/jwt';
import {
  RegisterInput,
  LoginInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  VerifyEmailInput,
  ChangePasswordInput,
  UpdateProfileInput,
  RefreshTokenInput
} from '../validators/authSchemas';

/**
 * Authentication Service
 * Handles all authentication-related business logic
 */
class AuthService {
  /**
   * Register a new user
   */
  async register(data: RegisterInput, ipAddress?: string) {
    try {
      // Check if user already exists
      const existingUser = await User.findOne({
        where: { email: data.email.toLowerCase() }
      });

      if (existingUser) {
        if (!existingUser.emailVerified) {
          throw new Error('Email already registered but not verified. Please check your email for verification link.');
        }
        throw new Error('Email already registered');
      }

      // Hash password
      const hashedPassword = await hashPassword(data.password);

      // Generate email verification token
      const emailVerificationToken = await generateSecureToken();

      // Create user
      const user = await User.create({
        name: data.name,
        email: data.email.toLowerCase(),
        password: hashedPassword,
        role: UserRole.CLIENT,
        emailVerificationToken,
        marketingConsent: data.marketingConsent || false
      });

      // Log user registration
      logger.info('User registered', {
        userId: user.id,
        email: user.email,
        ipAddress
      });

      // Generate tokens
      const accessToken = generateAccessToken(user);
      const refreshTokenRecord = await this.createRefreshToken(user.id, ipAddress);

      return {
        success: true,
        message: 'Registration successful. Please check your email to verify your account.',
        user: user.toPublicJSON(),
        accessToken,
        refreshToken: refreshTokenRecord.token,
        emailVerificationToken // In production, send this via email instead
      };
    } catch (error) {
      logger.error('Registration error:', error);
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(data: LoginInput, ipAddress?: string) {
    try {
      // Find user by email
      const user = await User.findOne({
        where: { 
          email: data.email.toLowerCase(),
          isActive: true
        }
      });

      if (!user) {
        throw new Error('Invalid email or password');
      }

      // Check if account is locked
      if (user.isLocked()) {
        const lockTime = user.lockedUntil ? new Date(user.lockedUntil).toISOString() : '';
        throw new Error(`Account is locked. Please try again after ${lockTime}`);
      }

      // Verify password
      const isPasswordValid = await comparePassword(data.password, user.password);

      if (!isPasswordValid) {
        await user.incrementLoginAttempts();
        throw new Error('Invalid email or password');
      }

      // Check if email is verified
      if (!user.emailVerified) {
        throw new Error('Please verify your email before logging in');
      }

      // Reset login attempts and update last login
      await user.resetLoginAttempts();
      await user.updateLastLogin();

      // Revoke existing refresh tokens if not remember me
      if (!data.rememberMe) {
        await RefreshToken.update(
          { revokedAt: new Date() },
          { where: { userId: user.id, revokedAt: null } }
        );
      }

      // Generate tokens
      const accessToken = generateAccessToken(user);
      const refreshTokenRecord = await this.createRefreshToken(user.id, ipAddress);

      // Log successful login
      logger.info('User logged in', {
        userId: user.id,
        email: user.email,
        ipAddress
      });

      return {
        success: true,
        message: 'Login successful',
        user: user.toPublicJSON(),
        accessToken,
        refreshToken: refreshTokenRecord.token
      };
    } catch (error) {
      logger.error('Login error:', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(data: RefreshTokenInput, ipAddress?: string) {
    try {
      // Verify refresh token
      const decoded = verifyToken(data.refreshToken);
      
      if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type');
      }

      // Find refresh token in database
      const storedToken = await RefreshToken.findOne({
        where: { 
          token: data.refreshToken,
          userId: decoded.userId
        },
        include: [{ model: User, as: 'user' }]
      });

      if (!storedToken) {
        throw new Error('Refresh token not found');
      }

      if (!storedToken.isActive()) {
        throw new Error('Refresh token is expired or revoked');
      }

      const user = storedToken.user;
      
      if (!user || !user.isActive) {
        throw new Error('User not found or inactive');
      }

      // Rotate refresh token (revoke old, create new)
      await storedToken.revoke(ipAddress, 'token-rotation');
      
      // Generate new tokens
      const accessToken = generateAccessToken(user);
      const newRefreshToken = await this.createRefreshToken(user.id, ipAddress);

      logger.info('Token refreshed', {
        userId: user.id,
        ipAddress
      });

      return {
        success: true,
        accessToken,
        refreshToken: newRefreshToken.token,
        user: user.toPublicJSON()
      };
    } catch (error) {
      logger.error('Token refresh error:', error);
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout(userId: string, refreshToken?: string, ipAddress?: string) {
    try {
      // Revoke specific refresh token or all user tokens
      if (refreshToken) {
        const token = await RefreshToken.findOne({
          where: { token: refreshToken, userId }
        });
        
        if (token) {
          await token.revoke(ipAddress, 'user-logout');
        }
      } else {
        // Revoke all active refresh tokens for the user
        await RefreshToken.update(
          { 
            revokedAt: new Date(),
            revokedByIp: ipAddress 
          },
          { 
            where: { 
              userId, 
              revokedAt: null 
            } 
          }
        );
      }

      logger.info('User logged out', {
        userId,
        ipAddress
      });

      return {
        success: true,
        message: 'Logout successful'
      };
    } catch (error) {
      logger.error('Logout error:', error);
      throw error;
    }
  }

  /**
   * Request password reset
   */
  async forgotPassword(data: ForgotPasswordInput, ipAddress?: string) {
    try {
      const user = await User.findOne({
        where: { 
          email: data.email.toLowerCase(),
          isActive: true
        }
      });

      // Don't reveal if user exists for security
      if (!user) {
        return {
          success: true,
          message: 'If the email exists, a password reset link has been sent'
        };
      }

      // Generate reset token
      const resetToken = await generateSecureToken();
      const resetExpires = new Date();
      resetExpires.setHours(resetExpires.getHours() + 1); // Token expires in 1 hour

      // Save reset token
      user.passwordResetToken = resetToken;
      user.passwordResetExpires = resetExpires;
      await user.save();

      logger.info('Password reset requested', {
        userId: user.id,
        email: user.email,
        ipAddress
      });

      // In production, send email with reset link
      return {
        success: true,
        message: 'If the email exists, a password reset link has been sent',
        resetToken // Remove this in production
      };
    } catch (error) {
      logger.error('Forgot password error:', error);
      throw error;
    }
  }

  /**
   * Reset password with token
   */
  async resetPassword(data: ResetPasswordInput, ipAddress?: string) {
    try {
      const user = await User.findOne({
        where: {
          passwordResetToken: data.token,
          passwordResetExpires: {
            [Op.gt]: new Date()
          },
          isActive: true
        }
      });

      if (!user) {
        throw new Error('Invalid or expired reset token');
      }

      // Hash new password
      const hashedPassword = await hashPassword(data.password);

      // Update user password and clear reset token
      user.password = hashedPassword;
      user.passwordResetToken = null;
      user.passwordResetExpires = null;
      user.loginAttempts = 0;
      user.lockedUntil = null;
      await user.save();

      // Revoke all refresh tokens for security
      await RefreshToken.update(
        { 
          revokedAt: new Date(),
          revokedByIp: ipAddress 
        },
        { 
          where: { 
            userId: user.id, 
            revokedAt: null 
          } 
        }
      );

      logger.info('Password reset successful', {
        userId: user.id,
        ipAddress
      });

      return {
        success: true,
        message: 'Password reset successful. Please login with your new password.'
      };
    } catch (error) {
      logger.error('Reset password error:', error);
      throw error;
    }
  }

  /**
   * Verify email with token
   */
  async verifyEmail(data: VerifyEmailInput, ipAddress?: string) {
    try {
      const user = await User.findOne({
        where: {
          emailVerificationToken: data.token,
          emailVerified: false,
          isActive: true
        }
      });

      if (!user) {
        throw new Error('Invalid or expired verification token');
      }

      // Verify email
      user.emailVerified = true;
      user.emailVerificationToken = null;
      await user.save();

      logger.info('Email verified', {
        userId: user.id,
        email: user.email,
        ipAddress
      });

      return {
        success: true,
        message: 'Email verified successfully. You can now login.'
      };
    } catch (error) {
      logger.error('Email verification error:', error);
      throw error;
    }
  }

  /**
   * Change password for logged-in user
   */
  async changePassword(userId: string, data: ChangePasswordInput, ipAddress?: string) {
    try {
      const user = await User.findByPk(userId);

      if (!user || !user.isActive) {
        throw new Error('User not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await comparePassword(data.currentPassword, user.password);

      if (!isCurrentPasswordValid) {
        throw new Error('Current password is incorrect');
      }

      // Hash new password
      const hashedPassword = await hashPassword(data.newPassword);

      // Update password
      user.password = hashedPassword;
      await user.save();

      // Revoke all refresh tokens for security
      await RefreshToken.update(
        { 
          revokedAt: new Date(),
          revokedByIp: ipAddress 
        },
        { 
          where: { 
            userId: user.id, 
            revokedAt: null 
          } 
        }
      );

      logger.info('Password changed', {
        userId: user.id,
        ipAddress
      });

      return {
        success: true,
        message: 'Password changed successfully. Please login again with your new password.'
      };
    } catch (error) {
      logger.error('Change password error:', error);
      throw error;
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, data: UpdateProfileInput) {
    try {
      const user = await User.findByPk(userId);

      if (!user || !user.isActive) {
        throw new Error('User not found');
      }

      // Check if email is being changed and if it's already in use
      if (data.email && data.email !== user.email) {
        const existingUser = await User.findOne({
          where: { email: data.email.toLowerCase() }
        });

        if (existingUser) {
          throw new Error('Email already in use');
        }

        // If email changes, require re-verification
        user.email = data.email.toLowerCase();
        user.emailVerified = false;
        user.emailVerificationToken = await generateSecureToken();
      }

      // Update name if provided
      if (data.name) {
        user.name = data.name;
      }

      await user.save();

      logger.info('Profile updated', {
        userId: user.id,
        changes: Object.keys(data)
      });

      return {
        success: true,
        message: data.email ? 'Profile updated. Please verify your new email address.' : 'Profile updated successfully',
        user: user.toPublicJSON(),
        emailVerificationToken: user.emailVerificationToken // Remove in production
      };
    } catch (error) {
      logger.error('Update profile error:', error);
      throw error;
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string) {
    try {
      const user = await User.findByPk(userId);

      if (!user || !user.isActive) {
        throw new Error('User not found');
      }

      return user.toPublicJSON();
    } catch (error) {
      logger.error('Get user error:', error);
      throw error;
    }
  }

  /**
   * Create a refresh token
   */
  private async createRefreshToken(userId: string, ipAddress?: string): Promise<RefreshToken> {
    const tokenId = await generateSecureToken();
    const token = generateJWT(userId, tokenId);
    const expiresAt = calculateExpirationDate(process.env.JWT_REFRESH_EXPIRES_IN || '7d');

    const refreshToken = await RefreshToken.create({
      token,
      userId,
      expiresAt,
      createdByIp: ipAddress
    });

    return refreshToken;
  }

  /**
   * Clean up expired tokens
   */
  async cleanupExpiredTokens() {
    try {
      const result = await RefreshToken.destroy({
        where: {
          expiresAt: {
            [Op.lt]: new Date()
          }
        }
      });

      logger.info(`Cleaned up ${result} expired tokens`);
      return result;
    } catch (error) {
      logger.error('Token cleanup error:', error);
      throw error;
    }
  }
}

// Export singleton instance
export default new AuthService();
export { AuthService };
