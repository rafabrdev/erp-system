import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

/**
 * Enum de roles do sistema
 * Hierarquia: master > admin > support > client
 */
export enum Role {
  MASTER = 'master',
  ADMIN = 'admin',
  SUPPORT = 'support',
  CLIENT = 'client'
}

/**
 * Hierarquia de roles
 * Cada role tem um nível de autorização
 * Quanto maior o número, maior a autorização
 */
export const roleHierarchy: Record<string, number> = {
  [Role.MASTER]: 100,
  [Role.ADMIN]: 75,
  [Role.SUPPORT]: 50,
  [Role.CLIENT]: 25
};

/**
 * Permissões específicas por role
 * Define ações que cada role pode executar
 */
export const rolePermissions: Record<string, string[]> = {
  [Role.MASTER]: [
    'all', // Acesso total
    'system.manage',
    'users.manage',
    'users.delete',
    'users.changeRole',
    'reports.full',
    'settings.manage',
    'logs.view',
    'backup.manage'
  ],
  [Role.ADMIN]: [
    'users.manage',
    'users.changeRole', // Pode alterar roles até support
    'tickets.manage',
    'reports.view',
    'settings.view',
    'chat.moderate',
    'announcements.manage'
  ],
  [Role.SUPPORT]: [
    'tickets.view',
    'tickets.respond',
    'tickets.close',
    'chat.access',
    'users.view',
    'reports.basic',
    'kb.manage' // Knowledge base
  ],
  [Role.CLIENT]: [
    'tickets.create',
    'tickets.viewOwn',
    'chat.access',
    'profile.view',
    'profile.edit',
    'kb.view'
  ]
};

/**
 * Verifica se um role tem uma permissão específica
 */
