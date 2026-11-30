import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/production-live',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 35_000 },
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'https://awesomeadventure.tours',
    browserName: 'chromium',
    headless: true,
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1365, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
});
