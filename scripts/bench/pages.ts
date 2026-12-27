import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { loadSiteConfig } from '@pdf-tools/config';
import { createTranslator, isLocale } from '@pdf-tools/i18n';
import { buildPages, tools } from '@pdf-tools/tools';
import { chromium, firefox, webkit, type Browser, type Frame, type Page } from '@playwright/test';
import { generatePdf, writeFile } from '../../fixtures/pdf.ts';
import { adBuilds } from '../../playwright.config.ts';
import { budgets, enforce, mobileBudgets, type Measured } from './budgets.ts';
import { rendererPeak } from './memory.ts';
import { largestPaint } from './paint.ts';
import { RECORD_STALLS, saveStallTrace } from './trace.ts';

/**
 * Measures the tools for pages as people use them, inside the shell page: the grid of files of
 * 2,000 and 4,000 pages, making files from one of 100 MB, splitting 2,000 pages into 2,000 files,
 * carrying a page across 2,000 in reorder, and typing on a page and saving 100 texts on 200 pages. Fails when a budget of SPECS 5.3 is
 * exceeded, and then leaves a trace of a run that stalled. First it measures the Largest Contentful
 * Paint of the home page and a tool page on a slow phone. Needs "pnpm build" first. Takes about two
 * minutes, as every browser runs each case twice; the slower run is reported.
 *
 *   pnpm bench:pages --paint   only the Largest Contentful Paint, in half a minute; CI runs it
 *   pnpm bench:pages --text    only typing and saving text
 */
const { values: options } = parseArgs({
  options: {
    paint: { type: 'boolean', default: false },
    text: { type: 'boolean', default: false },
  },
});
const MB = 1_000_000;
const RUNS = 2;
const engines = { Chromium: chromium, Firefox: firefox, WebKit: webkit };
const t = createTranslator('en');

const { origins } = loadSiteConfig(process.env);
const pathOf = (id: string) =>
  buildPages(tools, ['en']).find((page) => page.id === id && !page.variant)?.path ?? '';
interface GridTimes {
  /** From choosing the file until every page in view shows its picture. */
  readonly firstScreen: number;
  /** The longest time in which the page did not react, while the file opened. */
  readonly stall: number;
}

interface ScrollTimes {
  /** The longest time between two frames while scrolling from top to bottom. */
  readonly longestFrame: number;
  /** Frames that took longer than 50 ms, out of all of them. */
  readonly slowShare: number;
  /** From the end of scrolling until the pages in view show their pictures. */
  readonly settle: number;
}

/** Text, because scripts have no types for pages. Resolves once every page in view is drawn. */
const ALL_IN_VIEW_DRAWN = `() => {
  const scroller = document.querySelector('.page-scroller');
  if (!scroller) return false;
  const box = scroller.getBoundingClientRect();
  const cells = [...document.querySelectorAll('.page-cell')].filter((cell) => {
    const { top, bottom } = cell.getBoundingClientRect();
    // On a phone the grid of a split is as long as its pages, and the window shows a part of it.
    return bottom > Math.max(box.top, 0) && top < Math.min(box.bottom, innerHeight);
  });
  return cells.length > 0 && cells.every((cell) => {
    const image = cell.querySelector('img');
    return image !== null && image.complete && image.naturalWidth > 0;
  });
}`;

const MEASURE_GRID = `new Promise((resolve) => {
  const isDrawn = ${ALL_IN_VIEW_DRAWN};
  const input = document.querySelector('input[type=file]');
  let chosen = 0, stall = 0, last = performance.now();
  const tick = setInterval(() => {
    const now = performance.now();
    if (chosen > 0) stall = Math.max(stall, now - last - 10);
    last = now;
  }, 10);
  input.addEventListener('change', () => { chosen = performance.now(); }, { capture: true });
  const poll = () => {
    if (chosen > 0 && isDrawn()) {
      clearInterval(tick);
      resolve({ firstScreen: performance.now() - chosen, stall });
    } else requestAnimationFrame(poll);
  };
  requestAnimationFrame(poll);
})`;

