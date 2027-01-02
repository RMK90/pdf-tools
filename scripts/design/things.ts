import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Frame, type Page } from '@playwright/test';
import { loadSiteConfig } from '@pdf-tools/config';
import { createTranslator, isLocale } from '@pdf-tools/i18n';
import { buildPages, tools } from '@pdf-tools/tools';
import { linesPdf } from '../../fixtures/letters-invoices.ts';
import { collect, generatePdf } from '../../fixtures/pdf.ts';
import { photoJpeg } from '../../fixtures/pictures.ts';

/**
 * Takes pictures of a thing on a page while it is chosen, of its bar, and of where it is made, in "Sign PDF" and
 * "Add text" (docs/tools/signing.md, "Handling"). Needs "pnpm build" first.
 *
 *   node scripts/design/things.ts --out=<folder> [--locale=en,ar] [--dark] [--only=sign-placed]
 */
const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'screens' },
    locale: { type: 'string', default: 'en,ar' },
    dark: { type: 'boolean', default: false },
    only: { type: 'string', default: '' },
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
const letter = {
  name: 'letter.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(linesPdf()),
};
const photo = {
  name: 'photo.jpg',
  mimeType: 'image/jpeg',
  buffer: Buffer.from(photoJpeg({ size: [600, 400] })),
};
const pages = buildPages(tools, loadSiteConfig(process.env).locales.filter(isLocale));
mkdirSync(values.out, { recursive: true });
const VIEWS = [
  { name: 'phone', width: 390, height: 844, isPhone: true },
  { name: 'wide', width: 1440, height: 900, isPhone: false },
];

async function open(page: Page, id: string, locale: string, own = file): Promise<Frame> {
  const address = pages.find((one) => one.id === id && one.locale === locale)?.path;
  await page.goto(`${origins.shell}${address ?? '/'}`);
  const element = await page.waitForSelector('iframe');
  const frame = await element.contentFrame();
  if (frame === null) throw new Error('The tool did not open');
  await frame.locator('input[type=file]').first().setInputFiles([own]);
  await frame.locator('.stage[data-drawn=true]').waitFor();
  return frame;
}

/** A tool of the editor: in its bar, or behind "More". On a phone "Mark" holds the pen. */
async function useTool(frame: Frame, tool: string): Promise<void> {
  const own = frame.locator(`[data-editor] [data-tool=${tool}]`);
  if ((await own.count()) > 0) {
    await own.first().click();
    return;
  }
  if (tool === 'draw') {
    await useTool(frame, 'highlight');
    await frame.locator('.tool-settings label:has(input[value=pen])').click();
    return;
  }
  await frame.locator('[data-editor] [data-tool=more]').click();
  await frame.locator(`[data-more=${tool}], [role=menu] [data-item=${tool}]`).first().click();
}

type Spot = readonly [x: number, y: number];
/** A signature on the pad, in blue. */
async function write(page: Page, frame: Frame): Promise<void> {
  const box = await frame.locator('.sign-pad').boundingBox();
  if (box === null) throw new Error('There is no pad');
  const at = (x: number, y: number) => [box.x + x * box.width, box.y + y * box.height] as const;
  const way = Array.from({ length: 60 }, (_, step) => {
    const along = step / 59;
    return at(0.15 + along * 0.7, 0.55 - Math.sin(along * 15) * 0.25 * (1 - along));
  });
  const [first = at(0, 0), ...others] = way;
  await page.mouse.move(...first);
  await page.mouse.down();
  for (const place of others) await page.mouse.move(...place);
  await page.mouse.up();
  await frame.locator('.sign-panel .part-dots label').nth(1).click();
}

