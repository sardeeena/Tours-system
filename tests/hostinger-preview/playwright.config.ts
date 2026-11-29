import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  timeout: 120_000,
  expect: { timeout: 20_000 },
  retries: 1,
  workers: 1,
  reporter: 'line',
  use: {
    headless: true,
    viewport: { width: 1365, height: 900 },
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
  },
});
