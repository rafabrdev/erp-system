import { useAuthStore } from '../stores/authStore';

/**
 * Hook personalizado para autenticação
 * Centraliza todas as funcionalidades de autenticação
 */
export function useAuth() {
  const {
    user,
    isAuthenticated,
    isLoading,
    isInitialized,
    login,
    register,
    logout,
    updateProfile,
    refreshUser,
    initialize,
  } = useAuthStore();

  // Verifica se o usuário tem um role específico
  const hasRole = (role: string | string[]): boolean => {
    if (!user) return false;
    
    const roles = Array.isArray(role) ? role : [role];
    return roles.includes(user.role);
  };

  // Verifica se o usuário tem acesso baseado na hierarquia de roles
  const canAccess = (minimumRole: 'client' | 'support' | 'admin' | 'master'): boolean => {
    if (!user) return false;
    
    const roleHierarchy = {
      master: 4,
      admin: 3,
      support: 2,
      client: 1,
    };
    
    const userLevel = roleHierarchy[user.role] || 0;
    const requiredLevel = roleHierarchy[minimumRole] || 0;
    
    return userLevel >= requiredLevel;
  };

  // Verifica se o usuário é admin ou master
  const isAdmin = (): boolean => {
    return canAccess('admin');
  };

  // Verifica se o usuário é master
  const isMaster = (): boolean => {
    return user?.role === 'master';
  };

  // Verifica se o usuário é support ou superior
  const isSupport = (): boolean => {
    return canAccess('support');
  };

  // Verifica se o email foi verificado
  const isEmailVerified = (): boolean => {
    return user?.emailVerified || false;
  };

  // Verifica se a conta está ativa
  const isAccountActive = (): boolean => {
    return user?.isActive || false;
  };

  return {
    // Estado
    user,
    isAuthenticated,
    isLoading,
    isInitialized,
    
    // Ações
    login,
    register,
    logout,
    updateProfile,
    refreshUser,
    initialize,
    
    // Helpers de permissão
    hasRole,
    canAccess,
    isAdmin,
    isMaster,
    isSupport,
    isEmailVerified,
    isAccountActive,
  };
}

export default useAuth;
