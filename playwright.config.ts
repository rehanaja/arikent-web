import { defineConfig, devices } from '@playwright/test';

const WEB_PORT = 3102;
const API_PORT = 3101;

// `E2E_API_URL` menguji terhadap arikent-api yang sudah berjalan; tanpa itu dipakai tiruan.
const realApi = process.env.E2E_API_URL;
// Mis. `chrome` untuk memakai browser terpasang alih-alih Chromium milik Playwright.
const channel = process.env.E2E_BROWSER_CHANNEL;

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${String(WEB_PORT)}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...(channel ? { channel } : {}) } },
  ],
  webServer: [
    ...(realApi
      ? []
      : [
          {
            command: `node e2e/mock-api.ts ${String(API_PORT)}`,
            port: API_PORT,
            reuseExistingServer: false,
          },
        ]),
    {
      // Build production tersendiri: `rewrites` dan mode auth ditetapkan saat build.
      command: `pnpm build && pnpm exec next start --port ${String(WEB_PORT)}`,
      port: WEB_PORT,
      timeout: 300_000,
      reuseExistingServer: false,
      env: {
        API_URL: realApi ?? `http://127.0.0.1:${String(API_PORT)}`,
        NEXT_PUBLIC_AUTH_MODE: 'dev',
        ALLOW_DEV_AUTH_BUILD: '1',
      },
    },
  ],
});
