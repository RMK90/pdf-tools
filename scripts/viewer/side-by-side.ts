import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  chromium,
  expect,
  type Browser,
  type Frame,
  type Locator,
  type Page,
} from '@playwright/test';
import type { Locale } from '@pdf-tools/i18n';
import { dragTouch } from '../../e2e/fingers.ts';
import { chooseFiles, openTool, press, useTool } from '../../e2e/frame.ts';
import { pull, tool } from '../../e2e/pages-ui.ts';
import { config, pages as sitePages } from '../../e2e/site.ts';
import { photoJpeg } from '../../fixtures/pictures.ts';
import { filePdf, scans } from '../../fixtures/scans.ts';
import { supplyLetterPdf } from '../../fixtures/supply-letter.ts';
import { everydayZip } from '../../fixtures/zips.ts';
import { writePage } from './side-by-side-page.ts';

/**
 * Takes pictures of the built site at the sizes of the design pictures in spike-files/design, each screen brought about
 * by what a visitor does, and puts them beside one another on a local page. Needs "pnpm build" first.
 *
 *   node scripts/viewer/side-by-side.ts [--look=s46|s47] [--only=D-sign,P-pad] [--locale=en,ar] [--out=<folder>]
 *   node scripts/viewer/side-by-side.ts --page     writes the page anew, after a change of its notes.json
 *   node scripts/viewer/side-by-side.ts --letters=<folder>   only writes the letters, for scripts/viewer/steps-in-viewer.ps1
 *
 * It stands here because only this folder and the browser tests know both the types of a browser and those of Node.
 * The pictures go to <out>/before for the look "s46" and to <out>/built for "s47". Both looks are described in
 * LOOKS alone: when the interface changes, that table is what to change.
 */
const { values } = parseArgs({
  options: {
    look: { type: 'string', default: 's47' },
    only: { type: 'string' },
    locale: { type: 'string', default: 'en,ar' },
    out: { type: 'string', default: 'spike-files/s47-ui' },
    page: { type: 'boolean', default: false },
    letters: { type: 'string' },
  },
});

/** What is pressed, by what it is for. An empty one is a step that the look does not have. */
const LOOKS = {
  s46: {
    folder: 'before',
    ready: '.stage[data-drawn=true]',
    sheetOfPage: '.stage-page[data-number="0"]',
    sign: '[data-tab=sign]',
    signDraw: '.editor-strip label:has(input[value=draw])',
    blue: '.editor-strip label:has(input[value=blue])',
    pad: '.sign-pad',
    placeDrawing: '[data-action=add-drawing]',
    placed: '.stage [data-placed]',
    corner: '.stage .placed-corner',
    comments: '[data-reader=comments]',
    words: '[data-word]',
    highlight: '[data-words=highlight]',
    wordBar: '.word-bar',
    mark: '',
    organise: '[data-tab=pages]',
    choosePages: '[data-panel=save]',
    pageCell: '.page-cell',
    pageChoice: '.page-cell input[type=checkbox]',
    saveMenu: '[data-action=finish]',
    password: '[data-option=password]',
    passwordField: '.new-password input:not([type=checkbox])',
    homeFile: '',
    homeAnswer: '',
  },
  s47: {
    folder: 'built',
    ready: '.stage[data-drawn=true]',
    sheetOfPage: '.stage-page[data-number="0"]',
    sign: '[data-tool=sign]',
    signDraw: '',
    blue: '[data-sheet] label:has(input[value=blue])',
    pad: '.sign-pad',
    placeDrawing: '[data-action=add-drawing]',
    placed: '.stage [data-placed]',
    corner: '.placed-handle[data-handle=bottom-right]',
    comments: '[data-reader=comments]',
    words: '[data-word]',
    highlight: '.word-bar-room [data-action=highlight]',
    wordBar: '.word-bar-room .part-floating-bar',
    mark: '[data-tool=highlight]',
    organise: '[data-action=organise]',
    choosePages: '',
    pageCell: '.organise .tile',
    pageChoice: '',
    saveMenu: ':is([data-split=more], [data-action=save-sheet])',
    password: '[data-option=password]',
    passwordField: 'input[data-option=new-password], [data-option=new-password] input',
    homeFile: ':is([data-open-card], #tool-frame) iframe',
    homeAnswer: ':is(.open-choices, .stage[data-drawn=true])',
  },
} as const;
const look = values.look === 's46' ? LOOKS.s46 : LOOKS.s47;
type Part = Exclude<keyof typeof LOOKS.s46, 'folder'>;