/** What cannot be seen in one tool keeps nobody from looking at the others. */
async function part(name: string, show: () => Promise<void>): Promise<void> {
  if (!name.startsWith(values.only)) return;
  try {
    await show();
  } catch (error) {
    process.exitCode = 1;
    console.error(`${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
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
      page.setDefaultTimeout(10_000);
      const shot = (step: string) =>
        page.screenshot({
          path: path.join(values.out, `${step}-${name}-${locale}${values.dark ? '-dark' : ''}.png`),
        });

      await part(`sign, ${name}, ${locale}`, async () => {
        const sign = await open(page, 'sign', locale);
        await shot('sign-pad');
        await write(page, sign);
        await shot('sign-drawn');
        await sign.locator('[data-action=add-drawing]').click();
        await sign.locator('.placed-frame').waitFor();
        await page.waitForTimeout(300);
        await shot('sign-chosen');
      });
      await part(`add-text, ${name}, ${locale}`, async () => {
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
      });
      /** One state of the editor, from the beginning. */
      const editor = (step: string, work: (edit: Frame) => Promise<void>) =>
        part(`${step}, ${name}, ${locale}`, async () => {
          const edit = await open(page, 'edit-pdf', locale, letter);
          await edit.locator('.stage [data-word]').first().waitFor({ state: 'attached' });
          await work(edit);
          await page.waitForTimeout(500);
          await shot(`edit-${step}`);
        });
      /** In shares of the open page. */
      const onPage = async (edit: Frame, x: number, y: number) => {
        const box = await edit.locator('.stage').boundingBox();
        if (box === null) throw new Error('There is no page');
        return [box.x + box.width * x, box.y + box.height * y] as const;
      };
      const sign = async (edit: Frame) => {
        await useTool(edit, 'sign');
        await edit.locator('.sign-pad').waitFor();
        await page.waitForTimeout(400);
        await write(page, edit);
      };
      const signed = async (edit: Frame) => {
        await sign(edit);
        await edit.locator('[data-action=add-drawing]').click();
        await edit.locator('.placed-frame').waitFor();
      };
      const drag = async (edit: Frame, from: Spot, to: Spot) => {
        await page.mouse.move(...(await onPage(edit, ...from)));
        await page.mouse.down();
        await page.mouse.move(...(await onPage(edit, ...to)), { steps: 8 });
        await page.mouse.up();
      };
      const selectWords = async (edit: Frame) => {
        const words = edit.locator('.stage [data-word]');
        if (isPhone) {
          await words.nth(9).dblclick();
          return;
        }
        const [first, last] = [
          await words.nth(12).boundingBox(),
          await words.nth(15).boundingBox(),
        ];
        if (first === null || last === null) throw new Error('There are no words');
        await page.mouse.move(first.x + 2, first.y + first.height / 2);
        await page.mouse.down();
        await page.mouse.move(last.x + last.width - 4, last.y + last.height / 2, { steps: 6 });
        await page.mouse.up();
      };
      await editor('sign-sheet', sign);
      await editor('sign-placed', signed);
      await editor('sign-pinched', async (edit) => {
        await signed(edit);
        const box = await edit.locator('.placed-frame').boundingBox();
        if (box === null) throw new Error('There is no signature');
        const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
        if (!isPhone) {
          // Held at its corner, without letting go.
          await page.mouse.move(box.x + box.width, box.y + box.height);
          await page.mouse.down();
          await page.mouse.move(box.x + box.width + 90, box.y + box.height + 30, { steps: 6 });
          return;
        }
        const cdp = await page.context().newCDPSession(page);
        const fingers = (type: 'touchStart' | 'touchMove', apart: number) =>
          cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: [-1, 1].map((side, id) => ({ id, x: x + side * apart, y: y + side * 6 })),
          });
        await fingers('touchStart', 25);
        for (const apart of [30, 36, 42, 50]) await fingers('touchMove', apart);
      });
      await page.mouse.up();
      await editor('text-typing', async (edit) => {
        await useTool(edit, 'text');
        const spot = await onPage(edit, 0.3, isPhone ? 0.6 : 0.45);
        await (isPhone ? page.touchscreen.tap(...spot) : page.mouse.click(...spot));
        await page.keyboard.type(locale === 'ar' ? 'محمد علي' : 'Ann Example');
      });
      await editor('text-chosen', async (edit) => {
        await useTool(edit, 'text');
        const spot = await onPage(edit, 0.3, isPhone ? 0.6 : 0.45);
        await (isPhone ? page.touchscreen.tap(...spot) : page.mouse.click(...spot));
        await page.keyboard.type(locale === 'ar' ? 'محمد علي' : 'Ann Example');
        await page.keyboard.press('Escape');
        await edit.locator('.placed canvas').waitFor();
      });
      await editor('words', selectWords);
      await editor('mark-chosen', async (edit) => {
        await selectWords(edit);
        await edit.locator('.word-bar-room [data-action=highlight]').click();
      });
      await editor('marker', (edit) => useTool(edit, 'highlight'));
      await editor('pen', (edit) => useTool(edit, 'draw'));
      await editor('shape-chosen', async (edit) => {
        await useTool(edit, 'shape');
        await drag(edit, [0.2, 0.4], [0.6, 0.5]);
      });
      await editor('note', async (edit) => {
        await useTool(edit, 'note');
        await edit.locator('.stage-scroller').press('Enter');
      });
      await editor('line', async (edit) => {
        await useTool(edit, 'line');
        const line = await edit.locator('.stage [data-line]').nth(3).boundingBox();
        if (line === null) throw new Error('There is no line');
        const middle = [line.x + line.width / 2, line.y + line.height / 2] as const;
        await (isPhone ? page.touchscreen.tap(...middle) : page.mouse.click(...middle));
        await edit.locator('.line-field input').waitFor();
      });
      await editor('stamp-sheet', (edit) => useTool(edit, 'stamp'));
      await editor('stamp-chosen', async (edit) => {
        await useTool(edit, 'stamp');
        await edit.locator('[data-stamp=Approved]').click();
        await edit.locator('.placed-frame').waitFor();
      });
      await editor('image-chosen', async (edit) => {
        await useTool(edit, 'image');
        await edit.locator('[data-sheet] input[type=file]').first().setInputFiles([photo]);
        await edit.locator('.placed canvas').waitFor();
      });
      await editor('code-sheet', async (edit) => {
        await useTool(edit, 'qr');
        await edit.locator('[data-sheet] input').fill('example.com');
      });
      await part(`redact, ${name}, ${locale}`, async () => {
        const redact = await open(page, 'redact', locale);
        await redact.locator('.stage-scroller').press('Enter');
        await page.waitForTimeout(300);
        await shot('redact-chosen');
      });
      await part(`crop, ${name}, ${locale}`, async () => {
        const crop = await open(page, 'crop', locale);
        const whole = await crop.locator('.stage').boundingBox();
        if (whole === null) throw new Error('There is no page');
        await page.mouse.move(whole.x + whole.width * 0.2, whole.y + whole.height * 0.2);
        await page.mouse.down();
        const end = [whole.x + whole.width * 0.8, whole.y + whole.height * 0.6] as const;
        await page.mouse.move(...end, { steps: 6 });
        await page.mouse.up();
        await shot('crop-drawn');
      });
      await context.close();
    }
  }
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}
