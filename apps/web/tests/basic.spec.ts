import { test, expect } from '@playwright/test';

test.describe('Basic Tests', () => {
  test('should load external page', async ({ page }) => {
    // Test with an external page to verify Playwright is working
    await page.goto('https://playwright.dev/');
    
    // Expect the page to contain "Playwright"
    await expect(page).toHaveTitle(/Playwright/);
    
    // Check for main heading
    await expect(page.getByRole('heading', { name: /Playwright/i })).toBeVisible();
  });

  test('should take a screenshot', async ({ page }) => {
    await page.goto('https://playwright.dev/');
    
    // Take a screenshot
    await page.screenshot({ path: 'playwright-homepage.png' });
    
    // Verify page loaded
    await expect(page).toHaveTitle(/Playwright/);
  });
});
