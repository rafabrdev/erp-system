import { test, expect } from '@playwright/test';

test('debug application errors', async ({ page }) => {
  // Capture console messages
  const consoleMessages: string[] = [];
  page.on('console', msg => {
    consoleMessages.push(`${msg.type()}: ${msg.text()}`);
  });

  // Capture page errors
  const pageErrors: string[] = [];
  page.on('pageerror', error => {
    pageErrors.push(error.message);
  });

  console.log('Navigating to homepage...');
  await page.goto('/');
  
  // Wait a bit for any async errors
  await page.waitForTimeout(2000);

  // Print all console messages
  console.log('\n=== Console Messages ===');
  consoleMessages.forEach(msg => console.log(msg));
  
  // Print all page errors
  console.log('\n=== Page Errors ===');
  if (pageErrors.length > 0) {
    pageErrors.forEach(err => console.log('ERROR:', err));
  } else {
    console.log('No page errors detected');
  }

  // Check page title
  const title = await page.title();
  console.log('\n=== Page Title ===');
  console.log('Title:', title);

  // Check if root div exists
  const rootDiv = await page.$('#root');
  console.log('\n=== Root Element ===');
  console.log('Root div exists:', rootDiv !== null);

  // Get HTML structure
  const html = await page.content();
  console.log('\n=== HTML Structure (first 1000 chars) ===');
  console.log(html.substring(0, 1000));

  // Take screenshot
  await page.screenshot({ path: 'debug-screenshot.png', fullPage: true });
  console.log('\nDebug screenshot saved as debug-screenshot.png');
});
