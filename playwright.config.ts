import { defineConfig, devices } from '@playwright/test';
import path from 'path';

// Path to store authenticated browser session state
export const STORAGE_STATE = path.join(__dirname, 'e2e/.auth/user.json');

const browserChannel = process.env.CI || process.env.DOCKER ? undefined : 'chrome';

export default defineConfig({
  // Directory containing all E2E & Integration tests
  testDir: './e2e',

  // Run tests in files in parallel
  fullyParallel: true,

  // Fail the build on CI if test.only is accidentally left in the code
  forbidOnly: !!process.env.CI,

  // Retry failed tests on CI only
  retries: process.env.CI ? 2 : 0,

  // Opt out of parallel workers on CI for stability
  workers: process.env.CI ? 1 : undefined,

  // HTML reporter for local debugging + GitHub annotations on CI
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['html', { open: 'on-failure' }]],

  // Shared settings for all projects
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    // 1. Setup Project: Logs in once and saves cookies/localStorage to e2e/.auth/user.json
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        channel: browserChannel,
      },
    },

    // 2. Main Test Project: Uses saved auth state and runs all integration/functional tests
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: browserChannel,
        storageState: STORAGE_STATE,
      },
      dependencies: ['setup'],
    },
  ],

  // Automatically start local backend (:8888) and frontend (:3000) servers before running tests
  webServer: [
    {
      command: 'PATH="/usr/local/opt/node@20/bin:$PATH" npm run dev',
      cwd: path.join(__dirname, 'backend'),
      port: 8888,
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
    {
      command: 'PATH="/usr/local/opt/node@20/bin:$PATH" npm run dev',
      cwd: path.join(__dirname, 'frontend'),
      url: 'http://localhost:3000',
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
  ],
});
