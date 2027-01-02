import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Frame, type Page } from '@playwright/test';
import { loadSiteConfig } from '@pdf-tools/config';
import { isLocale } from '@pdf-tools/i18n';
import { buildPages, tools } from '@pdf-tools/tools';
import { fixtureFile, useTool } from '../../e2e/frame.ts';
import { fromMore } from '../../e2e/editor-ui.ts';

/**
 * Takes pictures of the editor in its states, beside which the design of S47 can be laid: reading, a signature,
 * marks, pages, the save, and a file that asks for something. Needs "pnpm build" first. See docs/tools/edit-pdf.md.
 *
 *   node scripts/viewer/editor-states.ts --out=<folder> [--locale=en,ar] [--dark] [--view=phone,wide] [--only=sign,save]
 */
const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'screens' },
    locale: { type: 'string', default: 'en,ar' },
    view: { type: 'string', default: 'phone,wide,middle,tablet' },
    only: { type: 'string' },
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
const addresses = buildPages(tools, loadSiteConfig(process.env).locales.filter(isLocale));
mkdirSync(values.out, { recursive: true });
const VIEWS = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1100 },
  // Both ends of what folds (docs/tools/edit-pdf.md).
  narrow: { width: 768, height: 1024 },
  small: { width: 1024, height: 768 },
  middle: { width: 1280, height: 900 },
  wide: { width: 1440, height: 900 },
} as const;

type Fixture = Parameters<typeof fixtureFile>[0];
async function open(page: Page, locale: string, name: Fixture = 'marks'): Promise<Frame> {
  const address = addresses.find((one) => one.id === 'edit-pdf' && one.locale === locale)?.path;
  if (address === undefined) throw new Error(`The editor is not in this build in ${locale}`);
  await page.goto(`${origins.shell}${address}`);
  const element = await page.waitForSelector('iframe');
  const frame = await element.contentFrame();
  if (frame === null) throw new Error('The tool did not open');
  await frame
    .locator('input[type=file]')
    .first()
    .setInputFiles([fixtureFile(name, 'Lease agreement 2026.pdf')]);
  return frame;
}
const drawn = (frame: Frame) => frame.locator('.stage[data-drawn=true]').first().waitFor();

/** From one place of an element to others, in shares of it. */
async function pull(
  page: Page,
  frame: Frame,
  of: string,
  ...places: (readonly [number, number])[]
) {
  // A sheet slides in, and its places are only right when it stands.
  await page.waitForTimeout(400);
  const box = await frame.locator(of).first().boundingBox();
  const [first, ...others] = places.map(
    ([x, y]) =>
      [(box?.x ?? 0) + x * (box?.width ?? 0), (box?.y ?? 0) + y * (box?.height ?? 0)] as const,
  );
  if (first === undefined) return;
  await page.mouse.move(...first);
  await page.mouse.down();
  for (const place of others) await page.mouse.move(...place, { steps: 8 });
  await page.mouse.up();
}

