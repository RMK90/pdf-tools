import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { loadSiteConfig } from '@pdf-tools/config';
import { isLocale } from '@pdf-tools/i18n';
import { buildPages, tools } from '@pdf-tools/tools';
import { adUnits } from '../../playwright.config.ts';
import { collect, generatePdf } from '../../fixtures/pdf.ts';

/**
 * Takes pictures of the home page and of tool pages for the owner, with made-up files. Builds both
 * sites for ports of its own, so that it can run beside the browser tests.
 *
 *   node scripts/design/screens.ts --out=<folder> [--ads] [--tool=merge,split] [--files]
 */
const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'screens' },
    ads: { type: 'boolean', default: false },
    tool: { type: 'string', default: 'merge' },
    /** Shows the tool with two files in it. */
    files: { type: 'boolean', default: false },
  },
});
const shell = 'http://localhost:4501';
const tool = 'http://localhost:4502';
const env = {
  ...process.env,
  SHELL_ORIGIN: shell,
  TOOL_ORIGIN: tool,
  ...(values.ads ? { FEATURE_ADS: 'true', AD_SLOTS: 'all', AD_UNITS: adUnits } : {}),
};
const run = (args: string) => {
  const { status } = spawnSync(`pnpm ${args}`, { shell: true, stdio: 'inherit', env });
  if (status !== 0) throw new Error(`pnpm ${args} failed`);
};
run('--filter @pdf-tools/web exec astro build --silent --outDir dist-screens');
run('--filter @pdf-tools/tool-frame exec vite build --logLevel error --outDir dist-screens');

const servers = [
  ['web', '4501'],
  ['tool-frame', '4502'],
].map(([app = '', port = '']) =>
  spawn(process.execPath, ['scripts/static-server/serve.ts', `apps/${app}/dist-screens`, port]),
);
const browser = await chromium.launch();
try {
  mkdirSync(values.out, { recursive: true });
  const siteLocales = loadSiteConfig(process.env).locales.filter(isLocale);
  const wanted = ['home', ...values.tool.split(',')];
  const pages = buildPages(tools, siteLocales).filter(({ id }) => wanted.includes(id));
  const shots = pages.flatMap((page) =>
    (['light', 'dark'] as const).flatMap((colorScheme) =>
      ([1280, 390] as const).map((width) => ({ ...page, colorScheme, width })),
    ),
  );
  await Promise.all(
    shots.map(async ({ id, locale, path: address, colorScheme, width }) => {
      const page = await browser.newPage({ colorScheme, viewport: { width, height: 800 } });
      // The places for ads show as empty boxes. Google is never asked.
      await page.route(/^https:/, (route) => route.abort());
      await page.goto(shell + encodeURI(address), { waitUntil: 'networkidle' });
      if (values.files && id !== 'home') {
        const frame = page.frames().find((candidate) => candidate.url().startsWith(tool));
        const made = ['annual-report.pdf', 'appendix.pdf'].map((name, at) => ({
          name,
          mimeType: 'application/pdf',
          buffer: Buffer.from(
            collect(generatePdf({ kind: 'mixed', pages: 12 - at * 7, bytes: 60_000, label: name })),
          ),
        }));
        await frame
          ?.locator('input[type=file]')
          .first()
          .setInputFiles(made.slice(0, id === 'merge' ? 2 : 1));
        await page.waitForTimeout(3000);
      }
      const name = [
        id,
        locale,
        colorScheme,
        width === 390 ? 'phone' : 'desktop',
        ...(values.ads ? ['ads'] : []),
      ].join('-');
      // The window is made as tall as the page. "fullPage" gives a frame no width for a moment, and
      // the tool then asks for more height than it needs.
      const height = await page.evaluate<number>('document.documentElement.scrollHeight');
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(values.out, `${name}.png`) });
      await page.close();
    }),
  );
  console.log(`${String(shots.length)} pictures in ${values.out}`);
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}
