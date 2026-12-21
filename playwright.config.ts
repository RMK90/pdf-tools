import { loadSiteConfig } from '@pdf-tools/config';
import { defineConfig, devices } from '@playwright/test';

const { origins } = loadSiteConfig(process.env);
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: origins.shell, trace: 'retain-on-failure' },
  // Two origins, as in production: pages on one, documents on the other. Both serve the output of
  // "pnpm build", so build first.
  webServer: [serve('apps/web/dist', origins.shell), serve('apps/tool-frame/dist', origins.tool)],
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'mobile', use: devices['Pixel 7'] },
  ],
});

function serve(folder: string, origin: string) {
  const { port } = new URL(origin);
  return {
    command: `node scripts/static-server/serve.ts ${folder} ${port}`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
  };
}
