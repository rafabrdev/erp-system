import React from 'react';
import { render, screen, waitFor } from '@/utils/test-utils';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import App from '@/App';
import * as authService from '@/services/auth.service';

// Mock the auth service
jest.mock('@/services/authService');

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

describe('Authentication Flow Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockNavigate.mockClear();
  });

  describe('Login Flow', () => {
    it('should successfully login and redirect to dashboard', async () => {
      const mockLoginResponse = {
        user: {
          id: '123',
          email: 'test@example.com',
          name: 'Test User',
          role: 'client',
          emailVerified: true,
        },
        tokens: {
          accessToken: 'mock-access-token',
          refreshToken: 'mock-refresh-token',
        },
      };

      (authService.login as jest.Mock).mockResolvedValue(mockLoginResponse);

      const { user } = render(<LoginPage />);

      // Fill in the form
      const emailInput = screen.getByLabelText(/e-mail/i);
      const passwordInput = screen.getByLabelText(/senha/i);
      const submitButton = screen.getByRole('button', { name: /entrar/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'Test123!@#');
      
      // Submit the form
      await user.click(submitButton);

      // Wait for the login to complete
      await waitFor(() => {
        expect(authService.login).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: 'Test123!@#',
          rememberMe: false,
        });
      });

      // Check if navigation happened
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
      });
    });

    it('should show error message on login failure', async () => {
      (authService.login as jest.Mock).mockRejectedValue(
        new Error('Credenciais inválidas')
      );

      const { user } = render(<LoginPage />);

      // Fill in the form
      const emailInput = screen.getByLabelText(/e-mail/i);
      const passwordInput = screen.getByLabelText(/senha/i);
      const submitButton = screen.getByRole('button', { name: /entrar/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'WrongPassword');
      
      // Submit the form
      await user.click(submitButton);

      // Wait for error message
      await waitFor(() => {
        expect(screen.getByText(/erro ao fazer login/i)).toBeInTheDocument();
      });
    });

    it('should validate required fields', async () => {
      const { user } = render(<LoginPage />);

      const submitButton = screen.getByRole('button', { name: /entrar/i });
      
      // Try to submit without filling fields
      await user.click(submitButton);

      // Check for validation messages
      await waitFor(() => {
        expect(screen.getByText(/e-mail é obrigatório/i)).toBeInTheDocument();
        expect(screen.getByText(/senha é obrigatória/i)).toBeInTheDocument();
      });
    });

    it('should validate email format', async () => {
      const { user } = render(<LoginPage />);

      const emailInput = screen.getByLabelText(/e-mail/i);
      const submitButton = screen.getByRole('button', { name: /entrar/i });

      // Type invalid email
      await user.type(emailInput, 'invalid-email');
      await user.click(submitButton);

      // Check for validation message
      await waitFor(() => {
        expect(screen.getByText(/e-mail inválido/i)).toBeInTheDocument();
      });
    });

    it('should handle remember me checkbox', async () => {
      (authService.login as jest.Mock).mockResolvedValue({
        user: { id: '123', email: 'test@example.com' },
        tokens: { accessToken: 'token', refreshToken: 'refresh' },
      });

      const { user } = render(<LoginPage />);

      const emailInput = screen.getByLabelText(/e-mail/i);
      const passwordInput = screen.getByLabelText(/senha/i);
      const rememberCheckbox = screen.getByRole('checkbox', { name: /lembrar de mim/i });
      const submitButton = screen.getByRole('button', { name: /entrar/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'Test123!@#');
      await user.click(rememberCheckbox);
      await user.click(submitButton);

      await waitFor(() => {
        expect(authService.login).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: 'Test123!@#',
          rememberMe: true,
        });
      });
    });
  });

  describe('Registration Flow', () => {
    it('should successfully register a new user', async () => {
      const mockRegisterResponse = {
        user: {
          id: '123',
          email: 'newuser@example.com',
          name: 'New User',
          role: 'client',
        },
        tokens: {
          accessToken: 'mock-access-token',
          refreshToken: 'mock-refresh-token',
        },
      };

      (authService.register as jest.Mock).mockResolvedValue(mockRegisterResponse);

      const { user } = render(<RegisterPage />);

      // Fill in the form
      await user.type(screen.getByLabelText(/nome completo/i), 'New User');
      await user.type(screen.getByLabelText(/e-mail/i), 'newuser@example.com');
      await user.type(screen.getByLabelText(/^senha/i), 'StrongPass123!@#');
      await user.type(screen.getByLabelText(/confirmar senha/i), 'StrongPass123!@#');
      await user.click(screen.getByRole('checkbox', { name: /aceito os termos/i }));

      // Submit the form
      await user.click(screen.getByRole('button', { name: /criar conta/i }));

      // Wait for registration to complete
      await waitFor(() => {
        expect(authService.register).toHaveBeenCalledWith({
          name: 'New User',
          email: 'newuser@example.com',
          password: 'StrongPass123!@#',
        });
      });

      // Check if navigation happened
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
      });
    });

    it('should validate password strength', async () => {
      const { user } = render(<RegisterPage />);

      const passwordInput = screen.getByLabelText(/^senha/i);
      
      // Type weak password
      await user.type(passwordInput, 'weak');

      // Check for password strength indicator
      await waitFor(() => {
        expect(screen.getByText(/força da senha: fraca/i)).toBeInTheDocument();
      });

      // Clear and type medium password
      await user.clear(passwordInput);
      await user.type(passwordInput, 'Medium123');

      await waitFor(() => {
        expect(screen.getByText(/força da senha: média/i)).toBeInTheDocument();
      });

      // Clear and type strong password
      await user.clear(passwordInput);
      await user.type(passwordInput, 'StrongPass123!@#');

      await waitFor(() => {
        expect(screen.getByText(/força da senha: forte/i)).toBeInTheDocument();
      });
    });

    it('should validate password confirmation', async () => {
      const { user } = render(<RegisterPage />);

      const passwordInput = screen.getByLabelText(/^senha/i);
      const confirmInput = screen.getByLabelText(/confirmar senha/i);
      const submitButton = screen.getByRole('button', { name: /criar conta/i });

      await user.type(passwordInput, 'Password123!');
      await user.type(confirmInput, 'Different123!');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/as senhas não coincidem/i)).toBeInTheDocument();
      });
    });

    it('should require terms acceptance', async () => {
      const { user } = render(<RegisterPage />);

      // Fill required fields but don't check terms
      await user.type(screen.getByLabelText(/nome completo/i), 'Test User');
      await user.type(screen.getByLabelText(/e-mail/i), 'test@example.com');
      await user.type(screen.getByLabelText(/^senha/i), 'Password123!');
      await user.type(screen.getByLabelText(/confirmar senha/i), 'Password123!');

      // Try to submit
      await user.click(screen.getByRole('button', { name: /criar conta/i }));

      await waitFor(() => {
        expect(screen.getByText(/você deve aceitar os termos/i)).toBeInTheDocument();
      });
    });
  });

  describe('Password Recovery Flow', () => {
    it('should successfully send password reset email', async () => {
      (authService.forgotPassword as jest.Mock).mockResolvedValue({
        message: 'Email enviado com sucesso',
      });

      const { user } = render(<ForgotPasswordPage />);

      const emailInput = screen.getByLabelText(/e-mail/i);
      const submitButton = screen.getByRole('button', { name: /enviar e-mail/i });

      await user.type(emailInput, 'forgot@example.com');
      await user.click(submitButton);

      await waitFor(() => {
        expect(authService.forgotPassword).toHaveBeenCalledWith('forgot@example.com');
      });

      // Check for success message
      await waitFor(() => {
        expect(
          screen.getByText(/e-mail de recuperação enviado com sucesso/i)
        ).toBeInTheDocument();
      });
    });

    it('should validate email before sending', async () => {
      const { user } = render(<ForgotPasswordPage />);

      const submitButton = screen.getByRole('button', { name: /enviar e-mail/i });

      // Try to submit without email
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/e-mail é obrigatório/i)).toBeInTheDocument();
      });

      // Try with invalid email
      const emailInput = screen.getByLabelText(/e-mail/i);
      await user.type(emailInput, 'invalid-email');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/e-mail inválido/i)).toBeInTheDocument();
      });
    });

    it('should handle error when email not found', async () => {
      (authService.forgotPassword as jest.Mock).mockRejectedValue(
        new Error('E-mail não encontrado')
      );

      const { user } = render(<ForgotPasswordPage />);

      const emailInput = screen.getByLabelText(/e-mail/i);
      const submitButton = screen.getByRole('button', { name: /enviar e-mail/i });

      await user.type(emailInput, 'notfound@example.com');
      await user.click(submitButton);

      await waitFor(() => {
        expect(
          screen.getByText(/erro ao enviar e-mail de recuperação/i)
        ).toBeInTheDocument();
      });
    });

    it('should navigate to login after successful email send', async () => {
      (authService.forgotPassword as jest.Mock).mockResolvedValue({
        message: 'Email enviado',
      });

      const { user } = render(<ForgotPasswordPage />);

      const emailInput = screen.getByLabelText(/e-mail/i);
      const submitButton = screen.getByRole('button', { name: /enviar e-mail/i });

      await user.type(emailInput, 'test@example.com');
      await user.click(submitButton);

      // Wait for success
      await waitFor(() => {
        expect(authService.forgotPassword).toHaveBeenCalled();
      });

      // Wait for navigation (after 3 seconds)
      await waitFor(
        () => {
          expect(mockNavigate).toHaveBeenCalledWith('/login');
        },
        { timeout: 4000 }
      );
    });
  });

  describe('Authentication State Management', () => {
    it('should maintain authentication state across navigation', async () => {
      const authenticatedUser = {
        id: '123',
        email: 'test@example.com',
        name: 'Test User',
        role: 'client',
        emailVerified: true,
      };

      const { rerender } = render(<App />, {
        authState: {
          isAuthenticated: true,
          user: authenticatedUser,
          token: 'mock-token',
          emailVerified: true,
        },
        initialRoute: '/dashboard',
      });

      // Should be able to access dashboard
      await waitFor(() => {
        expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
      });

      // Navigate to profile
      rerender(<App />);
      
      // Should maintain auth state
      await waitFor(() => {
        expect(screen.queryByText(/fazer login/i)).not.toBeInTheDocument();
      });
    });

    it('should logout and clear authentication state', async () => {
      (authService.logout as jest.Mock).mockResolvedValue(undefined);

      const { user } = render(<App />, {
        authState: {
          isAuthenticated: true,
          user: { id: '123', email: 'test@example.com' },
          token: 'mock-token',
        },
        initialRoute: '/dashboard',
      });

      // Find and click logout button (assuming it exists in the dashboard)
      const logoutButton = screen.getByRole('button', { name: /sair/i });
      await user.click(logoutButton);

      await waitFor(() => {
        expect(authService.logout).toHaveBeenCalled();
      });

      // Should redirect to login
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      });
    });
  });
});
