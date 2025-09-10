import rateLimit, { Options, RateLimitRequestHandler } from 'express-rate-limit';
import { Request, Response } from 'express';
import { logger } from '../utils/logger';

/**
 * Interface para opções customizadas do rate limiter
 */
interface RateLimiterOptions extends Partial<Options> {
  name?: string; // Nome do limiter para logging
  skipSuccessfulRequests?: boolean; // Pular requisições bem-sucedidas
  skipFailedRequests?: boolean; // Pular requisições falhas
  keyGenerator?: (req: Request) => string; // Função customizada para gerar chave
}

/**
 * Cria um rate limiter customizado
 * @param options Opções de configuração do rate limiter
 * @returns Middleware de rate limiting configurado
 */
export function createRateLimiter(options: RateLimiterOptions = {}): RateLimitRequestHandler {
  const {
    name = 'default',
    windowMs = 60 * 1000, // 1 minuto por padrão
    max = 100, // 100 requisições por padrão
    message = 'Muitas requisições, por favor tente novamente mais tarde.',
    standardHeaders = true,
    legacyHeaders = false,
    skipSuccessfulRequests = false,
    skipFailedRequests = false,
    keyGenerator,
    ...restOptions
  } = options;

  return rateLimit({
    windowMs,
    max,
    message: {
      error: message,
      retryAfter: windowMs / 1000,
    },
    standardHeaders,
    legacyHeaders,
    skipSuccessfulRequests,
    skipFailedRequests,
    
    // Gerador de chave customizado (por IP + rota por padrão)
    keyGenerator: keyGenerator || ((req: Request) => {
      // Considera proxy reverso se configurado
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const route = req.route?.path || req.path;
      return `${ip}:${route}`;
    }),

    // Handler customizado quando limite é atingido
    handler: (req: Request, res: Response) => {
      logger.warn('Rate limit exceeded', {
        name,
        ip: req.ip,
        path: req.path,
        method: req.method,
        userAgent: req.get('user-agent'),
        userId: (req as any).user?.id
      });

      res.status(429).json({
        success: false,
        error: message,
        retryAfter: windowMs / 1000,
        timestamp: new Date().toISOString()
      });
    },

    // Handler de erro
    onLimitReached: (req: Request, res: Response, options: Options) => {
      logger.error('Rate limit reached', {
        name,
        ip: req.ip,
        path: req.path,
        limit: options.max,
        window: options.windowMs
      });
    },

    ...restOptions
  });
}

/**
 * Rate limiters pré-configurados para diferentes casos de uso
 */

// Rate limiter geral para API
export const apiLimiter = createRateLimiter({
  name: 'api-general',
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 100, // 100 requisições por minuto
  skipSuccessfulRequests: false
});

// Rate limiter estrito para autenticação
export const authLimiter = createRateLimiter({
  name: 'auth',
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 5, // 5 tentativas por minuto
  message: 'Muitas tentativas de autenticação. Por favor, aguarde.',
  skipSuccessfulRequests: false,
  skipFailedRequests: false
});

// Rate limiter para criação de recursos
export const createLimiter = createRateLimiter({
  name: 'create-resource',
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 10, // 10 criações por minuto
  message: 'Muitas criações. Por favor, aguarde.',
  skipSuccessfulRequests: true
});

// Rate limiter para uploads
export const uploadLimiter = createRateLimiter({
  name: 'upload',
  windowMs: 5 * 60 * 1000, // 5 minutos
  max: 10, // 10 uploads por 5 minutos
  message: 'Muitos uploads. Por favor, aguarde.',
  skipSuccessfulRequests: false
});

// Rate limiter para operações sensíveis (ex: deletar conta)
export const sensitiveLimiter = createRateLimiter({
  name: 'sensitive-operation',
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 3, // 3 tentativas por 15 minutos
  message: 'Operação sensível limitada. Por favor, aguarde 15 minutos.',
  skipSuccessfulRequests: false
});

// Rate limiter por usuário autenticado
export const userLimiter = createRateLimiter({
  name: 'user-specific',
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 60, // 60 requisições por minuto por usuário
  keyGenerator: (req: Request) => {
    // Usa o ID do usuário se autenticado, senão usa IP
    const userId = (req as any).user?.id;
    if (userId) {
      return `user:${userId}`;
    }
    return req.ip || 'unknown';
  },
  skipSuccessfulRequests: false
});

// Rate limiter para WebSocket/Socket.IO
export const socketLimiter = createRateLimiter({
  name: 'websocket',
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 100, // 100 mensagens por minuto
  message: 'Muitas mensagens. Conexão limitada.',
  skipSuccessfulRequests: false
});

/**
 * Middleware para aplicar rate limiting baseado em role
 */
export function roleBasedRateLimiter(limits: Record<string, number>) {
  return createRateLimiter({
    name: 'role-based',
    windowMs: 1 * 60 * 1000,
    max: (req: Request) => {
      const userRole = (req as any).user?.role || 'guest';
      return limits[userRole] || limits.default || 60;
    },
    keyGenerator: (req: Request) => {
      const userId = (req as any).user?.id;
      const role = (req as any).user?.role || 'guest';
      if (userId) {
        return `${role}:${userId}`;
      }
      return `guest:${req.ip}`;
    }
  });
}

/**
 * Rate limiter dinâmico baseado em condições
 */
export function dynamicRateLimiter(
  condition: (req: Request) => boolean,
  strictOptions: RateLimiterOptions,
  normalOptions: RateLimiterOptions
): RateLimitRequestHandler {
  const strictLimiter = createRateLimiter(strictOptions);
  const normalLimiter = createRateLimiter(normalOptions);

  return (req: Request, res: Response, next: Function) => {
    if (condition(req)) {
      return strictLimiter(req, res, next);
    }
    return normalLimiter(req, res, next);
  };
}

// Exemplo de uso do rate limiter dinâmico
export const smartAuthLimiter = dynamicRateLimiter(
  // Condição: aplicar limite estrito se houve muitas falhas recentes
  (req: Request) => {
    // Aqui você poderia verificar um cache/banco de falhas de login
    const failedAttempts = 0; // TODO: Implementar contagem real
    return failedAttempts > 3;
  },
  // Opções estritas
  {
    name: 'auth-strict',
    windowMs: 15 * 60 * 1000,
    max: 2,
    message: 'Conta temporariamente bloqueada devido a múltiplas tentativas falhas.'
  },
  // Opções normais
  {
    name: 'auth-normal',
    windowMs: 1 * 60 * 1000,
    max: 5,
    message: 'Muitas tentativas de login.'
  }
);

export default {
  createRateLimiter,
  apiLimiter,
  authLimiter,
  createLimiter,
  uploadLimiter,
  sensitiveLimiter,
  userLimiter,
  socketLimiter,
  roleBasedRateLimiter,
  dynamicRateLimiter,
  smartAuthLimiter
};
