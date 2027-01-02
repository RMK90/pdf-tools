import AxeBuilder from '@axe-core/playwright';
import { createTranslator, type Locale } from '@pdf-tools/i18n';
import { chromium, expect, type Browser, type Frame, type Page } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { realFiles } from '../../../e2e/real-files.ts';
import { MEASURE } from '../../../e2e/measure-step.ts';
import { chooseWay } from '../../../e2e/pages-ui.ts';
import { scan, scanFile } from '../../../e2e/scan-ui.ts';
import { filesFor } from '../../../e2e/tool-files.ts';
import { config, pages } from '../../../e2e/site.ts';
import { excelPdf } from '../../../fixtures/excel.ts';
import { fixture } from '../../../fixtures/index.ts';
import { photoJpeg } from '../../../fixtures/pictures.ts';
import { tablePdf, tables } from '../../../fixtures/scans.ts';

/**
 * Goes the main way of every tool, from its empty page to what it made, and takes a picture of each step: the empty tool,
 * with its file, with each thing unfolded, with each choice that changes what there is, at work, and the result. With
 * --measure it takes no pictures, and measures at each step what "e2e/measure-step.js" says. Needs "pnpm build" first.
 *
 *   node scripts/design/tool-steps/steps.ts --out=<folder> [--locale=ar] [--tool=crop,split] [--width=390] [--dark] [--measure] [--contrast]
 *
 * In the folder: <tool>/<width>-<step>.png, and what was measured, for "tool-steps/table.ts". "tool-steps/sheets.ts" puts the
 * steps of a tool beside one another.
 */
const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'tool-steps' },
    locale: { type: 'string', default: 'en' },
    tool: { type: 'string' },
    width: { type: 'string' },
    measure: { type: 'boolean', default: false },
    contrast: { type: 'boolean', default: false },
    dark: { type: 'boolean', default: false },
  },
});
const WAIT = 60_000;
const AT_ONCE = 6;
/** Choices looked at in one tool. */
const MOST_CHOICES = 16;
const MAIN_RESULT = '#tool a[download][data-kind=main], [data-save-all], .job[data-answer]';
const hold = readFileSync(new URL('hold.js', import.meta.url), 'utf8');

const sizes = [
  { name: '390', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  { name: '1280', viewport: { width: 1280, height: 900 }, hasTouch: false, isMobile: false },
].filter(({ name }) => values.width === undefined || values.width === name);

type Chosen = ReturnType<typeof filesFor>;
interface Way {
  /** The name of its folder. */
  readonly name: string;
  readonly path: string;
  readonly files: Chosen;
  /** Between the file and the button. Undefined where the way ends with the file. */
  readonly prepare?: ((frame: Frame) => Promise<void>) | undefined;
  readonly startsItself?: boolean;
  readonly endsWithFile?: boolean;
}
const pdf = (name: string, bytes: Uint8Array) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(bytes),
});
const ranges = (frame: Frame) => frame.locator('.page-ranges input').first().fill('2-3');
const SECRET = 'secret';
const isArabic = values.locale === 'ar';
const scanned = async () => [
  await scanFile([scan(isArabic ? 'arabic' : 'english'), scan('english')]),
];
const scannedTable = async () => {
  const [table] = tables;
  if (table === undefined) throw new Error('There is no table');
  return [pdf('table.pdf', new Uint8Array(await tablePdf(table).arrayBuffer()))];
};

const t = createTranslator(values.locale as Locale);
const press = (frame: Frame, name: 'pages.later' | 'header.start.date' | 'redact.add') =>
  frame.getByRole('button', { name: t(name), exact: true }).click();

