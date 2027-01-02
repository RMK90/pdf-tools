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
import {
  budgets,
  enforce,
  mobileBudgets,
  slowerFactor,
  slowShare,
  untilDecided,
  withoutRoomYet,
  withRoom,
  type Measured,
} from './budgets.ts';
import { rendererPeak } from './memory.ts';
import { largestPaint } from './paint.ts';
import { RECORD_STALLS, saveStallTrace } from './trace.ts';

/**
 * Measures the tools for pages as people use them, inside the shell page: the grid of files of
 * 2,000 and 4,000 pages, making files from one of 100 MB, splitting 2,000 pages into 2,000 files,
 * carrying a page across 2,000 in reorder, and typing on a page and saving 100 texts on 200 pages. Fails when a budget of SPECS 5.3 is
 * exceeded, and then leaves a trace of a run that stalled. First it measures the Largest Contentful
 * Paint of the home page and a tool page on a slow phone. Needs "pnpm build" first. Every step is measured
 * once; one that is over a budget is measured again in a new browser, and what comes back counts. The table
 * reports the slowest run.
 *
 *   pnpm bench:pages --paint   only the Largest Contentful Paint, in half a minute; CI runs it
 *   pnpm bench:pages --text    only typing and saving text
 *   pnpm bench:pages --organise   only all pages of the editor at once, which the public build does not have
 */
const { values: options } = parseArgs({
  options: {
    paint: { type: 'boolean', default: false },
    text: { type: 'boolean', default: false },
    organise: { type: 'boolean', default: false },
  },
});
const MB = 1_000_000;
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
  /** The times between two frames while scrolling from top to bottom. */
  readonly gaps: readonly number[];
  /** From the end of scrolling until the pages in view show their pictures. */
  readonly settle: number;
}

/** The box that scrolls and a page in it: in the tools for pages, and in "Organise pages" of the editor. */
const TOOLS = { box: '.page-scroller', page: '.page-cell' };
const EDITOR = { box: '[data-organise] .tiles', page: '[data-organise] .tile' };
type Names = typeof TOOLS;

