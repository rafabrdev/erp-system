import { Request, Response, NextFunction } from 'express';
import { verifyToken, decodeToken } from '../utils/jwt';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';
import { User } from '../models/User';

/**
 * Interface para o payload do JWT
 */
export interface JWTPayload {
  id: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

/**
 * Middleware de autenticação
 * Verifica se o usuário possui um token JWT válido
 */
export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Extrai o token do header Authorization
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      throw new AppError('Token não fornecido', 401);
    }

    // Verifica formato do header (Bearer token)
    const parts = authHeader.split(' ');
    
    if (parts.length !== 2) {
      throw new AppError('Formato de token inválido', 401);
    }

    const [scheme, token] = parts;

    if (!/^Bearer$/i.test(scheme)) {
      throw new AppError('Token mal formatado', 401);
    }

    // Verifica e decodifica o token
    const decoded = verifyToken(token) as JWTPayload;

    // Verifica se o usuário ainda existe no banco
    const user = await User.findByPk(decoded.id, {
      attributes: ['id', 'email', 'role', 'isActive', 'emailVerified']
    });

    if (!user) {
      throw new AppError('Usuário não encontrado', 401);
    }

    // Verifica se a conta está ativa
    if (!user.isActive) {
      logger.warn('Tentativa de acesso com conta inativa', {
        userId: user.id,
        email: user.email,
        ip: req.ip
      });
      throw new AppError('Conta inativa', 403);
    }

    // Adiciona informações do usuário na requisição
    req.user = {
      id: user.id,
      email: user.email,
      role: user.role
    };

    // Log de acesso bem-sucedido
    logger.debug('Autenticação bem-sucedida', {
      userId: user.id,
      email: user.email,
      role: user.role,
      path: req.path,
      method: req.method
    });

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }

    // Erros específicos do JWT
    if (error instanceof Error) {
      if (error.name === 'TokenExpiredError') {
        return next(new AppError('Token expirado', 401));
      }
      if (error.name === 'JsonWebTokenError') {
        return next(new AppError('Token inválido', 401));
      }
    }

    logger.error('Erro na autenticação', error);
    return next(new AppError('Erro na autenticação', 401));
  }
}

/**
 * Middleware de autenticação opcional
 * Tenta autenticar o usuário, mas não bloqueia se falhar
 */
export async function optionalAuthenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return next();
    }

    const parts = authHeader.split(' ');
    
    if (parts.length !== 2) {
      return next();
    }

    const [scheme, token] = parts;

    if (!/^Bearer$/i.test(scheme)) {
      return next();
    }

    const decoded = verifyToken(token) as JWTPayload;

    const user = await User.findByPk(decoded.id, {
      attributes: ['id', 'email', 'role', 'isActive']
    });

    if (user && user.isActive) {
      req.user = {
        id: user.id,
        email: user.email,
        role: user.role
      };
    }

    next();
  } catch (error) {
    // Em caso de erro, continua sem autenticação
    logger.debug('Autenticação opcional falhou', { error });
    next();
  }
}

/**
 * Middleware para verificar se o email foi verificado
 * Deve ser usado após o middleware de autenticação
 */
export async function requireEmailVerified(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.id) {
      throw new AppError('Usuário não autenticado', 401);
    }

    const user = await User.findByPk(req.user.id, {
      attributes: ['emailVerified']
    });

    if (!user) {
      throw new AppError('Usuário não encontrado', 404);
    }

    if (!user.emailVerified) {
      throw new AppError('Email não verificado. Por favor, verifique seu email.', 403);
    }

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Middleware para extrair token de diferentes fontes
 * Útil para WebSockets ou outras situações especiais
 */
export function extractToken(req: Request): string | null {
  // 1. Tenta pegar do header Authorization
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const parts = authHeader.split(' ');
    if (parts.length === 2 && /^Bearer$/i.test(parts[0])) {
      return parts[1];
    }
  }

  // 2. Tenta pegar de query parameter
  if (req.query.token && typeof req.query.token === 'string') {
    return req.query.token;
  }

  // 3. Tenta pegar de cookie
  if (req.cookies?.accessToken) {
    return req.cookies.accessToken;
  }

  return null;
}

/**
 * Middleware para renovar token automaticamente se estiver próximo de expirar
 * Útil para melhorar UX em aplicações com sessões longas
 */
export async function autoRenewToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    
    if (!token) {
      return next();
    }

    const decoded = decodeToken(token) as JWTPayload;
    
    if (!decoded.exp) {
      return next();
    }

    // Verifica se o token expira em menos de 5 minutos
    const now = Math.floor(Date.now() / 1000);
    const timeToExpire = decoded.exp - now;
    
    if (timeToExpire < 300 && timeToExpire > 0) { // 5 minutos
      // Gera novo token
      const user = await User.findByPk(decoded.id, {
        attributes: ['id', 'email', 'role']
      });

      if (user) {
        const { generateToken } = require('../utils/jwt');
        const newToken = generateToken({
          id: user.id,
          email: user.email,
          role: user.role
        });

        // Adiciona novo token no header da resposta
        res.setHeader('X-New-Token', newToken);
        
        logger.info('Token renovado automaticamente', {
          userId: user.id,
          timeToExpire
        });
      }
    }

    next();
  } catch (error) {
    // Em caso de erro, continua normalmente
    logger.debug('Erro ao tentar renovar token', { error });
    next();
  }
}

/**
 * Middleware para verificar se o usuário é o dono do recurso
 * Útil para recursos que pertencem a usuários específicos
 */
export function isResourceOwner(resourceIdParam: string = 'id') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user?.id) {
        throw new AppError('Usuário não autenticado', 401);
      }

      const resourceId = req.params[resourceIdParam];
      const userId = req.user.id;

      // Aqui você pode adicionar lógica específica para verificar propriedade
      // Por exemplo, buscar o recurso no banco e verificar o owner_id
      
      // Por enquanto, vamos apenas verificar se o ID do recurso é igual ao ID do usuário
      // Isso funciona para recursos pessoais como perfil
      if (resourceId !== userId && req.user.role !== 'admin' && req.user.role !== 'master') {
        throw new AppError('Acesso negado. Você não é o dono deste recurso.', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

export default {
  authenticate,
  optionalAuthenticate,
  requireEmailVerified,
  extractToken,
  autoRenewToken,
  isResourceOwner
};