const asPdf = (name: string, bytes: Uint8Array) => ({
  ...{ name, mimeType: 'application/pdf' },
  buffer: Buffer.from(bytes),
});
const letter = (pages = 2, hasMarks = false) =>
  asPdf('letter.pdf', supplyLetterPdf({ pages, hasMarks }));

interface Visit {
  readonly page: Page;
  readonly frame: Frame;
  readonly isPhone: boolean;
}
const at = ({ frame }: Visit, part: Part): Locator => frame.locator(look[part] || ':not(*)');
const has = (part: Part) => look[part] !== '';
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};

/** The stroke of the design pictures, in shares of the pad. */
const STROKE = [
  [0.14, 0.63],
  [0.2, 0.52],
  [0.25, 0.38],
  [0.29, 0.3],
  [0.31, 0.36],
  [0.29, 0.52],
  [0.285, 0.66],
  [0.3, 0.7],
  [0.34, 0.63],
  [0.37, 0.52],
  [0.4, 0.49],
  [0.425, 0.53],
  [0.43, 0.63],
  [0.46, 0.67],
  [0.52, 0.65],
  [0.58, 0.59],
  [0.64, 0.56],
  [0.74, 0.58],
  [0.86, 0.59],
] as const;

async function drawSignature(visit: Visit) {
  await press(at(visit, 'sign'));
  if (has('signDraw')) await at(visit, 'signDraw').first().click();
  await at(visit, 'blue').first().click();
  const pad = at(visit, 'pad');
  await pad.scrollIntoViewIfNeeded();
  // A sheet slides in, and its places are only right when it stands.
  await visit.page.waitForTimeout(500);
  const box = await boxOf(pad);
  const { mouse } = visit.page;
  for (const [nth, [x, y]] of STROKE.entries()) {
    await mouse.move(box.x + x * box.width, box.y + y * box.height, { steps: nth === 0 ? 1 : 3 });
    if (nth === 0) await mouse.down();
  }
  await mouse.up();
}

/** On the line for it, chosen: where the design pictures have it, in shares of the page. */
const PLACE = { left: 0.1, bottom: 0.628, width: 0.297 };
async function sign(visit: Visit) {
  await drawSignature(visit);
  await press(at(visit, 'placeDrawing'));
  const placed = at(visit, 'placed').first();
  await expect(placed).toBeVisible();
  const sheet = await boxOf(at(visit, 'sheetOfPage'));
  const middle = (box: typeof sheet) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
  // Its corner first, where there is one: that changes where its middle is.
  const corner = at(visit, 'corner').last();
  if ((await corner.count()) > 0) {
    const [from, box] = [middle(await boxOf(corner)), await boxOf(placed)];
    const by = PLACE.width * sheet.width - box.width;
    await pull(visit.page, from, { x: from.x + by, y: from.y + (by * box.height) / box.width });
  }
  const box = await boxOf(placed);
  const from = middle(box);
  await pull(visit.page, from, {
    x: from.x + sheet.x + PLACE.left * sheet.width - box.x,
    y: from.y + sheet.y + PLACE.bottom * sheet.height - (box.y + box.height),
  });
  // Where the window is too low for the whole page, as it was in S46.
  await placed.evaluate((one) => {
    one.scrollIntoView({ block: 'nearest' });
  });
}

/** From the beginning of a word to the end of another, both by how they are written. */
async function selectWords(visit: Visit, from: string, to: string) {
  const words = at(visit, 'sheetOfPage').locator(look.words);
  await expect(words.filter({ hasText: to }).first()).toBeVisible();
  const all = (await words.allTextContents()).map((one) => one.trim());
  const [first, last] = [all.indexOf(from), all.indexOf(to)].map((nth) => words.nth(nth));
  if (!all.includes(from) || !all.includes(to) || !first || !last) throw new Error(`No "${from}"`);
  if (visit.isPhone) {
    // As the handles of a phone do.
    await first.evaluate((word) => getSelection()?.collapse(word.firstChild, 0));
    await last.evaluate((word) => {
      if (word.firstChild)
        getSelection()?.extend(word.firstChild, word.textContent.trimEnd().length);
    });
    return;
  }
  const [start, end] = [await boxOf(first), await boxOf(last)];
  const spot = (box: typeof start, share: number) => ({
    x: box.x + box.width * share,
    y: box.y + box.height / 2,
  });
  await pull(visit.page, spot(start, 0.02), spot(end, 0.92));
}
/** With the tool "Highlight" on a phone: a finger over the words marks them at once. */
async function markWithFinger(visit: Visit, from: string, to: string) {
  await press(at(visit, 'mark'));
  const words = at(visit, 'sheetOfPage').locator(look.words);
  await expect(words.filter({ hasText: to }).first()).toBeVisible();
  const all = (await words.allTextContents()).map((one) => one.trim());
  const [start, end] = [
    await boxOf(words.nth(all.indexOf(from))),
    await boxOf(words.nth(all.indexOf(to))),
  ];
  await dragTouch(
    visit.page,
    { x: start.x + 1, y: start.y + start.height / 2 },
    { x: end.x + end.width - 1, y: end.y + end.height / 2 },
  );
}
async function highlight(visit: Visit) {
  await selectWords(visit, 'that', 'category.');
  await at(visit, 'wordBar').waitFor();
  await press(at(visit, 'highlight'));
  await expect(at(visit, 'wordBar')).toHaveCount(0);
}