const MEASURE_SCROLL = `new Promise((resolve) => {
  const isDrawn = ${ALL_IN_VIEW_DRAWN};
  const scroller = document.querySelector('.page-scroller');
  const end = scroller.scrollHeight - scroller.clientHeight;
  const duration = 4000;
  const gaps = [];
  let start = 0, last = 0;
  const step = (now) => {
    if (start === 0) start = last = now;
    gaps.push(now - last);
    last = now;
    const share = Math.min((now - start) / duration, 1);
    scroller.scrollTop = end * share;
    if (share < 1) return requestAnimationFrame(step);
    const stopped = performance.now();
    const settle = () => {
      if (!isDrawn()) return requestAnimationFrame(settle);
      const counted = gaps.slice(1);
      resolve({
        longestFrame: Math.max(...counted),
        slowShare: counted.filter((gap) => gap > 50).length / counted.length,
        settle: performance.now() - stopped,
      });
    };
    requestAnimationFrame(settle);
  };
  requestAnimationFrame(step);
})`;

/** From pressing the start button until the result can be downloaded, and the longest stall. */
const MEASURE_WORK = `new Promise((resolve) => {
  const tool = document.querySelector('#tool');
  const start = document.querySelector('[data-action=start]');
  const began = performance.now();
  let stall = 0, last = began;
  const tick = setInterval(() => {
    const now = performance.now();
    stall = Math.max(stall, now - last - 10);
    last = now;
  }, 10);
  new MutationObserver((_, observer) => {
    if (tool.querySelector('a[download][data-kind=main]')) {
      observer.disconnect();
      clearInterval(tick);
      resolve({ time: performance.now() - began, stall });
    }
  }).observe(tool, { subtree: true, childList: true });
  start.click();
})`;

interface WorkTimes {
  readonly time: number;
  readonly stall: number;
}

/** From choosing a way to split until the frame says what changed, and the longest stall. */
const measureWay = (way: string, said: string) => `new Promise((resolve) => {
  const status = document.querySelector('[role=status]');
  const button = document.querySelector('[data-way=${way}] input');
  const began = performance.now();
  let stall = 0, last = began;
  const tick = setInterval(() => {
    const now = performance.now();
    stall = Math.max(stall, now - last - 10);
    last = now;
  }, 10);
  const poll = () => {
    if (status.textContent === ${JSON.stringify(said)}) {
      clearInterval(tick);
      resolve({ time: performance.now() - began, stall });
    } else requestAnimationFrame(poll);
  };
  button.click();
  requestAnimationFrame(poll);
})`;

interface DragTimes {
  /** The longest time between two frames while a page is carried across the grid. */
  readonly longestFrame: number;
  readonly slowShare: number;
}

/**
 * Carries the first page with the mouse down to the bottom edge of the grid, where it scrolls on
 * its own for a while, and back up, counting the time between frames.
 */
async function measureDrag(page: Page, frame: Frame): Promise<DragTimes> {
  await frame.locator('.page-scroller').scrollIntoViewIfNeeded();
  const first = await frame.locator('[data-position="0"]').boundingBox();
  const box = await frame.locator('.page-scroller').boundingBox();
  if (first === null || box === null) throw new Error('The grid is not in view');
  await frame.evaluate(`(() => {
    window.benchGaps = [];
    let last = performance.now();
    const step = (now) => {
      window.benchGaps.push(now - last);
      last = now;
      if (!window.benchStop) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  })()`);
  const x = first.x + first.width / 2;
  await page.mouse.move(x, first.y + first.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, box.y + box.height - 8, { steps: 40 });
  await page.waitForTimeout(1500);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 40 });
  await page.mouse.up();
  const gaps = await frame.evaluate<number[]>(
    '(() => { window.benchStop = true; return window.benchGaps.slice(1); })()',
  );
  return {
    longestFrame: Math.max(...gaps),
    slowShare: gaps.filter((gap) => gap > 50).length / gaps.length,
  };
}

