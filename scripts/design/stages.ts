import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Page } from '@playwright/test';
import { loadSiteConfig } from '@pdf-tools/config';
import { isLocale } from '@pdf-tools/i18n';
import { buildPages, tools } from '@pdf-tools/tools';
import { brokenArabicPdf, brokenKind } from '../../fixtures/broken-arabic.ts';
import { excelPdf } from '../../fixtures/excel.ts';
import { manyHiddenPdf } from '../../fixtures/hidden.ts';
import { fixture } from '../../fixtures/index.ts';
import { collect, generatePdf } from '../../fixtures/pdf.ts';
import { photoJpeg } from '../../fixtures/pictures.ts';
import { filePdf, scans } from '../../fixtures/scans.ts';
import { wordPdf } from '../../fixtures/word.ts';
import { everydayZip } from '../../fixtures/zips.ts';

/**
 * Takes a picture of every tool, in the window as people see it after choosing a file, and prints
 * where its parts are. With --results, the result as well. Needs "pnpm build" first.
 *
 *   node scripts/design/stages.ts --out=<folder> [--locale=ar] [--tool=crop,split] [--label=before]
 */
const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'screens' },
    locale: { type: 'string', default: 'en' },
    tool: { type: 'string' },
    label: { type: 'string', default: 'after' },
    results: { type: 'boolean', default: false },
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
const photo = (name: string, size: [number, number]) =>
  made(name, photoJpeg({ size }), 'image/jpeg');
const only = values.tool?.split(',');
const filesFor = (id: string) => {
  if (id === 'images-to-pdf' || id === 'convert-image' || id === 'compress-image') {
    return [photo('photo.jpg', [1200, 800]), photo('tall.jpg', [900, 1200])];
  }
  if (id.startsWith('crop-image') || id === 'resize-image')
    return [photo('photo.jpg', [1200, 800])];
  if (id === 'inspect') return [made('offer.pdf', manyHiddenPdf())];
  if (id === 'repair-arabic')
    return [made('letter.pdf', brokenArabicPdf(brokenKind('wrong-letter'), 2))];
  if (id === 'pdf-to-word') return [made('report.pdf', wordPdf())];
  if (id === 'pdf-to-excel')
    return [made('report.pdf', excelPdf({ isArabic: values.locale === 'ar' }))];
  if (id === 'zip') return [pdf('report.pdf', 3), photo('photo.jpg', [1200, 800])];
  if (id === 'unzip')
    return [made('project.zip', everydayZip(values.locale === 'ar'), 'application/zip')];
  if (id === 'merge') return [pdf('first.pdf', 3), pdf('second.pdf', 4)];
  if (id === 'fill-form') return [made('form.pdf', fixture('form-detailed').make())];
  if (id === 'compare') return [pdf('before.pdf', 3), pdf('after.pdf', 4)];
  if (id === 'unlock') return [made('report.pdf', fixture('encrypted-aes-256').make())];
  return [pdf('report.pdf', 8)];
};
/** It takes scans and starts by itself, so there is a picture of it before the file and of its result. */
const SCANS = 'ocr';
const scanFile = async () => {
  const scan = scans.filter(({ name }) => name === (values.locale === 'ar' ? 'arabic' : 'english'));
  return made('scan.pdf', new Uint8Array(await (await filePdf([...scan, ...scan])).arrayBuffer()));
};
const fileName = (id: string) => id.replace('/', '-');
const AT_ONCE = 6;
const sizes = [
  { name: '1280', viewport: { width: 1280, height: 900 } },
  { name: '390', viewport: { width: 390, height: 844 } },
];

const browser = await chromium.launch();
try {
  mkdirSync(values.out, { recursive: true });
  const siteLocales = loadSiteConfig(process.env).locales.filter(isLocale);
  const pages = buildPages(tools, siteLocales).filter(
    ({ id, locale, tool, variant }) =>
      tool !== undefined &&
      locale === values.locale &&
      (!variant || variant.idPhoto !== undefined) &&
      (only === undefined || only.includes(id)),
  );
  const shoot = async (page: Page, id: string, address: string, size: string) => {
    await page.goto(origins.shell + encodeURI(address));
    const frame = page.frameLocator('#tool-frame iframe');
    const picture = path.join(
      values.out,
      `${fileName(id)}-${values.locale}-${size}-${values.label}.png`,
    );
    if (id === SCANS) {
      await frame.locator('.scan-languages[data-language=ready]').waitFor();
      await page.screenshot({ path: picture });
      return;
    }
    await frame.locator('input[type=file]').first().setInputFiles(filesFor(id));
    // What people see of their file: a page to work on, the grid of pages, or the small picture.
    const stage = frame
      .locator(
        '.stage-scroller:visible, .page-scroller:visible, [data-view]:visible, .preview:visible, .inspect:visible, .password',
      )
      .first();
    await stage.waitFor();
    await page.waitForTimeout(1200);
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
    await page.screenshot({ path: picture });
  };
  /** Of the tools that can start without anything being typed or placed. */
  const shootResult = async (page: Page, id: string, size: string) => {
    const frame = page.frameLocator('#tool-frame iframe');
    const start = frame.locator('[data-action=start]');
    if (id === SCANS) await frame.locator('input[type=file]').setInputFiles([await scanFile()]);
    else if ((await start.count()) === 0) return;
    if (id === 'split') await frame.locator('.page-gap').nth(2).click();
    if (id === 'extract-pages' || id === 'delete-pages') {
      await frame.locator('[role=gridcell]').first().click();
    }
    if (id === 'protect') {
      for (const field of await frame.locator('input[type=password]').all()) {
        await field.fill('secret');
      }
    }
    if (id !== SCANS) {
      if (await start.isDisabled()) return;
      await start.click();
    }
    await frame
      .locator('#tool a[download][data-kind=main], [data-save-all], [data-answer]')
      .first()
      .waitFor();
    await page.waitForTimeout(1200);
    await page.screenshot({
      path: path.join(
        values.out,
        `${fileName(id)}-${values.locale}-${size}-${values.label}-result.png`,
      ),
    });
  };
  const shots = pages.flatMap((page) => sizes.map((size) => ({ page, size })));
  // A few at a time, so that none waits for the processor.
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let shot = shots.shift(); shot !== undefined; shot = shots.shift()) {
        const { page: at, size } = shot;
        const page = await browser.newPage({ viewport: size.viewport });
        await shoot(page, at.id, at.path, size.name);
        if (values.results) await shootResult(page, at.id, size.name);
        await page.close();
      }
    }),
  );
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}
