import { defineConfig } from '@playwright/test';

// Set BASE_URL to test a running container (as CI does). Otherwise the dev server is used.
const baseURL = process.env['BASE_URL'];

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    baseURL: baseURL ?? 'http://localhost:4200',
    viewport: { width: 390, height: 844 },
    screenshot: 'only-on-failure',
  },
  webServer: baseURL
    ? undefined
    : { command: 'npm start', url: 'http://localhost:4200', reuseExistingServer: true },
});