async function openTool(browser: Browser, id: string, file: string) {
  const { page, frame, input } = await openEmpty(browser, id);
  const grid = frame.evaluate<GridTimes>(MEASURE_GRID);
  await input.setInputFiles(file);
  return { page, frame, grid: await grid };
}

async function openEmpty(browser: Browser, id: string) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.addInitScript(RECORD_STALLS);
  await page.goto(origins.shell + pathOf(id));
  const input = page.frameLocator('#tool-frame iframe').locator('input[type=file]');
  await input.waitFor({ state: 'attached' });
  const frame = page.frames().find((candidate) => candidate.url().startsWith(origins.tool));
  if (frame === undefined) throw new Error('The tool frame did not load');
  return { page, frame, input };
}

const button = (frame: Frame, name: string) => frame.getByRole('button', { name, exact: true });

interface Result {
  readonly long: { readonly grid: GridTimes; readonly scroll: ScrollTimes };
  readonly huge: { readonly grid: GridTimes; readonly scroll: ScrollTimes };
  readonly extract: WorkTimes;
  readonly rotate: WorkTimes;
  /** One file per page of 2,000 pages: making the plan, then making the 2,000 files. */
  readonly parts: WorkTimes;
  /** Working out the files of at most 10 MB of one of 100 MB. */
  readonly bySize: WorkTimes;
  readonly split: WorkTimes | undefined;
  /** Carrying a page across 2,000 in reorder. */
  readonly drag: DragTimes;
  readonly memory: number | undefined;
}

type Engine = (typeof engines)[keyof typeof engines];

interface TextTimes {
  /** The longest stall while typing and placing. */
  readonly typing: number;
  readonly save: WorkTimes;
}

const FOUR_PAGES_ON = `(async () => {
  for (let step = 0; step < 4; step++) {
    document.querySelector('[data-page=later]').click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
})()`;

/** Texts that are added to a file of 200 pages, two on every fourth page. */
const TEXTS = 100;
const BETWEEN_KEYS = { delay: 10 };

/**
 * Types on a page, in regular and in bold, counting the longest time in which the page did not react, then saves a file
 * with 100 texts. A key comes every 10 ms, several times faster than any hand. Without a pause between
 * them Chromium holds back timers for the sake of the keys, and this would measure the keys themselves.
 */
async function measureTexts(browserName: string, type: Engine): Promise<TextTimes> {
  const browser = await type.launch();
  try {
    const { page, frame, input } = await openEmpty(browser, 'add-text');
    await input.setInputFiles(files.pages);
    const times = await typeAndSave(page, frame);
    for (const [step, stall] of [
      ['typing', times.typing],
      ['save texts', times.save.stall],
    ] as const) {
      const name = `pages, ${browserName}, ${step}`;
      await saveStallTrace(frame, { name, stall, budget: budgets.mainThreadStall });
    }
    return times;
  } finally {
    await browser.close();
  }
}

async function typeAndSave(page: Page, frame: Frame): Promise<TextTimes> {
  await frame.locator('.stage[data-drawn=true]').waitFor();
  const add = frame.locator('[data-action=add-item]');
  await frame.evaluate(`(() => {
    window.benchStall = 0;
    let last = performance.now();
    window.benchTick = setInterval(() => {
      const now = performance.now();
      window.benchStall = Math.max(window.benchStall, now - last - 10);
      last = now;
    }, 10);
  })()`);
  for (let count = 1; count <= TEXTS; count++) {
    await add.click();
    const text = `Text ${String(count)} الاسم محمد`;
    // The first one by key, to measure typing. The others as if pasted.
    if (count === 1) await page.keyboard.type(text.repeat(10), BETWEEN_KEYS);
    else await page.keyboard.insertText(text);
    // A new box takes the weight of the last one, so every other box is bold.
    await page.keyboard.press('ControlOrMeta+b');
    if (count === 1) await page.keyboard.type(text.repeat(10), BETWEEN_KEYS);
    await page.keyboard.press('Escape');
    // Four pages on, by one call: a hundred real clicks would take longer than all else.
    if (count % 2 === 0 && count < TEXTS) await frame.evaluate(FOUR_PAGES_ON);
  }
  const typing = await frame.evaluate<number>(
    '(() => { clearInterval(window.benchTick); return window.benchStall; })()',
  );
  const save = await frame.evaluate<WorkTimes>(MEASURE_WORK);
  return { typing, save };
}

