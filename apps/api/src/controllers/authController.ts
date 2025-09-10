import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';
import { validateInput } from '../schemas/authSchemas';
import { 
  registerSchema, 
  loginSchema, 
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  changePasswordSchema,
  updateProfileSchema
} from '../schemas/authSchemas';
import { logger } from '../utils/logger';
import { AppError } from '../utils/AppError';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: string;
      };
    }
  }
}

/**
 * Controller de Autenticação
 * Gerencia todos os endpoints relacionados à autenticação
 */
export class AuthController {
  /**
   * POST /api/auth/register
   * Registra um novo usuário
   */
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Valida dados de entrada
      const validationResult = validateInput(registerSchema, req.body);
      if (!validationResult.success) {
        throw new AppError('Dados de registro inválidos', 400, validationResult.errors);
      }

      // Registra usuário
      const result = await authService.register(validationResult.data);

      // Log de auditoria
      logger.info('Novo usuário registrado', {
        userId: result.user.id,
        email: result.user.email,
        role: result.user.role,
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      res.status(201).json({
        success: true,
        message: 'Usuário registrado com sucesso',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/login
   * Autentica um usuário
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Valida dados de entrada
      const validationResult = validateInput(loginSchema, req.body);
      if (!validationResult.success) {
        throw new AppError('Credenciais inválidas', 400, validationResult.errors);
      }

      // Adiciona informações de contexto
      const loginData = {
        ...validationResult.data,
        ip: req.ip,
        userAgent: req.get('user-agent')
      };

      // Realiza login
      const result = await authService.login(loginData);

      // Log de auditoria
      logger.info('Login realizado', {
        userId: result.user.id,
        email: result.user.email,
        role: result.user.role,
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      // Define cookie do refresh token (httpOnly)
      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 dias
      });

      res.json({
        success: true,
        message: 'Login realizado com sucesso',
        data: {
          user: result.user,
          accessToken: result.accessToken
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/refresh
   * Renova o access token usando o refresh token
   */
  async refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Pega refresh token do cookie ou body
      const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;

      if (!refreshToken) {
        throw new AppError('Refresh token não fornecido', 401);
      }

      // Valida refresh token
      const validationResult = validateInput(refreshTokenSchema, { refreshToken });
      if (!validationResult.success) {
        throw new AppError('Refresh token inválido', 401);
      }

      // Renova tokens
      const result = await authService.refreshToken(refreshToken);

      // Log de auditoria
      logger.info('Token renovado', {
        userId: result.user.id,
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      // Atualiza cookie do refresh token
      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 dias
      });

      res.json({
        success: true,
        message: 'Token renovado com sucesso',
        data: {
          user: result.user,
          accessToken: result.accessToken
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/auth/me
   * Retorna informações do usuário autenticado
   */
  async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?.id) {
        throw new AppError('Usuário não autenticado', 401);
      }

      const user = await authService.getUserById(req.user.id);

      res.json({
        success: true,
        data: { user }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/auth/profile
   * Atualiza perfil do usuário
   */
  async updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?.id) {
        throw new AppError('Usuário não autenticado', 401);
      }

      // Valida dados de entrada
      const validationResult = validateInput(updateProfileSchema, req.body);
      if (!validationResult.success) {
        throw new AppError('Dados inválidos', 400, validationResult.errors);
      }

      // Atualiza perfil
      const user = await authService.updateProfile(req.user.id, validationResult.data);

      // Log de auditoria
      logger.info('Perfil atualizado', {
        userId: req.user.id,
        updatedFields: Object.keys(validationResult.data),
        ip: req.ip
      });

      res.json({
        success: true,
        message: 'Perfil atualizado com sucesso',
        data: { user }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/logout
   * Realiza logout do usuário
   */
  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Pega refresh token do cookie ou body
      const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;

      if (refreshToken) {
        await authService.logout(refreshToken);
      }

      // Log de auditoria
      if (req.user) {
        logger.info('Logout realizado', {
          userId: req.user.id,
          ip: req.ip,
          userAgent: req.get('user-agent')
        });
      }

      // Limpa cookie
      res.clearCookie('refreshToken');

      res.json({
        success: true,
        message: 'Logout realizado com sucesso'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/forgot-password
   * Solicita redefinição de senha
   */
  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Valida dados de entrada
      const validationResult = validateInput(forgotPasswordSchema, req.body);
      if (!validationResult.success) {
        throw new AppError('Email inválido', 400, validationResult.errors);
      }

      await authService.requestPasswordReset(validationResult.data.email);

      // Log de auditoria
      logger.info('Redefinição de senha solicitada', {
        email: validationResult.data.email,
        ip: req.ip
      });

      // Resposta genérica para não vazar informações
      res.json({
        success: true,
        message: 'Se o email existir, instruções serão enviadas'
      });
    } catch (error) {
      // Não revela se o email existe ou não
      res.json({
        success: true,
        message: 'Se o email existir, instruções serão enviadas'
      });
    }
  }

  /**
   * POST /api/auth/reset-password
   * Redefine a senha usando token
   */
  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Valida dados de entrada
      const validationResult = validateInput(resetPasswordSchema, req.body);
      if (!validationResult.success) {
        throw new AppError('Dados inválidos', 400, validationResult.errors);
      }

      await authService.resetPassword(
        validationResult.data.token,
        validationResult.data.newPassword
      );

      // Log de auditoria
      logger.info('Senha redefinida', {
        ip: req.ip
      });

      res.json({
        success: true,
        message: 'Senha redefinida com sucesso'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/change-password
   * Altera senha do usuário autenticado
   */
  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?.id) {
        throw new AppError('Usuário não autenticado', 401);
      }

      // Valida dados de entrada
      const validationResult = validateInput(changePasswordSchema, req.body);
      if (!validationResult.success) {
        throw new AppError('Dados inválidos', 400, validationResult.errors);
      }

      await authService.changePassword(
        req.user.id,
        validationResult.data.currentPassword,
        validationResult.data.newPassword
      );

      // Log de auditoria
      logger.info('Senha alterada', {
        userId: req.user.id,
        ip: req.ip
      });

      res.json({
        success: true,
        message: 'Senha alterada com sucesso'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/verify-email
   * Verifica email do usuário
   */
  async verifyEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Valida dados de entrada
      const validationResult = validateInput(verifyEmailSchema, req.body);
      if (!validationResult.success) {
        throw new AppError('Token inválido', 400, validationResult.errors);
      }

      await authService.verifyEmail(validationResult.data.token);

      // Log de auditoria
      logger.info('Email verificado', {
        ip: req.ip
      });

      res.json({
        success: true,
        message: 'Email verificado com sucesso'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/resend-verification
   * Reenvia email de verificação
   */
  async resendVerification(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?.id) {
        throw new AppError('Usuário não autenticado', 401);
      }

      const user = await authService.getUserById(req.user.id);
      
      if (user.emailVerified) {
        throw new AppError('Email já verificado', 400);
      }

      // TODO: Implementar envio de email de verificação
      // await emailService.sendVerificationEmail(user);

      // Log de auditoria
      logger.info('Email de verificação reenviado', {
        userId: req.user.id,
        email: user.email,
        ip: req.ip
      });

      res.json({
        success: true,
        message: 'Email de verificação reenviado'
      });
    } catch (error) {
      next(error);
    }
  }
}

// Exporta instância do controller
export const authController = new AuthController();
