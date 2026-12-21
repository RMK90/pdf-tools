import { defineConfig, devices } from '@playwright/test';

// An explicit address: "localhost" can mean IPv4 or IPv6, and browsers do not agree on which.
const host = '127.0.0.1';
const port = 4321;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://${host}:${String(port)}`, trace: 'retain-on-failure' },
  webServer: {
    // Serves the output of "pnpm build", so build first.
    command: `pnpm --filter @pdf-tools/web preview --host ${host} --port ${String(port)}`,
    url: `http://${host}:${String(port)}/`,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'mobile', use: devices['Pixel 7'] },
  ],
});
