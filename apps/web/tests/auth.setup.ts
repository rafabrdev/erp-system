import { test as setup, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const authFile = path.join(__dirname, '../playwright/.auth/user.json');

setup('authenticate', async ({ page }) => {
  // Navigate to login page
  await page.goto('/login');
  
  // Wait for the page to be ready
  await page.waitForLoadState('networkidle');
  
  // Perform authentication steps
  await page.getByLabel('Email').fill('test@example.com');
  await page.getByLabel('Senha').fill('Test123!@#');
  
  // Check "Remember me" to persist session
  await page.getByLabel('Lembrar de mim').check();
  
  // Submit the form
  await page.getByRole('button', { name: 'Entrar' }).click();
  
  // Wait for redirect to dashboard or home page
  await page.waitForURL('**/dashboard', { timeout: 10000 });
  
  // Verify we're logged in by checking for user menu or logout button
  await expect(page.getByRole('button', { name: /sair|logout|perfil/i })).toBeVisible({ timeout: 5000 });
  
  // Save storage state
  await page.context().storageState({ path: authFile });
});
