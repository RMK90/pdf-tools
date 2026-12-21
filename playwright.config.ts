import { loadSiteConfig } from '@pdf-tools/config';
import { defineConfig, devices } from '@playwright/test';

const { origins } = loadSiteConfig(process.env);
export const goldenOrigin = 'http://localhost:4398';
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
  webServer: [
    serve('apps/web/dist', origins.shell),
    serve('apps/tool-frame/dist', origins.tool),
    buildAndServeGolden(),
  ],
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'mobile', use: devices['Pixel 7'] },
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

function serve(folder: string, origin: string) {
  const { port } = new URL(origin);
  return {
    command: `node scripts/static-server/serve.ts ${folder} ${port}`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
  };
}
