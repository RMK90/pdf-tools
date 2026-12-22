import { defineConfig, devices } from '@playwright/test';
import { stagingTargets } from '../scripts/deploy/targets.ts';

/**
 * Tests the published staging sites. Run "pnpm deploy:staging" first, or "pnpm build:staging" for
 * the same commit. Never part of CI: it needs the network. It runs on GitHub by hand only, see
 * .github/workflows/live.yml.
 *
 * The browser tests of e2e/ run here unchanged: they read the origins from the environment.
 */
Object.assign(process.env, {
  SITE_ENV: 'staging',
  SHELL_ORIGIN: stagingTargets.shell.origin,
  TOOL_ORIGIN: stagingTargets.tool.origin,
  TOOL_BUILD: 'dist-staging',
});

const reused = [
  'e2e/isolation.spec.ts',
  'e2e/pages.spec.ts',
  'e2e/tool-origin.spec.ts',
  'live/browser.spec.ts',
];
const browsers = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
};

export default defineConfig({
  testDir: '..',
  fullyParallel: true,
  // The network is slower than a local server, and the first engine load is 4.8 MB.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: stagingTargets.shell.origin,
    trace: 'retain-on-failure',
    actionTimeout: 15_000,
  },
  projects: [
    // Responses as they leave Cloudflare, checked once, without a browser.
    { name: 'http', testMatch: 'live/http.spec.ts' },
    ...Object.entries(browsers).flatMap(([name, device]) => [
      { name, use: device, testMatch: reused },
      {
        name: `${name} merge`,
        use: device,
        testMatch: 'e2e/merge.spec.ts',
        // The full flow in each language. The rest of the file needs no real host.
        grep: /merges in the chosen order without any network activity/,
      },
    ]),
  ],
});
