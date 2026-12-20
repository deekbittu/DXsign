// End-to-end test configuration: runs the production build in Chromium.
import { defineConfig, devices } from '@playwright/test';

const PREVIEW_URL = 'http://localhost:4173';
const RETRIES_ON_CI = 2;
// Lets a machine use an installed Chrome instead of downloading Playwright's Chromium.
const localChromePath = process.env.DXSIGN_CHROME_PATH;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? RETRIES_ON_CI : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: PREVIEW_URL, trace: 'on-first-retry' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(localChromePath ? { launchOptions: { executablePath: localChromePath } } : {}),
      },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url: PREVIEW_URL,
    reuseExistingServer: !process.env.CI,
  },
});
