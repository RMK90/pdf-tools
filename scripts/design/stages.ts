import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Page } from '@playwright/test';
import { loadSiteConfig } from '@pdf-tools/config';
import { buildPages, tools } from '@pdf-tools/tools';
import { fixture } from '../../fixtures/index.ts';
import { collect, generatePdf } from '../../fixtures/pdf.ts';
import { photoJpeg } from '../../fixtures/pictures.ts';

/**
 * Takes a picture of every tool with a page or picture to work on, in the window as people see it
 * after choosing a file, and prints where its parts are. Needs "pnpm build" first.
 *
 *   node scripts/design/stages.ts --out=<folder> [--locale=ar] [--tool=crop] [--label=before]
 */
const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'screens' },
    locale: { type: 'string', default: 'en' },
    tool: { type: 'string' },
    label: { type: 'string', default: 'after' },
  },
});
const { origins } = loadSiteConfig(process.env);
const servers = [
  ['web', origins.shell],
  ['tool-frame', origins.tool],
].map(([app = '', origin = '']) =>
  spawn(process.execPath, [
    'scripts/static-server/serve.ts',
    `apps/${app}/dist`,
    new URL(origin).port,
  ]),
);

const pdf = (name: string, pages: number) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(collect(generatePdf({ kind: 'mixed', pages, bytes: 60_000, label: name }))),
});
const made = (name: string, bytes: Uint8Array, mimeType = 'application/pdf') => ({
  name,
  mimeType,
  buffer: Buffer.from(bytes),
});
const filesFor = (id: string) => {
  if (id === 'crop-image')
    return [made('photo.jpg', photoJpeg({ size: [1200, 800] }), 'image/jpeg')];
  if (id === 'fill-form') return [made('form.pdf', fixture('form-detailed').make())];
  if (id === 'compare') return [pdf('before.pdf', 3), pdf('after.pdf', 4)];
  return [pdf('report.pdf', 8)];
};
const sizes = [
  { name: '1280', viewport: { width: 1280, height: 900 } },
  { name: '390', viewport: { width: 390, height: 844 } },
];

const browser = await chromium.launch();
try {
  mkdirSync(values.out, { recursive: true });
  const pages = buildPages(tools, ['en', 'ar']).filter(
    ({ id, locale, tool, variant }) =>
      locale === values.locale &&
      !variant &&
      (values.tool === undefined || id === values.tool) &&
      (tool?.run.stage !== undefined || tool?.run.cropsPicture === true || id === 'compare'),
  );
  const shoot = async (page: Page, id: string, address: string, size: string) => {
    await page.goto(origins.shell + encodeURI(address));
    const frame = page.frameLocator('#tool-frame iframe');
    await frame.locator('input[type=file]').setInputFiles(filesFor(id));
    if (id === 'compare') await frame.locator('[data-action=start]').click();
    const stage = frame.locator('.stage-scroller:visible, .picture-stage').first();
    await stage.waitFor();
    await page.waitForTimeout(2000);
    const top = async (selector: string) => {
      const found = frame.locator(selector).first();
      if ((await found.count()) === 0) return undefined;
      return Math.round((await found.boundingBox())?.y ?? NaN);
    };
    const own = Math.round((await page.locator('#tool-frame iframe').boundingBox())?.y ?? 0);
    const at = (await stage.boundingBox())?.y ?? 0;
    console.log(
      `${id} ${size}: frame at ${String(own)}, stage ${String(Math.round(at) - own)} below it, main control at ${String(await top('[data-action=start]'))}`,
    );
    await page.screenshot({
      path: path.join(values.out, `${id}-${values.locale}-${size}-${values.label}.png`),
    });
  };
  for (const { name, viewport } of sizes) {
    await Promise.all(
      pages.map(async ({ id, path: address }) => {
        const page = await browser.newPage({ viewport });
        await shoot(page, id, address, name);
        await page.close();
      }),
    );
  }
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}
