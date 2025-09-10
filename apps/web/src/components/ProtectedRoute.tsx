import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  requireEmailVerified?: boolean;
  allowedRoles?: Array<'client' | 'support' | 'admin' | 'master'>;
  minimumRole?: 'client' | 'support' | 'admin' | 'master';
  redirectTo?: string;
}

/**
 * Componente para proteger rotas baseado em autenticação e roles
 * Segue o padrão do React Router v6 com loader patterns
 */
export function ProtectedRoute({
  children,
  requireAuth = true,
  requireEmailVerified = false,
  allowedRoles,
  minimumRole,
  redirectTo = '/login',
}: ProtectedRouteProps) {
  const location = useLocation();
  const {
    isAuthenticated,
    isInitialized,
    user,
    hasRole,
    canAccess,
    isEmailVerified: checkEmailVerified,
  } = useAuth();

  // Aguarda inicialização do auth store
  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Carregando...
          </p>
        </div>
      </div>
    );
  }

  // Verifica autenticação
  if (requireAuth && !isAuthenticated) {
    // Salva a localização atual para redirecionar após login
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  // Verifica verificação de email
  if (requireEmailVerified && user && !checkEmailVerified()) {
    return <Navigate to="/verify-email" state={{ from: location }} replace />;
  }

  // Verifica roles específicos
  if (allowedRoles && allowedRoles.length > 0) {
    const hasAllowedRole = allowedRoles.some(role => hasRole(role));
    if (!hasAllowedRole) {
      return <Navigate to="/access-denied" replace />;
    }
  }

  // Verifica role mínimo
  if (minimumRole && !canAccess(minimumRole)) {
    return <Navigate to="/access-denied" replace />;
  }

  return <>{children}</>;
}

/**
 * HOC para criar rotas protegidas com configurações específicas
 */
export function withProtection(
  Component: React.ComponentType,
  options: Omit<ProtectedRouteProps, 'children'> = {}
) {
  return function ProtectedComponent() {
    return (
      <ProtectedRoute {...options}>
        <Component />
      </ProtectedRoute>
    );
  };
}

/**
 * Componentes pré-configurados para diferentes níveis de acesso
 */

// Rota que requer apenas autenticação
export function AuthRequired({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requireAuth={true}>
      {children}
    </ProtectedRoute>
  );
}

// Rota que requer email verificado
export function EmailVerifiedRequired({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requireAuth={true} requireEmailVerified={true}>
      {children}
    </ProtectedRoute>
  );
}

// Rota exclusiva para clientes
export function ClientRoute({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requireAuth={true} allowedRoles={['client']}>
      {children}
    </ProtectedRoute>
  );
}

// Rota para suporte ou superior
export function SupportRoute({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requireAuth={true} minimumRole="support">
      {children}
    </ProtectedRoute>
  );
}

// Rota para admin ou superior
export function AdminRoute({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requireAuth={true} minimumRole="admin">
      {children}
    </ProtectedRoute>
  );
}

// Rota exclusiva para master
export function MasterRoute({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requireAuth={true} allowedRoles={['master']}>
      {children}
    </ProtectedRoute>
  );
}