async function organise(visit: Visit, chosen: readonly number[]) {
  if (look === LOOKS.s47) await useTool(visit.frame, 'organise');
  else await press(at(visit, 'organise'));
  if (has('choosePages')) await press(at(visit, 'choosePages'));
  await expect(at(visit, 'pageCell').first()).toBeVisible();
  for (const [nth, number] of chosen.entries()) {
    if (has('pageChoice')) await press(at(visit, 'pageChoice').nth(number - 1));
    else
      await at(visit, 'pageCell')
        .nth(number - 1)
        .click(nth === 0 || visit.isPhone ? {} : { modifiers: ['ControlOrMeta'] });
  }
}

interface Screen {
  /** Names the picture: spike-files/design/editor/<id>.png, or what "mockup" says. */
  readonly id: string;
  readonly file?: () => ReturnType<typeof asPdf> | Promise<ReturnType<typeof asPdf>>;
  readonly steps?: (visit: Visit) => Promise<void>;
  /** The home page, whole, with this file or without one. */
  readonly home?: true;
  readonly size?: 'phone' | 'desktop';
  readonly locales?: readonly Locale[];
}

const photo = () => ({
  ...{ name: 'photo.jpg', mimeType: 'image/jpeg' },
  buffer: Buffer.from(photoJpeg({ size: [1200, 800] })),
});
const SCREENS: readonly Screen[] = [
  { id: 'D-sign', file: () => letter(), steps: sign },
  {
    id: 'D-mark',
    file: () => letter(2, true),
    async steps(visit) {
      await highlight(visit);
      await press(at(visit, 'comments'));
      await selectWords(visit, 'Orders', 'Please');
      await at(visit, 'wordBar').waitFor();
    },
  },
  { id: 'D-pages', file: () => letter(6), steps: (visit) => organise(visit, [2, 3]) },
  {
    id: 'D-save',
    file: () => letter(),
    async steps(visit) {
      await press(at(visit, 'saveMenu'));
      await at(visit, 'password').check();
      for (const field of await at(visit, 'passwordField').all()) await field.fill('made-for-it');
    },
  },
  { id: 'P-read', file: () => letter() },
  { id: 'P-sign', file: () => letter(), steps: sign },
  { id: 'P-pad', file: () => letter(), steps: drawSignature },
  {
    id: 'P-mark',
    file: () => letter(),
    async steps(visit) {
      if (has('mark')) {
        await markWithFinger(visit, 'that', 'category.');
        return;
      }
      await highlight(visit);
      await selectWords(visit, 'Orders', 'Please');
    },
  },
  {
    // Not in the design: a way for all that the strip has no room for.
    id: 'P-look',
    file: () => letter(),
    async steps({ frame }) {
      await useTool(frame, 'shape');
      await press(frame.locator('[data-pick=look]'));
    },
  },
  { id: 'P-pages', file: () => letter(3), steps: (visit) => organise(visit, [2]) },
  { id: 'home-desktop', home: true, locales: ['en'] },
  { id: 'home-phone', home: true, size: 'phone' },
  { id: 'home-arabic', home: true, locales: ['ar'] },
  { id: 'drop-pdf', home: true, file: () => letter() },
  {
    ...{ id: 'drop-scan', home: true },
    async file() {
      const scan = scans.filter(({ name }) => name === 'english');
      const made = await (await filePdf([...scan, ...scan])).arrayBuffer();
      return asPdf('scan.pdf', new Uint8Array(made));
    },
  },
  { id: 'drop-photo', home: true, file: photo },
  {
    ...{ id: 'drop-zip', home: true },
    file: () => ({
      ...{ name: 'project.zip', mimeType: 'application/zip' },
      buffer: Buffer.from(everydayZip()),
    }),
  },
];

