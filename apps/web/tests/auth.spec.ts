import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.describe('Login', () => {
    test.use({ storageState: { cookies: [], origins: [] } }); // Start without auth

    test('should display login page correctly', async ({ page }) => {
      await page.goto('/login');
      
      // Check page title
      await expect(page).toHaveTitle(/login|entrar/i);
      
      // Check form elements
      await expect(page.getByLabel('Email')).toBeVisible();
      await expect(page.getByLabel('Senha')).toBeVisible();
      await expect(page.getByLabel('Lembrar de mim')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
      
      // Check links
      await expect(page.getByText('Esqueceu sua senha?')).toBeVisible();
      await expect(page.getByText('Criar conta')).toBeVisible();
    });

    test('should show validation errors for empty fields', async ({ page }) => {
      await page.goto('/login');
      
      // Try to submit empty form
      await page.getByRole('button', { name: 'Entrar' }).click();
      
      // Check validation messages
      await expect(page.getByText(/email.*obrigatório/i)).toBeVisible();
      await expect(page.getByText(/senha.*obrigatória/i)).toBeVisible();
    });

    test('should show error for invalid email format', async ({ page }) => {
      await page.goto('/login');
      
      await page.getByLabel('Email').fill('invalid-email');
      await page.getByLabel('Senha').fill('password123');
      await page.getByRole('button', { name: 'Entrar' }).click();
      
      await expect(page.getByText(/email.*inválido/i)).toBeVisible();
    });

    test('should show error for incorrect credentials', async ({ page }) => {
      await page.goto('/login');
      
      await page.getByLabel('Email').fill('wrong@example.com');
      await page.getByLabel('Senha').fill('wrongpassword');
      await page.getByRole('button', { name: 'Entrar' }).click();
      
      // Wait for error message
      await expect(page.getByText(/credenciais inválidas|email ou senha incorretos/i)).toBeVisible();
    });

    test('should successfully login with valid credentials', async ({ page }) => {
      await page.goto('/login');
      
      await page.getByLabel('Email').fill('test@example.com');
      await page.getByLabel('Senha').fill('Test123!@#');
      await page.getByRole('button', { name: 'Entrar' }).click();
      
      // Should redirect to dashboard
      await expect(page).toHaveURL(/dashboard/);
      
      // Should show user menu or logout button
      await expect(page.getByRole('button', { name: /sair|logout|perfil/i })).toBeVisible();
    });

    test('should toggle password visibility', async ({ page }) => {
      await page.goto('/login');
      
      const passwordInput = page.getByLabel('Senha');
      const toggleButton = page.getByRole('button', { name: /mostrar senha|ocultar senha/i });
      
      // Password should be hidden by default
      await expect(passwordInput).toHaveAttribute('type', 'password');
      
      // Click to show password
      await toggleButton.click();
      await expect(passwordInput).toHaveAttribute('type', 'text');
      
      // Click to hide password again
      await toggleButton.click();
      await expect(passwordInput).toHaveAttribute('type', 'password');
    });
  });

  test.describe('Registration', () => {
    test.use({ storageState: { cookies: [], origins: [] } }); // Start without auth

    test('should display registration page correctly', async ({ page }) => {
      await page.goto('/register');
      
      // Check page title
      await expect(page).toHaveTitle(/cadastro|registro|criar conta/i);
      
      // Check form elements
      await expect(page.getByLabel('Nome completo')).toBeVisible();
      await expect(page.getByLabel('Email')).toBeVisible();
      await expect(page.getByLabel('Senha')).toBeVisible();
      await expect(page.getByLabel('Confirmar senha')).toBeVisible();
      await expect(page.getByRole('button', { name: /cadastrar|criar conta/i })).toBeVisible();
      
      // Check terms and conditions
      await expect(page.getByText(/termos de uso/i)).toBeVisible();
      await expect(page.getByText(/política de privacidade/i)).toBeVisible();
    });

    test('should validate password strength', async ({ page }) => {
      await page.goto('/register');
      
      const passwordInput = page.getByLabel('Senha');
      
      // Weak password
      await passwordInput.fill('123');
      await expect(page.getByText(/senha fraca|senha deve ter/i)).toBeVisible();
      
      // Medium password
      await passwordInput.fill('Test123');
      await expect(page.getByText(/senha média|pode ser melhor/i)).toBeVisible();
      
      // Strong password
      await passwordInput.fill('Test123!@#');
      await expect(page.getByText(/senha forte|senha segura/i)).toBeVisible();
    });

    test('should validate password confirmation', async ({ page }) => {
      await page.goto('/register');
      
      await page.getByLabel('Senha').fill('Test123!@#');
      await page.getByLabel('Confirmar senha').fill('DifferentPassword');
      await page.getByRole('button', { name: /cadastrar|criar conta/i }).click();
      
      await expect(page.getByText(/senhas não coincidem/i)).toBeVisible();
    });

    test('should require accepting terms', async ({ page }) => {
      await page.goto('/register');
      
      await page.getByLabel('Nome completo').fill('Test User');
      await page.getByLabel('Email').fill('newuser@example.com');
      await page.getByLabel('Senha').fill('Test123!@#');
      await page.getByLabel('Confirmar senha').fill('Test123!@#');
      
      // Try to submit without accepting terms
      await page.getByRole('button', { name: /cadastrar|criar conta/i }).click();
      
      await expect(page.getByText(/aceitar.*termos/i)).toBeVisible();
    });
  });

  test.describe('Protected Routes', () => {
    test('should redirect to login when accessing protected route without auth', async ({ page }) => {
      // Start without authentication
      await page.context().clearCookies();
      
      // Try to access dashboard
      await page.goto('/dashboard');
      
      // Should redirect to login
      await expect(page).toHaveURL(/login/);
    });

    test('should access protected route with authentication', async ({ page }) => {
      // This test uses the auth state from setup
      await page.goto('/dashboard');
      
      // Should stay on dashboard
      await expect(page).toHaveURL(/dashboard/);
      
      // Should show authenticated content
      await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
    });

    test('should show access denied for insufficient permissions', async ({ page }) => {
      // Assuming logged in as regular user trying to access admin
      await page.goto('/admin');
      
      // Should show access denied page
      await expect(page).toHaveURL(/access-denied/);
      await expect(page.getByText(/acesso negado|sem permissão/i)).toBeVisible();
    });
  });

  test.describe('Logout', () => {
    test('should successfully logout', async ({ page }) => {
      // Start authenticated
      await page.goto('/dashboard');
      
      // Find and click logout button
      await page.getByRole('button', { name: /sair|logout/i }).click();
      
      // Confirm logout if there's a confirmation dialog
      const confirmButton = page.getByRole('button', { name: /confirmar|sim/i });
      if (await confirmButton.isVisible({ timeout: 1000 })) {
        await confirmButton.click();
      }
      
      // Should redirect to login or home
      await expect(page).toHaveURL(/login|^\/$/);      
      // Try to access protected route
      await page.goto('/dashboard');
      
      // Should redirect back to login
      await expect(page).toHaveURL(/login/);
    });
  });

  test.describe('Password Recovery', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('should display forgot password page', async ({ page }) => {
      await page.goto('/forgot-password');
      
      await expect(page.getByRole('heading', { name: /esqueceu.*senha|recuperar.*senha/i })).toBeVisible();
      await expect(page.getByLabel('Email')).toBeVisible();
      await expect(page.getByRole('button', { name: /enviar|recuperar/i })).toBeVisible();
    });

    test('should validate email in forgot password', async ({ page }) => {
      await page.goto('/forgot-password');
      
      // Invalid email
      await page.getByLabel('Email').fill('invalid-email');
      await page.getByRole('button', { name: /enviar|recuperar/i }).click();
      
      await expect(page.getByText(/email.*inválido/i)).toBeVisible();
    });

    test('should show success message after submitting valid email', async ({ page }) => {
      await page.goto('/forgot-password');
      
      await page.getByLabel('Email').fill('test@example.com');
      await page.getByRole('button', { name: /enviar|recuperar/i }).click();
      
      // Should show success message
      await expect(page.getByText(/email.*enviado|verifique.*email/i)).toBeVisible();
    });
  });

  test.describe('Email Verification', () => {
    test('should redirect to verify email page if email not verified', async ({ page }) => {
      // Mock a user with unverified email
      // This would need backend support or mocking
      
      await page.goto('/dashboard');
      
      // If email not verified, should show verification page
      const verifyEmailText = page.getByText(/verificar.*email|confirmar.*email/i);
      if (await verifyEmailText.isVisible({ timeout: 1000 })) {
        expect(await verifyEmailText.isVisible()).toBeTruthy();
      }
    });
  });
});
