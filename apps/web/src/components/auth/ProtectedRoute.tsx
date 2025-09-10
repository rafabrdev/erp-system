import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { Role } from '@/types/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiresAuth?: boolean;
  requiresEmailVerified?: boolean;
  allowedRoles?: Role[];
  minimumRole?: Role;
  redirectTo?: string;
}

// Role hierarchy for minimum role checking
const roleHierarchy: Record<Role, number> = {
  'client': 1,
  'support': 2,
  'admin': 3,
  'master': 4,
};

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiresAuth = true,
  requiresEmailVerified = false,
  allowedRoles,
  minimumRole,
  redirectTo = '/login',
}) => {
  const location = useLocation();
  const { user, isAuthenticated, isLoading } = useAuthStore();

  // Wait for auth state to be loaded
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Check authentication
  if (requiresAuth && !isAuthenticated) {
    return <Navigate to={redirectTo} state={{ from: location.pathname }} replace />;
  }

  // Check email verification
  if (requiresEmailVerified && user && !user.emailVerified) {
    return <Navigate to="/verify-email" state={{ from: location.pathname }} replace />;
  }

  // Check role-based access
  if (user) {
    // Check if user has one of the allowed roles
    if (allowedRoles && allowedRoles.length > 0) {
      if (!allowedRoles.includes(user.role)) {
        return <Navigate to="/access-denied" replace />;
      }
    }

    // Check if user meets minimum role requirement
    if (minimumRole) {
      const userRoleLevel = roleHierarchy[user.role];
      const requiredRoleLevel = roleHierarchy[minimumRole];
      
      if (userRoleLevel < requiredRoleLevel) {
        return <Navigate to="/access-denied" replace />;
      }
    }
  }

  return <>{children}</>;
};

// Pre-configured protected route components for common scenarios
export const AuthRequired: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute requiresAuth requiresEmailVerified>
    {children}
  </ProtectedRoute>
);

export const ClientRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute requiresAuth requiresEmailVerified minimumRole="client">
    {children}
  </ProtectedRoute>
);

export const SupportRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute requiresAuth requiresEmailVerified minimumRole="support">
    {children}
  </ProtectedRoute>
);

export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute requiresAuth requiresEmailVerified minimumRole="admin">
    {children}
  </ProtectedRoute>
);

export const MasterRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute requiresAuth requiresEmailVerified minimumRole="master">
    {children}
  </ProtectedRoute>
);

export default ProtectedRoute;
