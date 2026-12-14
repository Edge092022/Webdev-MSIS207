import { defineConfig, devices } from '@playwright/test';

// E2E gate (Ex 3.1): runs against the production build served by `vite preview`.
// The API is mocked per test with page.route, so no backend, database or cloud account is needed.
// The VITE_FIREBASE_* values are fake placeholders: Firebase web config is public, and no
// test signs in, so the SDK never has to reach Google.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    // CI installs Playwright's Chromium. Locally you may point to an installed Chrome instead.
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      VITE_FIREBASE_API_KEY: 'e2e-fake-api-key',
      VITE_FIREBASE_AUTH_DOMAIN: 'e2e-fake.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'e2e-fake',
      VITE_FIREBASE_APP_ID: '1:000000000000:web:e2efake',
    },
  },
});
