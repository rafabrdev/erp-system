import { test, expect } from '@playwright/test';

test('capture homepage screenshot', async ({ page }) => {
  console.log('Navigating to homepage...');
  // Navigate to the homepage
  await page.goto('/');

  console.log('Waiting for page to load...');
  // Wait for the page to fully load
  await page.waitForLoadState('networkidle');

  // Wait for animations to complete
  await page.waitForTimeout(3000);

  console.log('Taking screenshot...');
  // Take a full page screenshot
  await page.screenshot({ 
    path: 'homepage-screenshot.png', 
    fullPage: true 
  });

  // Get page content for debugging
  const content = await page.content();
  console.log('Page has content:', content.length > 0);
  
  // Check what's actually on the page
  const bodyText = await page.textContent('body');
  console.log('Body text preview:', bodyText?.substring(0, 200));

  console.log('Screenshot captured at homepage-screenshot.png');
});
