import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '@/services/authService';
import { User } from '@/types/user';

/**
 * AuthContext - Gerenciamento de autenticação com Context API
 * Referências:
 * - Context7: React Context API patterns @ 2025-09-10
 * - ScopeDoc: ref_id=68c0bd5392248191acd9a4e670ac8f29 section=Authentication
 */

interface LoginData {
  email: string;
  password: string;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  lgpdConsent: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  login: (data: LoginData) => Promise<void>;
  logout: () => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  refreshUser: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Verificar token salvo ao carregar
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const savedToken = localStorage.getItem('token');
        if (savedToken) {
          setToken(savedToken);
          const userData = await authService.getProfile(savedToken);
          setUser(userData);
        }
      } catch (error) {
        console.error('Erro ao verificar autenticação:', error);
        localStorage.removeItem('token');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Login
  const login = useCallback(async (data: LoginData) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await authService.login(data);
      
      // Salvar token
      localStorage.setItem('token', response.token);
      setToken(response.token);
      setUser(response.user);
      
    } catch (error: any) {
      const message = error.response?.data?.error || 'Erro ao fazer login';
      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Register
  const register = useCallback(async (data: RegisterData) => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Validar consentimento LGPD
      if (!data.lgpdConsent) {
        throw new Error('É necessário aceitar os termos de privacidade');
      }
      
      const response = await authService.register({
        ...data,
        lgpdConsent: {
          accepted: true,
          acceptedAt: new Date().toISOString(),
          version: '1.0'
        }
      });
      
      // Salvar token
      localStorage.setItem('token', response.token);
      setToken(response.token);
      setUser(response.user);
      
    } catch (error: any) {
      const message = error.response?.data?.error || 'Erro ao criar conta';
      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Logout
  const logout = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Chamar API de logout se necessário
      if (token) {
        await authService.logout(token);
      }
      
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    } finally {
      // Limpar estado local independente do resultado
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
      setIsLoading(false);
    }
  }, [token]);

  // Atualizar dados do usuário
  const refreshUser = useCallback(async () => {
    if (!token) return;
    
    try {
      setIsLoading(true);
      const userData = await authService.getProfile(token);
      setUser(userData);
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  // Limpar erro
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Valor do contexto
  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: !!user && !!token,
    error,
    login,
    logout,
    register,
    refreshUser,
    clearError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook para usar o contexto
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return context;
};

// HOC para proteger rotas
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  allowedRoles?: string[]
) {
  return function AuthenticatedComponent(props: P) {
    const { user, isAuthenticated, isLoading } = useAuth();
    
    if (isLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      );
    }
    
    if (!isAuthenticated) {
      // Redirecionar para login
      window.location.href = '/login';
      return null;
    }
    
    if (allowedRoles && user && !allowedRoles.includes(user.role)) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-600 mb-2">Acesso Negado</h1>
            <p className="text-gray-600">Você não tem permissão para acessar esta página.</p>
          </div>
        </div>
      );
    }
    
    return <Component {...props} />;
  };
}