export function hasPermission(role: string, permission: string): boolean {
  const permissions = rolePermissions[role] || [];
  
  // Master tem acesso a tudo
  if (permissions.includes('all')) {
    return true;
  }
  
  // Verifica permissão exata
  if (permissions.includes(permission)) {
    return true;
  }
  
  // Verifica permissões wildcard (ex: users.* para users.view)
  const permissionParts = permission.split('.');
  for (let i = permissionParts.length; i > 0; i--) {
    const wildcardPermission = permissionParts.slice(0, i - 1).join('.') + '.*';
    if (permissions.includes(wildcardPermission)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Verifica se um role tem autorização maior ou igual a outro
 */
export function hasMinimumRole(userRole: string, requiredRole: string): boolean {
  const userLevel = roleHierarchy[userRole] || 0;
  const requiredLevel = roleHierarchy[requiredRole] || 100;
  
  return userLevel >= requiredLevel;
}

/**
 * Middleware para verificar se o usuário tem o role mínimo necessário
 * @param minimumRole Role mínimo necessário
 */
export function requireRole(minimumRole: Role | string) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Verifica se o usuário está autenticado
      if (!req.user) {
        throw new AppError('Usuário não autenticado', 401);
      }

      // Verifica se o usuário tem o role mínimo
      if (!hasMinimumRole(req.user.role, minimumRole)) {
        logger.warn('Acesso negado - Role insuficiente', {
          userId: req.user.id,
          userRole: req.user.role,
          requiredRole: minimumRole,
          path: req.path,
          method: req.method,
          ip: req.ip
        });
        
        throw new AppError(
          `Acesso negado. Role mínimo necessário: ${minimumRole}`,
          403
        );
      }

      // Log de acesso autorizado
      logger.info('Acesso autorizado por role', {
        userId: req.user.id,
        userRole: req.user.role,
        requiredRole: minimumRole,
        path: req.path
      });

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Middleware para verificar se o usuário tem uma permissão específica
 * @param permission Permissão necessária
 */
export function requirePermission(permission: string) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Verifica se o usuário está autenticado
      if (!req.user) {
        throw new AppError('Usuário não autenticado', 401);
      }

      // Verifica se o usuário tem a permissão
      if (!hasPermission(req.user.role, permission)) {
        logger.warn('Acesso negado - Permissão insuficiente', {
          userId: req.user.id,
          userRole: req.user.role,
          requiredPermission: permission,
          path: req.path,
          method: req.method,
          ip: req.ip
        });
        
        throw new AppError(
          `Acesso negado. Permissão necessária: ${permission}`,
          403
        );
      }

      // Log de acesso autorizado
      logger.info('Acesso autorizado por permissão', {
        userId: req.user.id,
        userRole: req.user.role,
        permission,
        path: req.path
      });

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Middleware para verificar múltiplas permissões (OR)
 * O usuário precisa ter pelo menos uma das permissões
 */
export function requireAnyPermission(...permissions: string[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Usuário não autenticado', 401);
      }

      const hasAnyPermission = permissions.some(permission => 
        hasPermission(req.user!.role, permission)
      );

      if (!hasAnyPermission) {
        logger.warn('Acesso negado - Nenhuma das permissões necessárias', {
          userId: req.user.id,
          userRole: req.user.role,
          requiredPermissions: permissions,
          path: req.path,
          method: req.method,
          ip: req.ip
        });
        
        throw new AppError(
          `Acesso negado. Necessária uma das permissões: ${permissions.join(', ')}`,
          403
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Middleware para verificar múltiplas permissões (AND)
 * O usuário precisa ter todas as permissões
 */
export function requireAllPermissions(...permissions: string[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Usuário não autenticado', 401);
      }

      const missingPermissions = permissions.filter(permission => 
        !hasPermission(req.user!.role, permission)
      );

      if (missingPermissions.length > 0) {
        logger.warn('Acesso negado - Permissões faltando', {
          userId: req.user.id,
          userRole: req.user.role,
          missingPermissions,
          path: req.path,
          method: req.method,
          ip: req.ip
        });
        
        throw new AppError(
          `Acesso negado. Permissões faltando: ${missingPermissions.join(', ')}`,
          403
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Middleware para permitir que usuários acessem apenas seus próprios recursos
 * ou recursos que tenham permissão para gerenciar
 */
export function requireOwnershipOrRole(ownerIdParam: string, minimumRole: Role) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Usuário não autenticado', 401);
      }

      const resourceOwnerId = req.params[ownerIdParam] || req.body[ownerIdParam];
      const isOwner = resourceOwnerId === req.user.id;
      const hasRole = hasMinimumRole(req.user.role, minimumRole);

      if (!isOwner && !hasRole) {
        logger.warn('Acesso negado - Não é proprietário nem tem role suficiente', {
          userId: req.user.id,
          userRole: req.user.role,
          resourceOwnerId,
          requiredRole: minimumRole,
          path: req.path,
          method: req.method,
          ip: req.ip
        });
        
        throw new AppError(
          'Acesso negado. Você não tem permissão para acessar este recurso.',
          403
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Middleware dinâmico baseado em condições customizadas
 */
export function dynamicAuthorization(
  authorizationFunction: (req: Request) => boolean | Promise<boolean>
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Usuário não autenticado', 401);
      }

      const isAuthorized = await authorizationFunction(req);

      if (!isAuthorized) {
        logger.warn('Acesso negado - Autorização dinâmica falhou', {
          userId: req.user.id,
          userRole: req.user.role,
          path: req.path,
          method: req.method,
          ip: req.ip
        });
        
        throw new AppError('Acesso negado', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Middleware para verificar se usuário pode alterar role de outro usuário
 */
export function canChangeUserRole(targetRole: string): boolean {
  return (req: Request): boolean => {
    if (!req.user) return false;

    const userRole = req.user.role;

    // Master pode alterar qualquer role
    if (userRole === Role.MASTER) {
      return true;
    }

    // Admin pode alterar roles abaixo dele
    if (userRole === Role.ADMIN) {
      return targetRole === Role.SUPPORT || targetRole === Role.CLIENT;
    }

    // Outros roles não podem alterar roles
    return false;
  };
}

/**
 * Helper para verificar se usuário pode executar ação em outro usuário
 */
export function canActOnUser(actorRole: string, targetRole: string): boolean {
  // Não pode agir em roles superiores
  return hasMinimumRole(actorRole, targetRole);
}

/**
 * Middleware para APIs públicas que registram tentativas
 */
export function publicApiTracker(apiName: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    logger.info('Acesso a API pública', {
      apiName,
      path: req.path,
      method: req.method,
      ip: req.ip,
      userAgent: req.get('user-agent'),
      userId: req.user?.id || 'anonymous'
    });
    
    next();
  };
}

export default {
  Role,
  roleHierarchy,
  rolePermissions,
  hasPermission,
  hasMinimumRole,
  requireRole,
  requirePermission,
  requireAnyPermission,
  requireAllPermissions,
  requireOwnershipOrRole,
  dynamicAuthorization,
  canChangeUserRole,
  canActOnUser,
  publicApiTracker
};
