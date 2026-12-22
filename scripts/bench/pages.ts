import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadSiteConfig } from '@pdf-tools/config';
import { createTranslator } from '@pdf-tools/i18n';
import { buildPages, tools } from '@pdf-tools/tools';
import { chromium, firefox, webkit, type Browser, type Frame } from '@playwright/test';
import { generatePdf, writeFile } from '../../fixtures/pdf.ts';
import { rendererPeak } from './memory.ts';

/**
 * Measures the tools for pages as people use them, inside the shell page: the grid of a file of
 * 2,000 pages, and making files from one of 100 MB. Needs "pnpm build" first. Takes about two
 * minutes, as every browser runs each case twice; the slower run is reported.
 */
const MB = 1_000_000;
const RUNS = 2;
const engines = { Chromium: chromium, Firefox: firefox, WebKit: webkit };
const t = createTranslator('en');

const { origins } = loadSiteConfig(process.env);
const pathOf = (id: string) =>
  buildPages(tools, ['en']).find((page) => page.id === id && !page.variant)?.path ?? '';
const folder = mkdtempSync(path.join(tmpdir(), 'pdf-bench-pages-'));
const files = {
  long: path.join(folder, 'long.pdf'),
  large: path.join(folder, 'large.pdf'),
};

const servers = [
  ['apps/web/dist', origins.shell],
  ['apps/tool-frame/dist', origins.tool],
].map(([dist = '', origin = '']) =>
  spawn(process.execPath, ['scripts/static-server/serve.ts', dist, new URL(origin).port], {
    stdio: 'inherit',
  }),
);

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
  const cells = [...document.querySelectorAll('[role=gridcell]')].filter((cell) => {
    const { top, bottom } = cell.getBoundingClientRect();
    return bottom > box.top && top < box.bottom;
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

/** From pressing the start button until the result can be downloaded. */
const MEASURE_WORK = `new Promise((resolve) => {
  const tool = document.querySelector('#tool');
  const start = document.querySelector('[data-action=start]');
  const began = performance.now();
  new MutationObserver((_, observer) => {
    if (tool.querySelector('a[download][data-kind=main]')) {
      observer.disconnect();
      resolve(performance.now() - began);
    }
  }).observe(tool, { subtree: true, childList: true });
  start.click();
})`;

async function openTool(browser: Browser, id: string, file: string) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(origins.shell + pathOf(id));
  const input = page.frameLocator('#tool-frame iframe').locator('input[type=file]');
  await input.waitFor({ state: 'attached' });
  const frame = page.frames().find((candidate) => candidate.url().startsWith(origins.tool));
  if (frame === undefined) throw new Error('The tool frame did not load');
  const grid = frame.evaluate<GridTimes>(MEASURE_GRID);
  await input.setInputFiles(file);
  return { frame, grid: await grid };
}

const button = (frame: Frame, key: Parameters<typeof t>[0]) =>
  frame.getByRole('button', { name: t(key), exact: true });

interface Result {
  readonly grid: GridTimes;
  readonly scroll: ScrollTimes;
  readonly extract: number;
  readonly rotate: number;
  readonly memory: number | undefined;
}

async function measure(type: (typeof engines)[keyof typeof engines]): Promise<Result> {
  // A new browser every time: its memory would otherwise include earlier runs.
  const browser = await type.launch();
  try {
    const { frame, grid } = await openTool(browser, 'extract-pages', files.long);
    const scroll = await frame.evaluate<ScrollTimes>(MEASURE_SCROLL);

    const extracting = await openTool(browser, 'extract-pages', files.large);
    await button(extracting.frame, 'pages.odd').click();
    const extract = await extracting.frame.evaluate<number>(MEASURE_WORK);

    const rotating = await openTool(browser, 'rotate', files.large);
    await button(rotating.frame, 'pages.rotateRight').click();
    const rotate = await rotating.frame.evaluate<number>(MEASURE_WORK);

    const peak = type === chromium ? await rendererPeak(browser) : undefined;
    return { grid, scroll, extract, rotate, memory: peak === undefined ? undefined : peak / MB };
  } finally {
    await browser.close();
  }
}

const rows: string[] = [];
try {
  writeFile(files.long, generatePdf({ kind: 'mixed', pages: 2000, bytes: 20 * MB, label: 'long' }));
  writeFile(
    files.large,
    generatePdf({ kind: 'mixed', pages: 200, bytes: 100 * MB, label: 'large' }),
  );
  // One at a time, so that runs do not slow each other down.
  for (const [browserName, type] of Object.entries(engines)) {
    const runs: Result[] = [];
    for (let run = 0; run < RUNS; run++) runs.push(await measure(type));
    const worst = (value: (result: Result) => number | undefined, digits = 0) => {
      const values = runs.map(value).filter((found) => found !== undefined);
      return values.length === 0 ? 'n/a' : Math.max(...values).toFixed(digits);
    };
    rows.push(
      `| ${[
        browserName,
        worst(({ grid }) => grid.firstScreen),
        worst(({ grid }) => grid.stall),
        worst(({ scroll }) => scroll.longestFrame),
        worst(({ scroll }) => scroll.slowShare * 100, 1),
        worst(({ scroll }) => scroll.settle),
        worst(({ extract }) => extract),
        worst(({ rotate }) => rotate),
        worst(({ memory }) => memory),
      ].join(' | ')} |`,
    );
  }
} finally {
  for (const server of servers) server.kill();
  rmSync(folder, { recursive: true, force: true });
}
console.log(
  [
    '| Browser | 2,000 pages: first screen of pictures (ms) | Longest stall while opening (ms) | Scrolling: longest frame (ms) | Frames over 50 ms (%) | Pictures in view after scrolling (ms) | 100 MB: extract half (ms) | 100 MB: rotate all (ms) | Process memory (MB) |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n'),
);