/** Splitting into 2,000 files is long in WebKit, so it is measured in the first run only. */
async function measure(browserName: string, type: Engine, splitsAll: boolean): Promise<Result> {
  /** Leaves a trace if this step of the run is what goes over the budget. */
  const traced = async <Times extends { readonly stall: number }>(
    frame: Frame,
    step: string,
    times: Times,
  ): Promise<Times> => {
    const name = `pages, ${browserName}, ${step}`;
    await saveStallTrace(frame, { name, stall: times.stall, budget: budgets.mainThreadStall });
    return times;
  };
  // A new browser every time: its memory would otherwise include earlier runs.
  const browser = await type.launch();
  try {
    const grids = async (step: string, file: string) => {
      const { page, frame, grid } = await openTool(browser, 'extract-pages', file);
      await traced(frame, step, grid);
      const scroll = await frame.evaluate<ScrollTimes>(MEASURE_SCROLL);
      await page.close();
      return { grid, scroll };
    };
    const long = await grids('grid of 2000', files.long);
    const huge = await grids('grid of 4000', files.huge);

    const extracting = await openTool(browser, 'extract-pages', files.large);
    await extracting.frame
      .getByRole('textbox', { name: t('pages.ranges'), exact: true })
      .fill('1-100');
    const extract = await traced(
      extracting.frame,
      'extract',
      await extracting.frame.evaluate<WorkTimes>(MEASURE_WORK),
    );

    const rotating = await openTool(browser, 'rotate', files.large);
    await button(rotating.frame, t('pages.rotateRight')).click();
    const rotate = await traced(
      rotating.frame,
      'rotate',
      await rotating.frame.evaluate<WorkTimes>(MEASURE_WORK),
    );

    const splitting = await openTool(browser, 'split', files.long);
    const parts = await traced(
      splitting.frame,
      'plan 2000 parts',
      await splitting.frame.evaluate<WorkTimes>(
        measureWay('pages', t('parts.made', { count: 2000 })),
      ),
    );
    const sizing = await openTool(browser, 'split', files.large);
    // Eleven files of at most 10 MB, the size that the tool starts with.
    const bySize = await traced(
      sizing.frame,
      'parts by size',
      await sizing.frame.evaluate<WorkTimes>(measureWay('size', t('parts.made', { count: 11 }))),
    );
    await sizing.page.close();
    const split = splitsAll
      ? await traced(
          splitting.frame,
          'split into 2000',
          await splitting.frame.evaluate<WorkTimes>(MEASURE_WORK),
        )
      : undefined;
    await splitting.page.close();

    const reordering = await openTool(browser, 'reorder', files.long);
    const drag = await measureDrag(reordering.page, reordering.frame);
    await reordering.page.close();

    const peak = type === chromium ? await rendererPeak(browser) : undefined;
    const memory = peak === undefined ? undefined : peak / MB;
    return { long, huge, extract, rotate, parts, bySize, split, drag, memory };
  } finally {
    await browser.close();
  }
}

/** The build with ads is one of "pnpm test:e2e", and is measured too when it is there. */
const withAds = adBuilds.find(({ slots }) => slots === undefined);
const paintBuilds = [
  undefined,
  ...(withAds && existsSync(`apps/web/${withAds.folder}/_headers`)
    ? [{ folder: withAds.folder, shell: withAds.origin, tool: withAds.tool }]
    : []),
];