/** Where the files or the steps are others than in the tests of real files. */
const own: Readonly<Record<string, Partial<Way>>> = {
  split: { prepare: (frame) => chooseWay(frame, 'every') },
  'extract-pages': { prepare: ranges },
  'delete-pages': { prepare: ranges },
  unlock: {
    files: [pdf('locked.pdf', fixture('encrypted-aes-256').make())],
    prepare: (frame) => frame.locator('input[type=password]').first().fill(SECRET),
  },
  'resize-image': { prepare: (frame) => frame.getByRole('spinbutton').first().fill('600') },
  'pdf-to-excel': { files: [pdf('report.pdf', excelPdf({ isArabic }))] },
  ocr: { files: await scanned(), startsItself: true },
  // Those of the tests of real files name their controls in English.
  reorder: { prepare: (frame) => press(frame, 'pages.later') },
  sign: {
    prepare: async (frame) => {
      await frame.locator('input[value=type]').press('Space');
      await frame.getByLabel(t('sign.name'), { exact: true }).fill('Ann Example');
      await frame.locator('[data-action=add-name]').click();
      await frame.locator('[data-placed]').waitFor();
    },
  },
  'add-text': {
    prepare: async (frame) => {
      await frame.locator('.choice-row label', { hasText: t('text.tick') }).click();
      await frame.locator('[data-action=add-item]').click();
    },
  },
  'header-footer': { prepare: (frame) => press(frame, 'header.start.date') },
  metadata: {
    prepare: (frame) =>
      frame.getByRole('textbox', { name: t('properties.title'), exact: true }).fill('A new title'),
  },
  crop: {
    prepare: async (frame) => {
      await frame.locator('[data-fold=margins] > summary').click();
      const top = frame.locator('[data-fold=margins] input').first();
      await top.fill('20');
      await top.press('Enter');
    },
  },
  redact: { prepare: (frame) => press(frame, 'redact.add') },
};
const pathOf = (id: string) => {
  const found = pages.find((page) => page.id === id && page.locale === values.locale);
  if (found === undefined) throw new Error(`There is no page "${id}" in ${values.locale}`);
  return found.path;
};
const tools = pages.filter(
  (page) => page.tool !== undefined && !page.variant && page.locale === values.locale,
);
const passport = pages.find(
  (page) => page.variant?.idPhoto !== undefined && page.locale === values.locale,
);
const ways: readonly Way[] = [
  // The editor is built anew in S47, by others.
  ...tools
    .filter(({ id }) => id !== 'edit-pdf')
    .map(({ id, path: at }) => ({
      name: id,
      path: at,
      files: filesFor(id),
      prepare: realFiles[id]?.prepare,
      ...own[id],
    })),
  {
    name: 'scan-to-word',
    path: pathOf('pdf-to-word/scan'),
    files: await scanned(),
  },
  { name: 'scan-to-excel', path: pathOf('pdf-to-excel/scan'), files: await scannedTable() },
  ...(passport === undefined
    ? []
    : [
        {
          name: 'id-photo',
          path: passport.path,
          files: [
            {
              name: 'photo.jpg',
              mimeType: 'image/jpeg',
              buffer: Buffer.from(photoJpeg({ size: [1200, 1600] })),
            },
          ],
        },
      ]),
  {
    name: 'state-locked',
    path: pathOf('rotate'),
    files: [pdf('locked.pdf', fixture('encrypted-aes-256').make())],
    endsWithFile: true,
  },
  {
    name: 'state-damaged',
    path: pathOf('rotate'),
    files: [pdf('damaged.pdf', Buffer.from('%PDF-1.7 and nothing else'))],
    endsWithFile: true,
  },
  {
    name: 'state-long-name',
    path: pathOf('merge'),
    files: ['first', 'second', 'third', 'fourth'].flatMap((name) =>
      filesFor('rotate').map((file) => ({
        ...file,
        name: `${name} report about everything that happened in the last quarter of the year.pdf`,
      })),
    ),
    endsWithFile: true,
  },
];

interface Step {
  readonly tool: string;
  readonly width: string;
  readonly step: string;
  readonly found: Record<string, unknown>;
  readonly contrast: readonly string[];
}
const faults: string[] = [];

