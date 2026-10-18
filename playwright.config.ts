import { defineConfig, devices } from '@playwright/test';

// End-to-end tests against `ng serve` with every API mocked (e2e/fixtures.ts), so they
// never need a backend or a database. Run: npm run e2e
// Locally you can reuse an already-downloaded Chromium with PW_CHROMIUM_PATH=<chrome.exe>.
const executablePath = process.env['PW_CHROMIUM_PATH'] || undefined;
const PORT = 4300;

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    launchOptions: { executablePath },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }, testIgnore: /mobile\.spec\.ts/ },
    { name: 'phone', use: { ...devices['Pixel 7'] }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: {
    command: `npx ng serve --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env['CI'],
    timeout: 180_000,
  },
});
