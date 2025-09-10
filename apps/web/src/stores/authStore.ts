import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { authService, User } from '../services/authService';
import { toast } from 'sonner';

interface AuthState {
  // Estado
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  
  // Ações
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  initialize: () => Promise<void>;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: any) => Promise<void>;
  refreshUser: () => Promise<void>;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set, get) => ({
        // Estado inicial
        user: null,
        isAuthenticated: false,
        isLoading: false,
        isInitialized: false,

        // Define o usuário
        setUser: (user) => {
          set({
            user,
            isAuthenticated: !!user,
          });
        },

        // Define loading state
        setLoading: (loading) => {
          set({ isLoading: loading });
        },

        // Inicializa a autenticação verificando tokens existentes
        initialize: async () => {
          try {
            set({ isLoading: true });

            // Verifica se há tokens válidos
            if (authService.isAuthenticated()) {
              try {
                // Tenta obter dados do usuário
                const user = await authService.getMe();
                set({
                  user,
                  isAuthenticated: true,
                });
              } catch (error) {
                // Se falhar, limpa os tokens
                authService.clearTokens();
                set({
                  user: null,
                  isAuthenticated: false,
                });
              }
            }
          } catch (error) {
            console.error('Erro ao inicializar autenticação:', error);
          } finally {
            set({ 
              isLoading: false,
              isInitialized: true 
            });
          }
        },

        // Login
        login: async (email, password, rememberMe = false) => {
          try {
            set({ isLoading: true });

            const response = await authService.login({
              email,
              password,
              rememberMe,
            });

            set({
              user: response.user,
              isAuthenticated: true,
            });

            toast.success('Login realizado com sucesso!');
          } catch (error: any) {
            toast.error(error.message || 'Erro ao fazer login');
            throw error;
          } finally {
            set({ isLoading: false });
          }
        },

        // Registro
        register: async (data) => {
          try {
            set({ isLoading: true });

            const response = await authService.register(data);

            set({
              user: response.user,
              isAuthenticated: true,
            });

            toast.success('Cadastro realizado com sucesso!');

            // Se o email não foi verificado, mostra mensagem
            if (!response.user.emailVerified) {
              toast.info('Verifique seu email para ativar sua conta');
            }
          } catch (error: any) {
            toast.error(error.message || 'Erro ao registrar');
            throw error;
          } finally {
            set({ isLoading: false });
          }
        },

        // Logout
        logout: async () => {
          try {
            set({ isLoading: true });
            
            await authService.logout();
            
            set({
              user: null,
              isAuthenticated: false,
            });

            toast.success('Logout realizado com sucesso');
          } catch (error: any) {
            toast.error('Erro ao fazer logout');
            // Limpa estado mesmo se houver erro
            set({
              user: null,
              isAuthenticated: false,
            });
          } finally {
            set({ isLoading: false });
          }
        },

        // Atualizar perfil
        updateProfile: async (data) => {
          try {
            set({ isLoading: true });

            const updatedUser = await authService.updateProfile(data);

            set({ user: updatedUser });

            toast.success('Perfil atualizado com sucesso!');
          } catch (error: any) {
            toast.error(error.message || 'Erro ao atualizar perfil');
            throw error;
          } finally {
            set({ isLoading: false });
          }
        },

        // Atualiza dados do usuário
        refreshUser: async () => {
          try {
            const user = await authService.getMe();
            set({ user });
          } catch (error) {
            console.error('Erro ao atualizar usuário:', error);
          }
        },

        // Limpa autenticação
        clearAuth: () => {
          authService.clearTokens();
          set({
            user: null,
            isAuthenticated: false,
          });
        },
      }),
      {
        name: 'auth-storage', // Nome da chave no localStorage
        partialize: (state) => ({ 
          // Persiste apenas alguns dados
          user: state.user,
          isAuthenticated: state.isAuthenticated,
        }),
      }
    ),
    {
      name: 'auth-store', // Nome para Redux DevTools
    }
  )
);

// Hooks auxiliares
export const useUser = () => useAuthStore((state) => state.user);
export const useIsAuthenticated = () => useAuthStore((state) => state.isAuthenticated);
export const useAuthLoading = () => useAuthStore((state) => state.isLoading);
export const useAuthActions = () => {
  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);
  const logout = useAuthStore((state) => state.logout);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  
  return { login, register, logout, updateProfile, refreshUser };
};

// Função para verificar role do usuário
export const useHasRole = (requiredRoles: string | string[]) => {
  const user = useUser();
  
  if (!user) return false;
  
  const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
  return roles.includes(user.role);
};

// Função para verificar permissões baseadas em hierarquia
export const useCanAccess = (minimumRole: 'client' | 'support' | 'admin' | 'master') => {
  const user = useUser();
  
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
