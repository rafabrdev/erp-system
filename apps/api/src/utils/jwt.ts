import jsonwebtoken from 'jsonwebtoken';
import { logger } from '../config/database';
import { UserAttributes } from '../models/User';

// JWT configuration from environment
const JWT_SECRET = process.env.JWT_SECRET || 'default_secret_change_in_production';
const JWT_ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
const JWT_ISSUER = process.env.JWT_ISSUER || 'erp-api';
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || 'erp-client';

// Token payload interfaces
export interface AccessTokenPayload {
  userId: string;
  email: string;
  role: string;
  type: 'access';
}

export interface RefreshTokenPayload {
  userId: string;
  tokenId: string;
  type: 'refresh';
}

export interface DecodedToken {
  userId: string;
  email?: string;
  role?: string;
  tokenId?: string;
  type: 'access' | 'refresh';
  iat: number;
  exp: number;
  iss: string;
  aud: string | string[];
}

/**
 * Generate an access token
 * @param user - User data
 * @returns Signed JWT access token
 */
export const generateAccessToken = (user: Partial<UserAttributes>): string => {
  try {
    if (!user.id || !user.email || !user.role) {
      throw new Error('User ID, email, and role are required for access token');
    }
    
    const payload: AccessTokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      type: 'access'
    };
    
    const token = jsonwebtoken.sign(payload, JWT_SECRET, {
      expiresIn: JWT_ACCESS_EXPIRES_IN,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithm: 'HS256'
    });
    
    return token;
  } catch (error) {
    logger.error('Error generating access token:', error);
    throw new Error('Failed to generate access token');
  }
};

/**
 * Generate a refresh token
 * @param userId - User ID
 * @param tokenId - Unique token ID for tracking
 * @returns Signed JWT refresh token
 */
export const generateRefreshToken = (userId: string, tokenId: string): string => {
  try {
    if (!userId || !tokenId) {
      throw new Error('User ID and token ID are required for refresh token');
    }
    
    const payload: RefreshTokenPayload = {
      userId,
      tokenId,
      type: 'refresh'
    };
    
    const token = jsonwebtoken.sign(payload, JWT_SECRET, {
      expiresIn: JWT_REFRESH_EXPIRES_IN,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithm: 'HS256'
    });
    
    return token;
  } catch (error) {
    logger.error('Error generating refresh token:', error);
    throw new Error('Failed to generate refresh token');
  }
};

/**
 * Verify and decode a JWT token
 * @param token - JWT token to verify
 * @returns Decoded token payload
 */
export const verifyToken = (token: string): DecodedToken => {
  try {
    if (!token) {
      throw new Error('Token is required');
    }
    
    const decoded = jsonwebtoken.verify(token, JWT_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithms: ['HS256']
    }) as DecodedToken;
    
    return decoded;
  } catch (error) {
    if (error instanceof jsonwebtoken.TokenExpiredError) {
      logger.warn('Token expired:', error.message);
      throw new Error('Token has expired');
    }
    
    if (error instanceof jsonwebtoken.JsonWebTokenError) {
      logger.warn('Invalid token:', error.message);
      throw new Error('Invalid token');
    }
    
    logger.error('Error verifying token:', error);
    throw new Error('Failed to verify token');
  }
};

/**
 * Decode a token without verification (use with caution)
 * @param token - JWT token to decode
 * @returns Decoded token payload or null
 */
export const decodeToken = (token: string): DecodedToken | null => {
  try {
    if (!token) {
      return null;
    }
    
    const decoded = jsonwebtoken.decode(token) as DecodedToken;
    return decoded;
  } catch (error) {
    logger.error('Error decoding token:', error);
    return null;
  }
};

/**
 * Extract token from Authorization header
 * @param authHeader - Authorization header value
 * @returns Token string or null
 */
export const extractTokenFromHeader = (authHeader?: string): string | null => {
  if (!authHeader) {
    return null;
  }
  
  // Check for Bearer token
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  if (bearerMatch) {
    return bearerMatch[1];
  }
  
  // If no Bearer prefix, assume the entire string is the token
  return authHeader;
};

/**
 * Get token expiration time in seconds
 * @param token - JWT token
 * @returns Expiration time in seconds or null
 */
export const getTokenExpiration = (token: string): number | null => {
  try {
    const decoded = decodeToken(token);
    return decoded?.exp || null;
  } catch {
    return null;
  }
};

/**
 * Check if token is expired
 * @param token - JWT token
 * @returns True if token is expired
 */
export const isTokenExpired = (token: string): boolean => {
  const expiration = getTokenExpiration(token);
  if (!expiration) {
    return true;
  }
  
  return expiration < Math.floor(Date.now() / 1000);
};

/**
 * Calculate token expiration date
 * @param expiresIn - Expiration time string (e.g., '15m', '7d')
 * @returns Date object representing expiration time
 */
export const calculateExpirationDate = (expiresIn: string = JWT_REFRESH_EXPIRES_IN): Date => {
  const now = new Date();
  const match = expiresIn.match(/^(\d+)([smhd])$/);
  
  if (!match) {
    // Default to 7 days if invalid format
    now.setDate(now.getDate() + 7);
    return now;
  }
  
  const value = parseInt(match[1]);
  const unit = match[2];
  
  switch (unit) {
    case 's': // seconds
      now.setSeconds(now.getSeconds() + value);
      break;
    case 'm': // minutes
      now.setMinutes(now.getMinutes() + value);
      break;
    case 'h': // hours
      now.setHours(now.getHours() + value);
      break;
    case 'd': // days
      now.setDate(now.getDate() + value);
      break;
    default:
      now.setDate(now.getDate() + 7); // Default to 7 days
  }
  
  return now;
};

export default {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  decodeToken,
  extractTokenFromHeader,
  getTokenExpiration,
  isTokenExpired,
  calculateExpirationDate,
  JWT_SECRET,
  JWT_ACCESS_EXPIRES_IN,
  JWT_REFRESH_EXPIRES_IN,
  JWT_ISSUER,
  JWT_AUDIENCE
};