const siteLocales = loadSiteConfig(process.env).locales.filter(isLocale);
/**
 * Mostly waiting for a slow line, so pages are measured side by side, before anything else. More at a
 * time would measure how the two processors of CI are shared: with 12, all of them took 40% longer.
 */
const SIDE_BY_SIDE = 8;
const visits = (options.text ? [] : paintBuilds)
  .flatMap((build) =>
    siteLocales.flatMap((locale) => ['home', 'merge'].map((id) => ({ build, locale, id }))),
  )
  .map((visit, index) => ({ ...visit, port: 4440 + (index % SIDE_BY_SIDE) * 2 }));
const paints: (Awaited<ReturnType<typeof largestPaint>> & { page: string })[] = [];
for (let from = 0; from < visits.length; from += SIDE_BY_SIDE) {
  paints.push(
    ...(await Promise.all(
      visits.slice(from, from + SIDE_BY_SIDE).map(async ({ build, locale, id, port }) => {
        const page = buildPages(tools, siteLocales).find(
          (one) => one.id === id && one.locale === locale,
        );
        const paint = await largestPaint(page?.path ?? '', port, build);
        return { page: `${id}, ${locale}${build ? ', with ads' : ''}`, ...paint };
      }),
    )),
  );
}
if (paints.length > 0)
  console.log(
    [
      '| Slow 4G, 4x slower, first visit | Largest Contentful Paint (ms) | Element |',
      '| --- | --- | --- |',
      ...paints.map(({ page, time, element }) => `| ${page} | ${time.toFixed(0)} | ${element} |`),
      '',
    ].join('\n'),
  );

const rows: string[] = [];
const textRows: string[] = [];
const measured: Measured[] = paints.map(({ page, time }) => ({
  what: `${page}, Largest Contentful Paint (ms)`,
  value: Math.round(time),
  budget: mobileBudgets.largestPaint,
}));
if (options.paint) {
  enforce(measured);
  // The servers and the files are for the rest, which this run leaves out.
  process.exit();
}

