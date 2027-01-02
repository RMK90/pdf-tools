import { loadSiteConfig } from '@pdf-tools/config';
import { exampleProduction } from '@pdf-tools/config/example';
import { defineConfig, devices } from '@playwright/test';
import { availableParallelism, freemem } from 'node:os';
import path from 'node:path';
import { browserWorkers } from './scripts/ci/browser-workers.ts';
import { FAILED_TESTS } from './scripts/e2e/failed-tests.ts';

const { origins } = loadSiteConfig(process.env);
/**
 * Two copies of the repository can run their tests side by side: E2E_PORTS moves the ports named here, and
 * SHELL_ORIGIN and TOOL_ORIGIN those of the two sites, which have to be the same for the build.
 */
const portOf = (usual: number) => usual + Number(process.env.E2E_PORTS ?? 0);
export const goldenOrigin = `http://localhost:${String(portOf(4398))}`;
/**
 * Builds with ads turned on, for the rules about where they may be: with every slot, with those that
 * the config enables, and with a few that stand alone.
 */
export const adBuilds = [
  { name: 'every slot', folder: 'dist-ads', ports: [4397, 4396], slots: 'all' },
  { name: 'the default slots', folder: 'dist-ads-default', ports: [4394, 4393], slots: undefined },
  {
    name: 'single slots',
    folder: 'dist-ads-some',
    ports: [4392, 4391],
    slots: 'home-side-lower,tool-beside,tool-side-lower',
  },
].map((build) => ({
  ...build,
  origin: `http://localhost:${String(portOf(build.ports[0] ?? 0))}`,
  tool: `http://localhost:${String(portOf(build.ports[1] ?? 0))}`,
}));
/** Made-up ad units, one for every place. The tests answer for Google themselves. */
export const adUnits = Object.keys(loadSiteConfig({}).ads.slots)
  .map((name, at) => `${name}=${String(1_000_000_000 + at)}`)
  .join(',');
/** A build for production, whose addresses the test itself answers. */
export const productionOrigins = {
  shell: exampleProduction.SHELL_ORIGIN as string,
  tool: exampleProduction.TOOL_ORIGIN as string,
};
const isCI = Boolean(process.env.CI);
export const ownReporter = path.join(import.meta.dirname, 'scripts/e2e/reporter.ts');

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  ...FAILED_TESTS,
  // Half of the processors, or as many as the free memory carries. E2E_WORKERS overrides it.
  workers: browserWorkers({
    processors: availableParallelism(),
    freeBytes: freemem(),
    wanted: process.env.E2E_WORKERS,
  }),
  reporter: [
    ...(isCI ? ([['github'], ['html', { open: 'never' }]] as const) : ([['list']] as const)),
    // Leaves out what E2E_SPECS does not ask for, and names what is unsteady. It has to be in every run.
    [ownReporter],
  ],
  use: { baseURL: origins.shell, trace: 'retain-on-failure', actionTimeout: 10_000 },
  // Two origins, as in production: pages on one, documents on the other. Both serve the output of
  // "pnpm build", so build first.
  webServer: [
    serve('apps/web/dist', origins.shell),
    serve('apps/tool-frame/dist', origins.tool),
    buildAndServeGolden(),
    ...adBuilds.flatMap((build) => [
      buildAndServeAds('web', 'astro build', build),
      buildAndServeAds('tool-frame', 'vite build --logLevel error', build),
    ]),
    buildForProduction(),
  ],
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    // The tools whose tests look at what is visible, chosen or in a state, in dark colours.
    {
      name: 'dark',
      use: { ...devices['Desktop Chrome'], colorScheme: 'dark' },
      testMatch:
        /\/(merge|page-tools|split|split-first|reorder|signing|add-text|edit-pdf|edit-pdf-add-pages|edit-pdf-sign-pages|edit-pdf-form|edit-pdf-line|edit-pdf-own-font|edit-pdf-draw|edit-pdf-marks|edit-pdf-together|edit-pdf-finish|edit-pdf-reader|edit-pdf-window|edit-pdf-organise|edit-pdf-panels|stamps|edit|repair|image-tools|pdf-to-text|crop-image|id-photo|bates|compare|redact|inspect|repair-arabic|pdf-to-word|pdf-to-excel|scan-to-word|scan-to-excel|open-file|zip|unzip|ocr|viewer)\.spec\.ts$/,
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        // Firefox saves a WebP and opens it in a tab as well. Playwright then sees no download.
        launchOptions: {
          firefoxUserPrefs: { 'browser.download.viewableInternally.enabledTypes': '' },
        },
      },
    },
    { name: 'webkit', use: devices['Desktop Safari'] },
    // With another density, Chromium's emulation lays out frames of other origins far too narrow.
    // It is the engine of Chromium again, so the files of real size say nothing new here.
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], deviceScaleFactor: 1 },
      testIgnore: /\/real-files\.spec\.ts$/,
    },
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

function buildAndServeAds(
  app: 'web' | 'tool-frame',
  build: string,
  { folder, origin, tool, slots }: (typeof adBuilds)[number],
) {
  const server = serve(`apps/${app}/${folder}`, app === 'web' ? origin : tool);
  return {
    ...server,
    command: `pnpm --filter @pdf-tools/${app} exec ${build} --outDir ${folder} && ${server.command}`,
    env: {
      FEATURE_ADS: 'true',
      AD_UNITS: adUnits,
      SHELL_ORIGIN: origin,
      TOOL_ORIGIN: tool,
      ...(slots === undefined ? {} : { AD_SLOTS: slots }),
    },
  };
}

/** Both sites. One is served, only so that Playwright waits for the builds. */
function buildForProduction() {
  const build = (app: string, command: string) =>
    `pnpm --filter @pdf-tools/${app} exec ${command} --outDir dist-production`;
  const server = serve(
    'apps/tool-frame/dist-production',
    `http://localhost:${String(portOf(4395))}`,
  );
  return {
    ...server,
    command: [
      build('web', 'astro build'),
      build('tool-frame', 'vite build --logLevel error'),
      server.command,
    ].join(' && '),
    env: { ...exampleProduction, GOOGLE_SITE_VERIFICATION: 'example-google' },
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
