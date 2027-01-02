import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Frame, type Page } from '@playwright/test';
import { loadSiteConfig } from '@pdf-tools/config';
import { createTranslator, isLocale } from '@pdf-tools/i18n';
import { buildPages, tools } from '@pdf-tools/tools';
import { collect, generatePdf } from '../../fixtures/pdf.ts';

/**
 * Takes pictures of a thing on a page while it is chosen, of its bar, and of where it is made, in "Sign PDF" and
 * "Add text" (docs/tools/signing.md, "Handling"). Needs "pnpm build" first.
 *
 *   node scripts/design/things.ts --out=<folder> [--locale=en,ar] [--dark]
 */
const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'screens' },
    locale: { type: 'string', default: 'en,ar' },
    dark: { type: 'boolean', default: false },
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
const file = {
  name: 'report.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(
    collect(generatePdf({ kind: 'mixed', pages: 2, bytes: 60_000, label: 'report' })),
  ),
};
const pages = buildPages(tools, loadSiteConfig(process.env).locales.filter(isLocale));
mkdirSync(values.out, { recursive: true });
const VIEWS = [
  { name: 'phone', width: 390, height: 844, isPhone: true },
  { name: 'wide', width: 1440, height: 900, isPhone: false },
];

async function open(page: Page, id: string, locale: string): Promise<Frame> {
  const address = pages.find((one) => one.id === id && one.locale === locale)?.path;
  await page.goto(`${origins.shell}${address ?? '/'}`);
  const element = await page.waitForSelector('iframe');
  const frame = await element.contentFrame();
  if (frame === null) throw new Error('The tool did not open');
  await frame.locator('input[type=file]').first().setInputFiles([file]);
  await frame.locator('.stage[data-drawn=true]').waitFor();
  return frame;
}

// Without the flag, Chromium lays out the frame of the tool at half its width on a screen of this kind.
const browser = await chromium.launch({ args: ['--disable-site-isolation-trials'] });
try {
  for (const locale of values.locale.split(',').filter(isLocale)) {
    const t = createTranslator(locale);
    for (const { name, width, height, isPhone } of VIEWS) {
      const context = await browser.newContext({
        ...{ viewport: { width, height }, deviceScaleFactor: isPhone ? 2 : 1 },
        ...{ hasTouch: isPhone, isMobile: isPhone },
        colorScheme: values.dark ? 'dark' : 'light',
      });
      const page = await context.newPage();
      const shot = (step: string) =>
        page.screenshot({
          path: path.join(values.out, `${step}-${name}-${locale}${values.dark ? '-dark' : ''}.png`),
        });

      const sign = await open(page, 'sign', locale);
      await shot('sign-pad');
      const box = await sign.locator('.sign-pad').boundingBox();
      if (box === null) throw new Error('There is no pad');
      const at = (x: number, y: number) => [box.x + x * box.width, box.y + y * box.height] as const;
      await page.mouse.move(...at(0.15, 0.7));
      await page.mouse.down();
      for (const [x, y] of [
        [0.3, 0.25],
        [0.33, 0.75],
        [0.5, 0.45],
        [0.55, 0.75],
        [0.85, 0.65],
      ] as const)
        await page.mouse.move(...at(x, y), { steps: 8 });
      await page.mouse.up();
      await sign.locator('.part-dots input').nth(1).check({ force: true });
      await shot('sign-drawn');
      await sign.locator('[data-action=add-drawing]').click();
      await sign.locator('.placed-frame').waitFor();
      await page.waitForTimeout(300);
      await shot('sign-chosen');

      const text = await open(page, 'add-text', locale);
      await shot('text-first');
      const stage = await text.locator('.stage').boundingBox();
      if (stage === null) throw new Error('There is no page');
      const spot = [stage.x + stage.width * 0.4, stage.y + stage.height * 0.55] as const;
      await (isPhone ? page.touchscreen.tap(...spot) : page.mouse.click(...spot));
      await page.keyboard.type(locale === 'ar' ? 'محمد علي' : 'Ann Example');
      await shot('text-typing');
      await page.keyboard.press('Escape');
      await text.locator('.placed canvas').waitFor();
      await page.waitForTimeout(300);
      await shot('text-chosen');
      const more = text.getByRole('button', { name: t('thing.more') });
      if (await more.isVisible()) {
        await more.click();
        await shot('text-more');
      }

      const redact = await open(page, 'redact', locale);
      await redact.locator('.stage-scroller').press('Enter');
      await page.waitForTimeout(300);
      await shot('redact-chosen');
      const crop = await open(page, 'crop', locale);
      const whole = await crop.locator('.stage').boundingBox();
      if (whole === null) throw new Error('There is no page');
      await page.mouse.move(whole.x + whole.width * 0.2, whole.y + whole.height * 0.2);
      await page.mouse.down();
      const end = [whole.x + whole.width * 0.8, whole.y + whole.height * 0.6] as const;
      await page.mouse.move(...end, { steps: 6 });
      await page.mouse.up();
      await shot('crop-drawn');
      await context.close();
    }
  }
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}