async function go(page: Page, way: Way, width: string, steps: Step[]) {
  const folder = path.join(values.out, way.name);
  mkdirSync(folder, { recursive: true });
  await page.addInitScript(hold);
  await page.goto(config.origins.shell + encodeURI(way.path));
  const input = page.frameLocator('#tool-frame iframe').locator('input[type=file]').first();
  await input.waitFor({ state: 'attached' });
  const frame = page.frames().find((one) => one.url().startsWith(config.origins.tool));
  if (frame === undefined) throw new Error('The tool frame did not load');
  const taken = new Set<string>();
  const shoot = async (step: string) => {
    if (values.measure || taken.has(step)) return;
    taken.add(step);
    await page.screenshot({ path: path.join(folder, `${width}-${step}.png`) });
  };
  const look = async (step: string, withContrast = false) => {
    await shoot(step);
    if (!values.measure) return;
    const found = await frame.evaluate<Record<string, unknown>>(MEASURE);
    const contrast =
      withContrast && values.contrast
        ? (
            await new AxeBuilder({ page }).withRules(['color-contrast']).analyze()
          ).violations.flatMap(({ nodes }) => nodes.map(({ html }) => html.slice(0, 120)))
        : [];
    steps.push({ tool: way.name, width, step, found, contrast });
  };
  const atEnd = async (step: string) => {
    const isLonger = await frame.evaluate<boolean>(
      '(() => { const r = document.scrollingElement; const long = r.scrollHeight > innerHeight + 2; r.scrollTop = r.scrollHeight; return long; })()',
    );
    if (!isLonger) return;
    await page.waitForTimeout(300);
    await shoot(step);
    await frame.evaluate('document.scrollingElement.scrollTop = 0');
  };
  const settle = () => page.waitForTimeout(700);

  await settle();
  await look('1-empty', true);
  const start = frame.locator('[data-action=start]');
  const isDone = frame.locator(MAIN_RESULT).first();
  if (way.startsItself === true) await frame.evaluate('window.holdsAnswers = false');
  await input.setInputFiles([...way.files]);
  if (way.startsItself !== true) {
    await frame.locator('[data-file]').first().waitFor();
    await expect(frame.locator('[data-file=opening]')).toHaveCount(0, { timeout: WAIT });
    await frame
      .locator(
        '[data-view]:visible, .workspace-first:visible, .workspace-side > :first-child:visible, .password:visible, .problem:visible',
      )
      .first()
      .waitFor({ timeout: WAIT });
    await page.waitForTimeout(1500);
    await look('2-file', true);
    await atEnd('2-file-end');
  }
  if (way.endsWithFile === true) return;

  const help = frame.locator('[data-help]:visible').first();
  if (way.startsItself !== true && (await help.count()) > 0) {
    await help.click();
    await look('3-help');
    await page.keyboard.press('Escape');
  }
  if (way.startsItself !== true) {
    for (const fold of await frame.locator('details[data-fold]').all()) {
      const name = (await fold.getAttribute('data-fold')) ?? '';
      if (!(await fold.isVisible())) continue;
      await fold.locator('summary').first().click();
      await settle();
      await fold.locator('summary').first().scrollIntoViewIfNeeded();
      await look(`3-open-${name}`);
      await fold.locator('summary').first().click();
    }
    // Each choice that changes what there is.
    const seen = new Set<string>();
    const shape = async () =>
      String(
        await frame
          .locator('#tool :is(button, a, input, select, summary, textarea):visible')
          .count(),
      );
    seen.add(await shape());
    const radios = await frame.locator('input[type=radio]').all();
    const first = await frame.locator('input[type=radio]:checked').all();
    const before = await Promise.all(first.map((one) => one.getAttribute('value')));
    for (const radio of radios.slice(0, MOST_CHOICES)) {
      if ((await radio.count()) === 0 || (await radio.isChecked()) || (await radio.isDisabled()))
        continue;
      const value = (await radio.getAttribute('value')) ?? '';
      await radio.press('Space');
      await settle();
      const now = await shape();
      if (seen.has(now)) continue;
      seen.add(now);
      await look(`4-choice-${value.replace(/\W/g, '-')}`);
    }
    for (const value of before) {
      const radio = frame.locator(`input[type=radio][value="${value ?? ''}"]`).first();
      if ((await radio.count()) > 0 && !(await radio.isDisabled())) await radio.press('Space');
    }
    if (way.prepare !== undefined) {
      await way.prepare(frame);
      await settle();
      await look('5-ready');
    }
    await start.waitFor();
    if (await start.isDisabled()) throw new Error('The button waits for something');
    await frame.evaluate('window.holdsAnswers = true');
    await start.click();
    await settle();
    await look('6-working');
    await frame.evaluate('releaseAnswers()');
  }
  await isDone.waitFor({ timeout: WAIT });
  await page.waitForTimeout(1500);
  await look('7-result', true);
  await atEnd('7-result-end');
  const made = frame.locator('.made:visible').first();
  if ((await made.count()) > 0) {
    await made.click();
    await frame.locator('.viewer[open]').waitFor();
    await settle();
    await look('8-closer');
  }
}

async function run(browser: Browser) {
  const only = values.tool?.split(',');
  const jobs = ways
    .filter(({ name }) => only === undefined || only.includes(name))
    .flatMap((way) => sizes.map((size) => ({ way, size })));
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let job = jobs.shift(); job !== undefined; job = jobs.shift()) {
        const { way, size } = job;
        const { name: width, ...device } = size;
        const context = await browser.newContext({
          ...device,
          deviceScaleFactor: size.isMobile && !values.measure ? 2 : 1,
          colorScheme: values.dark ? 'dark' : 'light',
        });
        const page = await context.newPage();
        page.setDefaultTimeout(20_000);
        const name = `${way.name} ${width}`;
        const steps: Step[] = [];
        try {
          await go(page, way, width, steps);
          console.log(`${name}: done`);
        } catch (error) {
          faults.push(`${name}: ${String(error).split('\n').slice(0, 4).join(' ')}`);
          await page.screenshot({ path: path.join(values.out, way.name, `${width}-9-fault.png`) });
        }
        if (values.measure) {
          const file = `${width}-${values.locale}${values.dark ? '-dark' : ''}.json`;
          writeFileSync(path.join(values.out, way.name, file), JSON.stringify(steps, undefined, 1));
        }
        await context.close();
      }
    }),
  );
}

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
mkdirSync(values.out, { recursive: true });
// At two pixels to the dot, Chromium lays out a frame with a process of its own at half its width. So the pictures are
// taken without such a process, and everything is measured at one pixel to the dot, as the browser tests do.
const browser = await chromium.launch({
  args: values.measure ? [] : ['--disable-site-isolation-trials'],
});
try {
  await run(browser);
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}
for (const fault of faults) console.log(`FAULT ${fault}`);
