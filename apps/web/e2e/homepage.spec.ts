import { test, expect } from '@playwright/test';

test.describe('HomePage', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display hero section with correct content', async ({ page }) => {
    // Check main heading
    await expect(page.locator('h1')).toContainText('Sistema de Gestão Completo para sua Empresa');
    
    // Check hero description
    await expect(page.locator('text=Unifique o atendimento ao cliente')).toBeVisible();
    
    // Check CTA buttons
    await expect(page.getByRole('button', { name: /começar agora/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /ver demonstração/i })).toBeVisible();
    
    // Check trust indicators
    await expect(page.locator('text=14 dias grátis')).toBeVisible();
    await expect(page.locator('text=LGPD Compliant')).toBeVisible();
    await expect(page.locator('text=Setup em 5 min')).toBeVisible();
  });

  test('should display navigation bar with correct elements', async ({ page }) => {
    // Check logo/brand
    await expect(page.locator('text=ERP Sistema').first()).toBeVisible();
    
    // Check auth buttons for non-logged users
    await expect(page.getByRole('button', { name: /entrar/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /começar grátis/i }).first()).toBeVisible();
  });

  test('should display three feature cards', async ({ page }) => {
    // Check features section heading
    await expect(page.locator('h2:has-text("Tudo que você precisa em um só lugar")')).toBeVisible();
    
    // Check Chatbot feature card
    const chatbotCard = page.locator('text=Chatbot Inteligente').locator('..');
    await expect(chatbotCard).toBeVisible();
    await expect(chatbotCard.locator('text=Sistema de atendimento automatizado com IA')).toBeVisible();
    await expect(chatbotCard.locator('text=Respostas automáticas 24/7')).toBeVisible();
    await expect(chatbotCard.locator('text=Integração com WhatsApp')).toBeVisible();
    
    // Check Multiatendimento feature card
    const multiCard = page.locator('text=Multiatendimento').locator('..');
    await expect(multiCard).toBeVisible();
    await expect(multiCard.locator('text=Gerencie múltiplos canais de comunicação')).toBeVisible();
    await expect(multiCard.locator('text=WhatsApp, Email e Chat Web')).toBeVisible();
    await expect(multiCard.locator('text=Métricas em tempo real')).toBeVisible();
    
    // Check CRM Kanban feature card
    const crmCard = page.locator('text=CRM Kanban').locator('..');
    await expect(crmCard).toBeVisible();
    await expect(crmCard.locator('text=Organize seus clientes e oportunidades')).toBeVisible();
    await expect(crmCard.locator('text=Pipeline visual de vendas')).toBeVisible();
    await expect(crmCard.locator('text=Relatórios detalhados')).toBeVisible();
  });

  test('should display CTA section', async ({ page }) => {
    // Check CTA heading
    await expect(page.locator('h2:has-text("Pronto para transformar seu atendimento?")')).toBeVisible();
    
    // Check CTA description
    await expect(page.locator('text=Junte-se a milhares de empresas')).toBeVisible();
    
    // Check CTA buttons
    await expect(page.getByRole('button', { name: /começar gratuitamente/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /falar com especialista/i })).toBeVisible();
  });

  test('should display footer with links', async ({ page }) => {
    // Check footer brand
    await expect(page.locator('footer').locator('text=ERP Sistema')).toBeVisible();
    
    // Check copyright
    await expect(page.locator('text=© 2025 ERP Sistema')).toBeVisible();
    
    // Check footer links
    await expect(page.getByRole('link', { name: /privacidade/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /termos/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /contato/i })).toBeVisible();
  });

  test('should navigate to register when clicking CTA button', async ({ page }) => {
    // Click on main CTA button
    await page.getByRole('button', { name: /começar agora/i }).click();
    
    // Should navigate to register page
    await expect(page).toHaveURL('/register');
  });

  test('should navigate to login when clicking login button', async ({ page }) => {
    // Click on login button
    await page.getByRole('button', { name: /entrar/i }).click();
    
    // Should navigate to login page
    await expect(page).toHaveURL('/login');
  });

  test('should display dashboard button for authenticated users', async ({ page, context }) => {
    // Set auth state
    await context.addCookies([
      {
        name: 'token',
        value: 'fake-jwt-token',
        domain: 'localhost',
        path: '/',
      }
    ]);

    // Mock localStorage
    await page.addInitScript(() => {
      localStorage.setItem('authStore', JSON.stringify({
        state: {
          isAuthenticated: true,
          user: {
            id: '1',
            name: 'Test User',
            email: 'test@example.com',
            role: 'admin'
          },
          token: 'fake-jwt-token'
        },
        version: 0
      }));
    });

    // Reload page
    await page.reload();

    // Should show user greeting and dashboard button
    await expect(page.locator('text=Olá, Test User')).toBeVisible();
    await expect(page.getByRole('button', { name: /dashboard/i }).first()).toBeVisible();
    
    // CTA should say "Acessar Dashboard" instead of "Começar Agora"
    await expect(page.getByRole('button', { name: /acessar dashboard/i })).toBeVisible();
  });

  test('should be responsive on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Check that content is still visible
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('text=Chatbot Inteligente')).toBeVisible();
    await expect(page.locator('text=Multiatendimento')).toBeVisible();
    await expect(page.locator('text=CRM Kanban')).toBeVisible();
    
    // Check that cards stack on mobile (should be in column layout)
    const cards = await page.locator('[class*="Card"]').all();
    expect(cards.length).toBeGreaterThanOrEqual(3);
  });

  test('should have animated blob backgrounds', async ({ page }) => {
    // Check for animated blob elements
    const blobs = await page.locator('.animate-blob').all();
    expect(blobs.length).toBeGreaterThan(0);
    
    // Check for animation delays
    await expect(page.locator('.animation-delay-2000')).toHaveCount(1);
    await expect(page.locator('.animation-delay-4000')).toHaveCount(1);
  });

  test('should display statistics cards in hero section', async ({ page }) => {
    // Check tickets resolved card
    await expect(page.locator('text=Tickets Resolvidos')).toBeVisible();
    await expect(page.locator('text=2,847')).toBeVisible();
    
    // Check support card
    await expect(page.locator('text=Suporte 24/7')).toBeVisible();
    
    // Check response time card
    await expect(page.locator('text=Resposta Rápida')).toBeVisible();
  });
});

test.describe('HomePage Accessibility', () => {
  test('should have proper heading hierarchy', async ({ page }) => {
    await page.goto('/');
    
    // Should have exactly one h1
    const h1Count = await page.locator('h1').count();
    expect(h1Count).toBe(1);
    
    // Should have h2 headings for sections
    const h2Elements = await page.locator('h2').all();
    expect(h2Elements.length).toBeGreaterThanOrEqual(2);
  });

  test('should have proper button labels', async ({ page }) => {
    await page.goto('/');
    
    // All buttons should have accessible text
    const buttons = await page.getByRole('button').all();
    for (const button of buttons) {
      const text = await button.textContent();
      expect(text).toBeTruthy();
    }
  });

  test('should have proper link labels', async ({ page }) => {
    await page.goto('/');
    
    // All links should have accessible text
    const links = await page.getByRole('link').all();
    for (const link of links) {
      const text = await link.textContent();
      expect(text).toBeTruthy();
    }
  });
});