/** Text, because scripts have no types for pages. Resolves once every page in view is drawn. */
const allInViewDrawn = (names: Names) => `() => {
  const scroller = document.querySelector('${names.box}');
  if (!scroller) return false;
  const box = scroller.getBoundingClientRect();
  const cells = [...document.querySelectorAll('${names.page}')].filter((cell) => {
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
  const isDrawn = ${allInViewDrawn(TOOLS)};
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

const measureScroll = (names: Names) => `new Promise((resolve) => {
  const isDrawn = ${allInViewDrawn(names)};
  const scroller = document.querySelector('${names.box}');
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
      resolve({ gaps: gaps.slice(1), settle: performance.now() - stopped });
    };
    requestAnimationFrame(settle);
  };
  requestAnimationFrame(step);
})`;

/** From pressing "Organise pages" until every page in view shows its picture, and the longest stall. */
const MEASURE_ORGANISE = `new Promise((resolve) => {
  const isDrawn = ${allInViewDrawn(EDITOR)};
  const began = performance.now();
  let stall = 0, last = began;
  const tick = setInterval(() => {
    const now = performance.now();
    stall = Math.max(stall, now - last - 10);
    last = now;
  }, 10);
  const poll = () => {
    if (isDrawn()) {
      clearInterval(tick);
      resolve({ firstScreen: performance.now() - began, stall });
    } else requestAnimationFrame(poll);
  };
  document.querySelector('[data-action=organise]').click();
  requestAnimationFrame(poll);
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

/**
 * Carries the first page with the mouse down to the bottom edge of the grid, where it scrolls on
 * its own for a while, and back up, counting the time between frames.
 */
async function measureDrag(
  page: Page,
  frame: Frame,
  names: Names = TOOLS,
): Promise<readonly number[]> {
  const scroller = frame.locator(names.box);
  await scroller.scrollIntoViewIfNeeded();
  const first = await scroller.locator('[data-position="0"]').boundingBox();
  const box = await scroller.boundingBox();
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
  return frame.evaluate<number[]>(
    '(() => { window.benchStop = true; return window.benchGaps.slice(1); })()',
  );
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

interface GridAndScroll {
  readonly grid: GridTimes;
  readonly scroll: ScrollTimes;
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
  const stage = frame.locator('.stage-scroller');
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
    await stage.press('Enter');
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

/** Leaves a trace if this step is what goes over the budget. */
async function traced<Times extends { readonly stall: number }>(
  frame: Frame,
  { browserName, step }: { readonly browserName: string; readonly step: string },
  times: Times,
): Promise<Times> {
  const name = `pages, ${browserName}, ${step}`;
  await saveStallTrace(frame, { name, stall: times.stall, budget: budgets.mainThreadStall });
  return times;
}

interface OrganiseTimes {
  readonly grid: GridTimes;
  readonly scroll: ScrollTimes;
  readonly drag: readonly number[];
}

/** All pages of a file of 2,000 in the editor: opening them, scrolling through, and carrying the first one. */
async function measureOrganise(browserName: string, type: Engine): Promise<OrganiseTimes> {
  const browser = await type.launch();
  try {
    const { page, frame, input } = await openEmpty(browser, 'edit-pdf');
    await input.setInputFiles(files.long);
    await frame.locator('.stage[data-drawn=true]').waitFor();
    const grid = await frame.evaluate<GridTimes>(MEASURE_ORGANISE);
    await traced(frame, { browserName, step: 'organise 2000' }, grid);
    const scroll = await frame.evaluate<ScrollTimes>(measureScroll(EDITOR));
    await frame.evaluate(`document.querySelector('${EDITOR.box}').scrollTop = 0`);
    await frame.locator('[data-organise] [data-position="0"] img').waitFor();
    return { grid, scroll, drag: await measureDrag(page, frame, EDITOR) };
  } finally {
    await browser.close();
  }
}

/** Everything that is measured in one browser. Adds to what the budgets are held against. */
async function measure(browserName: string, type: Engine) {
  // A new browser for each: its memory would otherwise include earlier runs.
  const shared = await type.launch();
  const peaks: number[] = [];
  /** Its process ends with a page, so its memory is read before. */
  const close = async (page: Page, browser: Browser) => {
    if (type === chromium && browser === shared) peaks.push((await rendererPeak(browser)) ?? 0);
    await page.close();
  };
  /** One step. When it is measured again, that is in a new browser, as a slow start would not come back in this one. */
  const decide = async <Run>(
    step: string,
    run: (browser: Browser, step: string) => Promise<Run>,
    judge: (run: Run) => readonly Omit<Measured, 'budget'>[],
  ): Promise<readonly Run[]> => {
    const { runs, measured: found } = await untilDecided(
      async (count) => {
        if (count === 0) return run(shared, step);
        const own = await type.launch();
        try {
          return await run(own, step);
        } finally {
          await own.close();
        }
      },
      (times) =>
        judge(times).map(({ what, ...rest }) => ({
          what: `${browserName}, ${step}, ${what}`,
          ...rest,
          budget: budgetsByName[what] ?? budgets.mainThreadStall,
        })),
    );
    measured.push(...found);
    return runs;
  };
  const stallOf = ({ stall }: { readonly stall: number }) => ({ what: STALL, value: stall });
  const framesOf = (gaps: readonly number[]) => ({
    what: SLOW_FRAMES,
    value: slowShare(gaps),
    whenSlower: slowShare(gaps, slowerFactor()),
  });
  const gridOf = (file: string) => async (browser: Browser, step: string) => {
    const { page, frame, grid } = await openTool(browser, 'extract-pages', file);
    await traced(frame, { browserName, step }, grid);
    const scroll = await frame.evaluate<ScrollTimes>(measureScroll(TOOLS));
    await close(page, browser);
    return { grid, scroll };
  };
  /** Opens a tool with a file, does something with it, and closes it again. */
  const workOf =
    (id: string, file: string, work: (frame: Frame) => Promise<WorkTimes>) =>
    async (browser: Browser, step: string) => {
      const { page, frame } = await openTool(browser, id, file);
      const times = await traced(frame, { browserName, step }, await work(frame));
      await close(page, browser);
      return times;
    };
  try {
    const long = await decide(
      'grid of 2000',
      gridOf(files.long),
      ({ grid, scroll }: GridAndScroll) => [
        { what: FIRST_SCREEN, value: grid.firstScreen },
        stallOf(grid),
        framesOf(scroll.gaps),
      ],
    );
    const huge = await decide(
      'grid of 4000',
      gridOf(files.huge),
      ({ grid, scroll }: GridAndScroll) => [stallOf(grid), framesOf(scroll.gaps)],
    );
    const extract = await decide(
      'extract',
      workOf('extract-pages', files.large, async (frame) => {
        await frame.getByRole('textbox', { name: t('pages.ranges'), exact: true }).fill('1-100');
        return frame.evaluate<WorkTimes>(MEASURE_WORK);
      }),
      (times) => [stallOf(times)],
    );
    const rotate = await decide(
      'rotate',
      workOf('rotate', files.large, async (frame) => {
        await button(frame, t('pages.rotateRight')).click();
        return frame.evaluate<WorkTimes>(MEASURE_WORK);
      }),
      (times) => [stallOf(times)],
    );
    const split = await decide(
      'split into 2000',
      async (browser, step) => {
        const { page, frame } = await openTool(browser, 'split', files.long);
        const plan = await frame.evaluate<WorkTimes>(
          measureWay('pages', t('parts.made', { count: 2000 })),
        );
        await traced(frame, { browserName, step: 'plan 2000 parts' }, plan);
        const work = await frame.evaluate<WorkTimes>(MEASURE_WORK);
        await traced(frame, { browserName, step }, work);
        await close(page, browser);
        return { plan, work };
      },
      ({ plan, work }) => [
        { what: `plan, ${STALL}`, value: plan.stall },
        stallOf(work),
        { what: SPLIT, value: work.time },
      ],
    );
    // Eleven files of at most 10 MB, the size that the tool starts with.
    const bySize = await decide(
      'parts by size',
      workOf('split', files.large, (frame) =>
        frame.evaluate<WorkTimes>(measureWay('size', t('parts.made', { count: 11 }))),
      ),
      (times) => [stallOf(times)],
    );
    const drag = await decide(
      'dragging a page',
      async (browser) => {
        const { page, frame } = await openTool(browser, 'reorder', files.long);
        const gaps = await measureDrag(page, frame);
        await close(page, browser);
        return gaps;
      },
      (gaps) => [framesOf(gaps)],
    );
    const peak = Math.max(0, ...peaks);
    const memory = peak === 0 ? undefined : peak / MB;
    return { long, huge, extract, rotate, split, bySize, drag, memory };
  } finally {
    await shared.close();
  }
}

const STALL = 'longest stall (ms)';
const SLOW_FRAMES = 'share of slow frames';
const FIRST_SCREEN = 'first thumbnails (ms)';
const SPLIT = '2,000 files (ms)';
const budgetsByName: Readonly<Record<string, number>> = {
  [SLOW_FRAMES]: budgets.slowFrameShare,
  [FIRST_SCREEN]: budgets.firstThumbnails2000,
  [SPLIT]: budgets.splitInto2000,
};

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
const visits = (options.text || options.organise ? [] : paintBuilds)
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
  const isLate = ({ what }: Measured) => withoutRoomYet.some((id) => what.startsWith(`${id}, `));
  enforce(measured.flatMap((one) => (isLate(one) ? [one] : withRoom([one]))));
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
  for (const [browserName, type] of options.organise ? [] : Object.entries(engines)) {
    const budget = budgets.mainThreadStall;
    const { runs, measured: found } = await untilDecided(
      () => measureTexts(browserName, type),
      ({ typing, save }) => [
        { what: `${browserName}, longest stall while typing (ms)`, value: typing, budget },
        {
          what: `${browserName}, longest stall while saving texts (ms)`,
          value: save.stall,
          budget,
        },
      ],
    );
    measured.push(...found);
    const worst = (value: (times: TextTimes) => number) => Math.round(Math.max(...runs.map(value)));
    const [typing, stall] = [worst((times) => times.typing), worst(({ save }) => save.stall)];
    const time = worst(({ save }) => save.time);
    textRows.push(`| ${[browserName, typing, time, stall].map(String).join(' | ')} |`);
  }
  if (textRows.length > 0)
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
  // The editor is not in the public build.
  const hasEditor = pathOf('edit-pdf') !== '' && !options.text;
  const organised: string[] = [];
  for (const [browserName, type] of hasEditor ? Object.entries(engines) : []) {
    const named = (what: string) => `${browserName}, organise 2000, ${what}`;
    const { runs, measured: found } = await untilDecided(
      () => measureOrganise(browserName, type),
      ({ grid, scroll, drag }) => [
        {
          what: named(FIRST_SCREEN),
          value: grid.firstScreen,
          budget: budgets.firstThumbnails2000,
        },
        { what: named(STALL), value: grid.stall, budget: budgets.mainThreadStall },
        ...[scroll.gaps, drag].map((gaps, at) => ({
          what: named(`${at === 0 ? 'scrolling' : 'dragging'}, ${SLOW_FRAMES}`),
          value: slowShare(gaps),
          whenSlower: slowShare(gaps, slowerFactor()),
          budget: budgets.slowFrameShare,
        })),
      ],
    );
    measured.push(...found);
    const worst = (value: (times: OrganiseTimes) => number) => Math.max(...runs.map(value));
    organised.push(
      `| ${[
        browserName,
        worst(({ grid }) => grid.firstScreen).toFixed(0),
        worst(({ grid }) => grid.stall).toFixed(0),
        (worst(({ scroll }) => slowShare(scroll.gaps)) * 100).toFixed(1),
        worst(({ scroll }) => scroll.settle).toFixed(0),
        (worst(({ drag }) => slowShare(drag)) * 100).toFixed(1),
      ].join(' | ')} |`,
    );
  }
  if (organised.length > 0)
    console.log(
      [
        '| Editor, all of 2,000 pages | First screen of pictures (ms) | Longest stall (ms) | Scrolling: frames over 50 ms (%) | Pictures in view after scrolling (ms) | Dragging: frames over 50 ms (%) |',
        '| --- | --- | --- | --- | --- | --- |',
        ...organised,
        '',
      ].join('\n'),
    );
  // One at a time, so that runs do not slow each other down.
  for (const [browserName, type] of options.text || options.organise
    ? []
    : Object.entries(engines)) {
    const { long, huge, extract, rotate, split, bySize, drag, memory } = await measure(
      browserName,
      type,
    );
    const grids = [...long, ...huge];
    const plans = split.map(({ plan }) => plan);
    const splits = split.map(({ work }) => work);
    const stalls = [grids.map(({ grid }) => grid), extract, rotate, plans, splits, bySize].flat();
    const timeOf = (runs: readonly WorkTimes[]) => Math.max(...runs.map(({ time }) => time));
    const firstOf = (runs: readonly GridAndScroll[]) =>
      Math.max(...runs.map(({ grid }) => grid.firstScreen));
    const gaps = grids.map(({ scroll }) => scroll.gaps);
    const slowest = (runs: readonly (readonly number[])[]) =>
      Math.max(...runs.map((own) => slowShare(own))) * 100;
    rows.push(
      `| ${[
        browserName,
        firstOf(long).toFixed(0),
        firstOf(huge).toFixed(0),
        Math.max(...stalls.map(({ stall }) => stall)).toFixed(0),
        Math.max(...gaps.flat()).toFixed(0),
        slowest(gaps).toFixed(1),
        Math.max(...grids.map(({ scroll }) => scroll.settle)).toFixed(0),
        timeOf(extract).toFixed(0),
        timeOf(rotate).toFixed(0),
        timeOf(plans).toFixed(0),
        timeOf(splits).toFixed(0),
        timeOf(bySize).toFixed(0),
        Math.max(...drag.flat()).toFixed(0),
        slowest(drag).toFixed(1),
        memory?.toFixed(0) ?? 'n/a',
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