const isPhoneScreen = ({ id, size }: Screen) => size === 'phone' || id.startsWith('P-');
async function take(browser: Browser, screen: Screen, locale: Locale) {
  const isPhone = isPhoneScreen(screen);
  const isHome = screen.home === true;
  const context = await browser.newContext({
    baseURL: config.origins.shell,
    viewport: isPhone
      ? { width: 390, height: 844 }
      : isHome
        ? { width: 1280, height: 900 }
        : { width: 1440, height: 900 },
    // The picture of the home page on a phone is as wide as the phone, those of the editor are twice that.
    deviceScaleFactor: isPhone && !isHome ? 2 : 1,
    ...(isPhone ? { hasTouch: true, isMobile: true } : {}),
  });
  const page = await context.newPage();
  await page.route(
    (url) =>
      ![config.origins.shell, config.origins.tool].includes(url.origin) && /^http/.test(url.href),
    (route) => route.abort(),
  );
  const out = path.join(values.out, look.folder, `${screen.id}-${locale}.png`);
  const file = await screen.file?.();
  try {
    if (isHome) {
      const home = sitePages.find((one) => one.id === 'home' && one.locale === locale)?.path ?? '/';
      await page.goto(encodeURI(home), { waitUntil: 'networkidle' });
      if (file) {
        await page.locator('[data-open-card][data-frame=ready]').waitFor();
        const frame = page.frameLocator(look.homeFile);
        await frame.locator('input[type=file]').first().setInputFiles(file);
        await frame.locator(look.homeAnswer || 'body').waitFor();
        // A PDF with text opens the editor in the window, which is no longer a page to be seen whole.
        if ((await frame.locator('.stage').count()) > 0) {
          await page.waitForTimeout(1200);
          await page.screenshot({ path: out });
          return undefined;
        }
      }
      const height = await page.evaluate<number>('document.documentElement.scrollHeight');
      const width = page.viewportSize()?.width ?? 0;
      await page.setViewportSize({ width, height });
    } else if (file) {
      const frame = await openTool(page, tool('edit-pdf', locale));
      await chooseFiles(frame, [file]);
      await expect(frame.locator(look.ready)).toBeVisible({ timeout: 30_000 });
      await screen.steps?.({ page, frame, isPhone });
    }
    // The small pages are drawn one after the other.
    await page.waitForTimeout(1200);
    await page.screenshot({ path: out });
    return undefined;
  } catch (error) {
    // What it came to, to see where the steps went wrong.
    await page.screenshot({ path: out.replace('.png', '-failed.png') });
    return `${screen.id} ${locale}: ${error instanceof Error ? (error.message.split('\n')[0] ?? '') : ''}`;
  } finally {
    await context.close();
  }
}

if (values.letters !== undefined) {
  mkdirSync(values.letters, { recursive: true });
  const write = (name: string, { buffer }: ReturnType<typeof letter>) => {
    writeFileSync(path.join(values.letters ?? '', name), buffer);
  };
  write('letter.pdf', letter());
  write('letter-marks.pdf', letter(2, true));
  write('letter-6.pdf', letter(6));
} else if (!values.page) {
  const only = values.only?.split(',');
  const wanted = values.locale.split(',');
  const shots = SCREENS.filter(
    ({ id, home, file }) =>
      (only?.includes(id) ?? true) &&
      !(id === 'P-look' && look === LOOKS.s46) &&
      !(home && file !== undefined && !has('homeFile')),
  ).flatMap((screen) =>
    (screen.locales ?? (['en', 'ar'] as const))
      .filter((locale) => wanted.includes(locale))
      .map((locale) => ({ screen, locale })),
  );
  mkdirSync(path.join(values.out, look.folder), { recursive: true });
  const servers = [
    ['web', config.origins.shell],
    ['tool-frame', config.origins.tool],
  ].map(([app = '', origin = '']) =>
    spawn(process.execPath, [
      'scripts/static-server/serve.ts',
      `apps/${app}/dist`,
      new URL(origin).port,
    ]),
  );
  // Or Chromium's emulation lays out the frame of the tool, which has another origin, at half its width at this density.
  const browser = await chromium.launch({ args: ['--disable-site-isolation-trials'] });
  const failed: string[] = [];
  try {
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let shot = shots.shift(); shot !== undefined; shot = shots.shift()) {
          const problem = await take(browser, shot.screen, shot.locale);
          console.log(problem ?? `${shot.screen.id} ${shot.locale}`);
          if (problem !== undefined) failed.push(problem);
        }
      }),
    );
  } finally {
    await browser.close();
    for (const server of servers) server.kill();
  }
  if (failed.length > 0) process.exitCode = 1;
}
writeFileSync(path.join(values.out, 'index.html'), writePage(values.out));
console.log(`The page: ${path.resolve(values.out, 'index.html')}`);
