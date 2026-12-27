import { defineConfig, devices, type Project } from '@playwright/test';
import { availableParallelism, freemem } from 'node:os';
import { browserWorkers } from '../scripts/ci/browser-workers.ts';
import { liveSites } from '../scripts/deploy/targets.ts';
import { outsideSample } from './sample.ts';

/**
 * Tests the published staging sites, or the public ones with LIVE_SITE=production, which
 * production.config.ts sets. Run "pnpm deploy:staging" first, or "pnpm build:staging" for the same
 * commit. Never part of CI: it needs the network. On GitHub it runs once a week, and by
 * hand, see .github/workflows/live.yml. After every deployment only the smoke checks run, on GitHub too,
 * which smoke.config.ts chooses.
 *
 * The browser tests of e2e/ run here unchanged: they read the origins from the environment.
 */
const { targets, env, folder } = liveSites(process.env);
Object.assign(process.env, env, { TOOL_BUILD: folder });

// Read after the environment is set, since the pages follow from it.
const { pages } = await import('../e2e/site.ts');

const reused = [
  'e2e/install.spec.ts',
  'e2e/isolation.spec.ts',
  'e2e/legal.spec.ts',
  'e2e/pages.spec.ts',
  'e2e/recovery.spec.ts',
  'e2e/tool-origin.spec.ts',
  'live/browser.spec.ts',
];
const browsers = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
};

/** Everything: every page in Chromium, and a fixed sample of them in the others (S31). */
const full: Project[] = [
  // Responses as they leave Cloudflare, checked once, without a browser.
  { name: 'http', testMatch: 'live/http.spec.ts' },
  ...Object.entries(browsers).flatMap(([name, device]) => [
    {
      name,
      use: device,
      testMatch: reused,
      ...(name === 'chromium' ? {} : { grepInvert: outsideSample(pages) }),
    },
    {
      name: `${name} merge`,
      use: device,
      testMatch: 'e2e/merge.spec.ts',
      // The full flow in each language. The rest of the file needs no real host.
      grep: /merges in the chosen order without any network activity/,
    },
  ]),
];

/** On Windows, security software rewrites what Firefox receives. It is checked on GitHub, weekly. */
const smokeBrowsers =
  process.platform === 'win32' ? (['webkit'] as const) : (['firefox', 'webkit'] as const);
/**
 * Headers, policies, redirects, every page, and a job of each kind of engine: PDF, the larger one that
 * compares, and pictures. Then one job in the other browsers.
 */
const smoke: Project[] = [
  {
    name: 'smoke',
    use: browsers.chromium,
    testMatch: ['live/*.spec.ts', 'e2e/{merge,compare,image-tools,isolation}.spec.ts'],
    grep: /@smoke/,
  },
  ...smokeBrowsers.map((name) => ({
    name: `smoke ${name}`,
    use: browsers[name],
    testMatch: 'e2e/merge.spec.ts',
    grep: /@smoke/,
  })),
];

export default defineConfig({
  testDir: '..',
  // Right after a deployment, only when the new version answers everywhere.
  ...(process.env.LIVE_SUITE === 'smoke' ? { globalSetup: './new-version.ts' } : {}),
  // A folder for each site, since a run empties its own, and both may be checked at once.
  outputDir: `../test-results/live-${process.env.LIVE_SITE ?? 'staging'}`,
  fullyParallel: true,
  workers: browserWorkers({
    processors: availableParallelism(),
    freeBytes: freemem(),
    wanted: process.env.E2E_WORKERS,
  }),
  // The network is slower than a local server, and the first engine load is 4.8 MB.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: targets.shell.origin,
    trace: 'retain-on-failure',
    actionTimeout: 15_000,
  },
  projects: process.env.LIVE_SUITE === 'smoke' ? smoke : full,
});