const servers = [
  ['apps/web/dist', origins.shell],
  ['apps/tool-frame/dist', origins.tool],
].map(([dist = '', origin = '']) =>
  spawn(process.execPath, ['scripts/static-server/serve.ts', dist, new URL(origin).port], {
    stdio: 'inherit',
  }),
);
const folder = mkdtempSync(path.join(tmpdir(), 'pdf-bench-pages-'));
const files = {
  long: path.join(folder, 'long.pdf'),
  huge: path.join(folder, 'huge.pdf'),
  large: path.join(folder, 'large.pdf'),
  pages: path.join(folder, 'pages.pdf'),
};
try {
  writeFile(files.pages, generatePdf({ kind: 'mixed', pages: 200, bytes: 5 * MB, label: 'pages' }));
  for (const [browserName, type] of Object.entries(engines)) {
    const runs: TextTimes[] = [];
    for (let run = 0; run < RUNS; run++) runs.push(await measureTexts(browserName, type));
    const worst = (value: (times: TextTimes) => number) => Math.round(Math.max(...runs.map(value)));
    const [typing, stall] = [worst((times) => times.typing), worst(({ save }) => save.stall)];
    const budget = budgets.mainThreadStall;
    measured.push(
      { what: `${browserName}, longest stall while typing (ms)`, value: typing, budget },
      { what: `${browserName}, longest stall while saving texts (ms)`, value: stall, budget },
    );
    const time = worst(({ save }) => save.time);
    textRows.push(`| ${[browserName, typing, time, stall].map(String).join(' | ')} |`);
  }
  console.log(
    [
      '| 100 texts on 200 pages | Typing: longest stall (ms) | Saving (ms) | Saving: longest stall (ms) |',
      '| --- | --- | --- | --- |',
      ...textRows,
      '',
    ].join('\n'),
  );
  writeFile(files.long, generatePdf({ kind: 'mixed', pages: 2000, bytes: 20 * MB, label: 'long' }));
  writeFile(files.huge, generatePdf({ kind: 'mixed', pages: 4000, bytes: 20 * MB, label: 'huge' }));
  writeFile(
    files.large,
    generatePdf({ kind: 'mixed', pages: 200, bytes: 100 * MB, label: 'large' }),
  );
  // One at a time, so that runs do not slow each other down.
  for (const [browserName, type] of options.text ? [] : Object.entries(engines)) {
    const runs: Result[] = [];
    for (let run = 0; run < RUNS; run++) runs.push(await measure(browserName, type, run === 0));
    const worst = (value: (result: Result) => number | undefined) => {
      const values = runs.map(value).filter((found) => found !== undefined);
      return values.length === 0 ? undefined : Math.max(...values);
    };
    const shown = (value: number | undefined, digits = 0) =>
      value === undefined ? 'n/a' : value.toFixed(digits);
    const stall = worst((result) =>
      Math.max(
        result.long.grid.stall,
        result.huge.grid.stall,
        result.extract.stall,
        result.rotate.stall,
        result.parts.stall,
        result.bySize.stall,
        result.split?.stall ?? 0,
      ),
    );
    const slowShare = worst((result) =>
      Math.max(result.long.scroll.slowShare, result.huge.scroll.slowShare),
    );
    const splitTime = worst(({ split }) => split?.time);
    const dragShare = worst(({ drag }) => drag.slowShare);
    const firstScreen = worst(({ long }) => long.grid.firstScreen);
    measured.push(
      {
        what: `${browserName}, first thumbnails of 2,000 pages (ms)`,
        value: firstScreen,
        budget: budgets.firstThumbnails2000,
      },
      { what: `${browserName}, longest stall (ms)`, value: stall, budget: budgets.mainThreadStall },
      {
        what: `${browserName}, share of slow frames`,
        value: slowShare,
        budget: budgets.slowFrameShare,
      },
      {
        what: `${browserName}, share of slow frames while dragging a page`,
        value: dragShare,
        budget: budgets.slowFrameShare,
      },
      {
        what: `${browserName}, 2,000 pages into 2,000 files (ms)`,
        value: splitTime,
        budget: budgets.splitInto2000,
      },
    );
    rows.push(
      `| ${[
        browserName,
        shown(firstScreen),
        shown(worst(({ huge }) => huge.grid.firstScreen)),
        shown(stall),
        shown(
          worst((result) =>
            Math.max(result.long.scroll.longestFrame, result.huge.scroll.longestFrame),
          ),
        ),
        shown(slowShare === undefined ? undefined : slowShare * 100, 1),
        shown(worst((result) => Math.max(result.long.scroll.settle, result.huge.scroll.settle))),
        shown(worst(({ extract }) => extract.time)),
        shown(worst(({ rotate }) => rotate.time)),
        shown(worst(({ parts }) => parts.time)),
        shown(splitTime),
        shown(worst(({ bySize }) => bySize.time)),
        shown(worst(({ drag }) => drag.longestFrame)),
        shown(dragShare === undefined ? undefined : dragShare * 100, 1),
        shown(worst(({ memory }) => memory)),
      ].join(' | ')} |`,
    );
  }
} finally {
  for (const server of servers) server.kill();
  rmSync(folder, { recursive: true, force: true });
}
if (rows.length > 0)
  console.log(
    [
      '| Browser | 2,000 pages: first screen of pictures (ms) | 4,000 pages: first screen (ms) | Longest stall (ms) | Scrolling: longest frame (ms) | Frames over 50 ms (%) | Pictures in view after scrolling (ms) | 100 MB: extract half (ms) | 100 MB: rotate all (ms) | 2,000 parts: plan (ms) | 2,000 parts: split (ms) | 100 MB: find files of 10 MB (ms) | Dragging: longest frame (ms) | Dragging: frames over 50 ms (%) | Process memory (MB) |',
      '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
      ...rows,
    ].join('\n'),
  );
enforce(measured);
