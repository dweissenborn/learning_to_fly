import { defineConfig } from '@playwright/test';

// End-to-end and accessibility checks. Set E2E_URL to run them against a deployed site instead of a local server.
const url = process.env.E2E_URL;
// CI has already built the site it will deploy, including the offline worker.
const localServer = process.env.CI ? 'preview' : 'dev';
export default defineConfig({
  // The app's own specs, and each module's under modules/*/e2e.
  testDir: '.',
  testMatch: ['e2e/**/*.spec.ts', 'modules/*/e2e/**/*.spec.ts'],
  timeout: 60_000,
  metadata: { offlineBuild: Boolean(url) || localServer === 'preview' },
  // Locally this uses the installed Microsoft Edge; in CI it uses Playwright's own Chromium.
  use: { baseURL: url ?? 'http://localhost:5174', channel: process.env.CI ? undefined : 'msedge', viewport: { width: 1280, height: 800 } },
  projects: [
    { name: 'desktop' },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  ],
  webServer: url ? undefined : {
    command: `npm run ${localServer} -w apps/web -- --port 5174 --strictPort`,
    url: 'http://localhost:5174',
    reuseExistingServer: false,
  },
});
