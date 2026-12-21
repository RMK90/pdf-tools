import { loadSiteConfig } from '@pdf-tools/config';
import { defineConfig, devices } from '@playwright/test';

const { origins } = loadSiteConfig(process.env);
export const goldenOrigin = 'http://localhost:4398';
/** A build with ads turned on, for the rules about where they may be. */
export const adsOrigin = 'http://localhost:4397';
const adsToolOrigin = 'http://localhost:4396';
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: origins.shell, trace: 'retain-on-failure', actionTimeout: 10_000 },
  // Two origins, as in production: pages on one, documents on the other. Both serve the output of
  // "pnpm build", so build first.
  webServer: [
    serve('apps/web/dist', origins.shell),
    serve('apps/tool-frame/dist', origins.tool),
    buildAndServeGolden(),
    buildAndServeAds('web', 'astro build', adsOrigin),
    buildAndServeAds('tool-frame', 'vite build --logLevel error', adsToolOrigin),
  ],
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    // With another density, Chromium's emulation lays out frames of other origins far too narrow.
    { name: 'mobile', use: { ...devices['Pixel 7'], deviceScaleFactor: 1 } },
  ],
});

/** A page that runs the golden suite. It is no part of the site, so only the tests build it. */
function buildAndServeGolden() {
  const server = serve('apps/tool-frame/dist-golden', goldenOrigin);
  const build =
    'pnpm --filter @pdf-tools/tool-frame exec vite build --mode golden --logLevel error';
  return {
    ...server,
    command: `${build} && ${server.command}`,
    url: `${goldenOrigin}/golden.html`,
  };
}

function buildAndServeAds(app: 'web' | 'tool-frame', build: string, origin: string) {
  const server = serve(`apps/${app}/dist-ads`, origin);
  return {
    ...server,
    command: `pnpm --filter @pdf-tools/${app} exec ${build} --outDir dist-ads && ${server.command}`,
    env: { FEATURE_ADS: 'true', SHELL_ORIGIN: adsOrigin, TOOL_ORIGIN: adsToolOrigin },
  };
}

function serve(folder: string, origin: string) {
  const { port } = new URL(origin);
  return {
    command: `node scripts/static-server/serve.ts ${folder} ${port}`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
  };
}
