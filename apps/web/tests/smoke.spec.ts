import { test, expect } from '@playwright/test';

test('HomePage smoke test', async ({ page }) => {
  // Try to navigate to HomePage
  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  
  // Check if page loaded successfully
  expect(response?.status()).toBe(200);
  
  // Check if page has any content
  const bodyText = await page.locator('body').textContent();
  expect(bodyText).toBeTruthy();
  
  // Take a screenshot for debugging
  await page.screenshot({ path: 'homepage-screenshot.png' });
  
  console.log('Page loaded successfully');
});