// Without the flag, Chromium lays out the frame of the tool at half its width on a screen of this kind.
const browser = await chromium.launch({ args: ['--disable-site-isolation-trials'] });
try {
  for (const locale of values.locale.split(',').filter(isLocale))
    for (const view of values.view.split(',') as (keyof typeof VIEWS)[]) {
      const isPhone = view === 'phone';
      const context = await browser.newContext({
        ...{ viewport: VIEWS[view], deviceScaleFactor: isPhone ? 2 : 1 },
        ...{ hasTouch: isPhone, isMobile: isPhone },
        colorScheme: values.dark ? 'dark' : 'light',
      });
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      // What goes wrong in the tool is no reason to stop, and is said.
      page.on('pageerror', (error) => {
        console.log(`${view}, ${locale}: ${error.stack ?? error.message}`);
      });
      const shot = async (step: string) => {
        await page.waitForTimeout(350);
        await page.screenshot({
          path: path.join(values.out, `${step}-${view}-${locale}${values.dark ? '-dark' : ''}.png`),
        });
      };
      /** One state after the other. What goes wrong in one is said, and the others are still taken. */
      const states: Readonly<Record<string, () => Promise<void>>> = {
        async read() {
          const frame = await open(page, locale);
          await drawn(frame);
          await shot('read');
        },
        async sign() {
          const frame = await open(page, locale);
          await drawn(frame);
          await useTool(frame, 'sign');
          await frame.locator('.sign-pad').waitFor();
          await pull(
            page,
            frame,
            '.sign-pad',
            [0.15, 0.7],
            [0.3, 0.25],
            [0.33, 0.75],
            [0.5, 0.45],
            [0.55, 0.75],
            [0.85, 0.6],
          );
          await shot('sign-pad');
          await frame.locator('[data-action=add-drawing]').click();
          await frame.locator('.placed-frame').waitFor();
          await shot('sign');
        },
        async text() {
          const frame = await open(page, locale);
          await drawn(frame);
          await useTool(frame, 'text');
          await shot('text-tool');
          const box = await frame.locator('.stage-scroller').boundingBox();
          const spot = [
            (box?.x ?? 0) + (box?.width ?? 0) * 0.4,
            (box?.y ?? 0) + (box?.height ?? 0) * 0.45,
          ] as const;
          await (isPhone ? page.touchscreen.tap(...spot) : page.mouse.click(...spot));
          await page.keyboard.type(locale === 'ar' ? 'محمد علي' : 'Ann Example');
          await page.keyboard.press('Escape');
          await frame.locator('.placed-frame').waitFor();
          await shot('text');
        },
        async mark() {
          const frame = await open(page, locale);
          await drawn(frame);
          await frame.locator('.stage [data-word]').nth(3).waitFor();
          if (!isPhone) {
            const words = frame.locator('.stage [data-word]');
            const [from, to] = [
              await words.first().boundingBox(),
              await words.nth(3).boundingBox(),
            ];
            await page.mouse.move((from?.x ?? 0) + 2, (from?.y ?? 0) + 6);
            await page.mouse.down();
            await page.mouse.move((to?.x ?? 0) + (to?.width ?? 0) - 2, (to?.y ?? 0) + 6, {
              steps: 6,
            });
            await page.mouse.up();
            await shot('words');
            await page.keyboard.press('Escape');
          }
          await useTool(frame, 'highlight');
          await shot('mark');
          await useTool(frame, 'select');
          if (isPhone) await fromMore(frame, 'comments');
          else if (view === 'tablet') {
            await frame.locator('[data-action=bar-more]').click();
            await frame.locator('[data-item=comments]').click();
          } else await frame.locator('[data-reader=comments]').click();
          await frame.locator('.comments-panel [data-comment]').first().waitFor();
          await shot('comments');
        },
        async pages() {
          const frame = await open(page, locale);
          await drawn(frame);
          await useTool(frame, 'organise');
          await frame.locator('.organise .tile').nth(1).click();
          await shot('pages');
        },
        async save() {
          const frame = await open(page, locale);
          await drawn(frame);
          await frame.locator(':is([data-split=more], [data-action=save-sheet])').click();
          await shot('save');
          // Without a change there is nothing to save.
          await frame.locator('[data-option=permanent]').check();
          await frame.locator('[data-action=start]').click();
          await frame.locator('a[download]').waitFor();
          await shot('saved');
        },
        async form() {
          const frame = await open(page, locale, 'form-pages');
          await drawn(frame);
          await shot('form');
        },
        async more() {
          const frame = await open(page, locale);
          await drawn(frame);
          const more = frame.locator(
            isPhone ? '.part-bottom-bar [data-tool=more]' : '.part-tool-bar [data-tool=more]',
          );
          // With room for all tools there is none.
          if ((await more.count()) === 0) return;
          await more.click();
          await shot('more');
        },
        async search() {
          const frame = await open(page, locale);
          await drawn(frame);
          if (isPhone) await fromMore(frame, 'search');
          else await frame.locator('[data-reader=search]').click();
          await page.keyboard.type('the');
          await shot('search');
        },
        async help() {
          const frame = await open(page, locale);
          await drawn(frame);
          if (isPhone) await fromMore(frame, 'help');
          else if (view === 'tablet') {
            await frame.locator('[data-action=bar-more]').click();
            await frame.locator('[data-item=help]').click();
          } else await frame.locator('[data-help]').click();
          await shot('help');
        },
        async leave() {
          const frame = await open(page, locale);
          await drawn(frame);
          await useTool(frame, 'note');
          await frame.locator('.stage-scroller').press('Enter');
          await page.keyboard.type('Hello');
          await frame.locator('.file-name').click();
          await shot('file-menu');
          await frame.locator('[data-item=close]').click();
          await shot('leave');
        },
        async locked() {
          const frame = await open(page, locale, 'encrypted-aes-256');
          await frame.locator('[data-state=locked]').waitFor();
          await shot('locked');
        },
      };
      for (const [name, take] of Object.entries(states)) {
        if (values.only !== undefined && !values.only.split(',').includes(name)) continue;
        try {
          await take();
        } catch (error) {
          const [line] = String(error).split('\n');
          console.log(`${name}, ${view}, ${locale}: ${line ?? ''}`);
          await shot(`${name}-failed`);
        }
      }
      await context.close();
    }
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}
