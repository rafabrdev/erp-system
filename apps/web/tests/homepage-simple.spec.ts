import { test, expect } from '@playwright/test';

test.describe('HomePage Simple Test', () => {
  test('should render HomePage with hero section', async ({ page }) => {
    // Navigate to HomePage
    await page.goto('/');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Check if ERP Sistema text is present in navigation
    await expect(page.locator('text=ERP Sistema').first()).toBeVisible();
    
    // Check if hero title is visible
    await expect(page.locator('h1')).toContainText('Sistema de Gestão');
    await expect(page.locator('h1')).toContainText('Empresarial');
    
    // Check if main CTA buttons are visible
    const ctaButton = page.getByRole('button').filter({ hasText: /Começar/ });
    await expect(ctaButton.first()).toBeVisible();
    
    // Check if the three main features are displayed
    await expect(page.getByRole('heading', { name: 'Chatbot Inteligente' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Multiatendimento' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'CRM Kanban' })).toBeVisible();
    
    // Check footer exists
    await expect(page.locator('footer')).toBeVisible();
    await expect(page.locator('text=© 2025 ERP Sistema')).toBeVisible();
  });

  test('should have responsive layout on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Navigate to HomePage
    await page.goto('/');
    
    // Check that main content is still visible
    await expect(page.locator('h1')).toBeVisible();
    
    // Check features are still accessible
    await expect(page.getByRole('heading', { name: 'Chatbot Inteligente' })).toBeVisible();
  });

  test('should navigate to login page', async ({ page }) => {
    await page.goto('/');
    
    // Click on "Entrar" button
    const loginButton = page.getByRole('button', { name: /Entrar/i });
    await loginButton.click();
    
    // Should navigate to login page
    await expect(page).toHaveURL('/login');
  });

  test('should navigate to register page', async ({ page }) => {
    await page.goto('/');
    
    // Click on "Começar Grátis" button in nav
    const registerButton = page.getByRole('button', { name: /Começar Grátis/i }).first();
    await registerButton.click();
    
    // Should navigate to register page
    await expect(page).toHaveURL('/register');
  });
});
