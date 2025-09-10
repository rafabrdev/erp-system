import { apiPost, ApiResponse } from './api';
import Cookies from 'js-cookie';

// Tipos para autenticação
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'master' | 'admin' | 'support' | 'client';
  emailVerified: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken?: string;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordReset {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePassword {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UpdateProfile {
  name?: string;
  email?: string;
  phone?: string;
}

class AuthService {
  /**
   * Realiza login do usuário
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await apiPost<AuthResponse>('/auth/login', credentials);
    
    if (response.data.success && response.data.data) {
      const { accessToken, user } = response.data.data;
      
      // Armazena o access token no localStorage
      localStorage.setItem('accessToken', accessToken);
      
      // O refresh token é armazenado como httpOnly cookie pelo backend
      
      return response.data.data;
    }
    
    throw new Error(response.data.message || 'Erro ao fazer login');
  }

  /**
   * Registra um novo usuário
   */
  async register(data: RegisterData): Promise<AuthResponse> {
    // Remove confirmPassword antes de enviar
    const { confirmPassword, ...registerData } = data;
    
    const response = await apiPost<AuthResponse>('/auth/register', registerData);
    
    if (response.data.success && response.data.data) {
      const { accessToken, user } = response.data.data;
      
      // Armazena o access token no localStorage
      localStorage.setItem('accessToken', accessToken);
      
      return response.data.data;
    }
    
    throw new Error(response.data.message || 'Erro ao registrar usuário');
  }

  /**
   * Faz logout do usuário
   */
  async logout(): Promise<void> {
    try {
      await apiPost('/auth/logout');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    } finally {
      // Limpa tokens locais independente do resultado
      localStorage.removeItem('accessToken');
      Cookies.remove('refreshToken');
      
      // Redireciona para login
      window.location.href = '/login';
    }
  }

  /**
   * Obtém informações do usuário atual
   */
  async getMe(): Promise<User> {
    const response = await apiPost<{ user: User }>('/auth/me');
    
    if (response.data.success && response.data.data) {
      return response.data.data.user;
    }
    
    throw new Error('Erro ao obter informações do usuário');
  }

  /**
   * Atualiza o perfil do usuário
   */
  async updateProfile(data: UpdateProfile): Promise<User> {
    const response = await apiPost<{ user: User }>('/auth/profile', data);
    
    if (response.data.success && response.data.data) {
      return response.data.data.user;
    }
    
    throw new Error(response.data.message || 'Erro ao atualizar perfil');
  }

  /**
   * Solicita redefinição de senha
   */
  async forgotPassword(data: PasswordResetRequest): Promise<void> {
    const response = await apiPost('/auth/forgot-password', data);
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Erro ao solicitar redefinição de senha');
    }
  }

  /**
   * Redefine a senha com token
   */
  async resetPassword(data: PasswordReset): Promise<void> {
    const { confirmPassword, ...resetData } = data;
    
    const response = await apiPost('/auth/reset-password', resetData);
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Erro ao redefinir senha');
    }
  }

  /**
   * Altera a senha do usuário autenticado
   */
  async changePassword(data: ChangePassword): Promise<void> {
    const { confirmPassword, ...changeData } = data;
    
    const response = await apiPost('/auth/change-password', changeData);
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Erro ao alterar senha');
    }
  }

  /**
   * Verifica o email do usuário
   */
  async verifyEmail(token: string): Promise<void> {
    const response = await apiPost('/auth/verify-email', { token });
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Erro ao verificar email');
    }
  }

  /**
   * Reenvia email de verificação
   */
  async resendVerification(): Promise<void> {
    const response = await apiPost('/auth/resend-verification');
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Erro ao reenviar email de verificação');
    }
  }

  /**
   * Reenvia email de verificação (alias)
   */
  async resendVerificationEmail(): Promise<void> {
    return this.resendVerification();
  }

  /**
   * Verifica se o email do usuário está verificado
   */
  async checkEmailVerification(): Promise<boolean> {
    try {
      const user = await this.getMe();
      return user.emailVerified;
    } catch {
      return false;
    }
  }

  /**
   * Renova o access token usando o refresh token
   */
  async refreshToken(): Promise<string> {
    const refreshToken = Cookies.get('refreshToken');
    
    if (!refreshToken) {
      throw new Error('Refresh token não encontrado');
    }
    
    const response = await apiPost<AuthResponse>('/auth/refresh', { refreshToken });
    
    if (response.data.success && response.data.data) {
      const { accessToken } = response.data.data;
      
      // Atualiza o access token
      localStorage.setItem('accessToken', accessToken);
      
      return accessToken;
    }
    
    throw new Error('Erro ao renovar token');
  }

  /**
   * Verifica se o usuário está autenticado
   */
  isAuthenticated(): boolean {
    const token = localStorage.getItem('accessToken');
    const refreshToken = Cookies.get('refreshToken');
    
    return !!(token || refreshToken);
  }

  /**
   * Obtém o token de acesso atual
   */
  getAccessToken(): string | null {
    return localStorage.getItem('accessToken');
  }

  /**
   * Limpa todos os tokens
   */
  clearTokens(): void {
    localStorage.removeItem('accessToken');
    Cookies.remove('refreshToken');
  }
}

// Exporta instância única do serviço
export const authService = new AuthService();

export default authService;
