import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { buildPages, tools } from '@pdf-tools/tools';
import { chromium, devices, type BrowserContext, type Frame } from '@playwright/test';
import { photoPagesPdf } from '../../fixtures/compress.ts';
import { generatePdf, writeFile } from '../../fixtures/pdf.ts';
import { enforce, mobileBudgets } from './budgets.ts';
import { openLane, type Lane } from './slow-server.ts';
import { RECORD_STALLS, saveStallTrace } from './trace.ts';

/**
 * Measures the tools as a phone meets them: inside the shell page, on a slow 4G line, with the
 * page and the engine slowed down 4 and 6 times. Fails when a mobile budget of SPECS 5.3 is
 * exceeded at 4 times. Needs "pnpm build" first. Each slowdown has
 * browsers and ports of its own and they run side by side, so it takes about a minute. An
 * emulation, not a phone: docs/spikes/S10-mobile.md says what it covers.
 *
 *   pnpm bench:mobile --json <file>   also writes every number
 */
const { values: options } = parseArgs({ options: { json: { type: 'string' } } });
const MB = 1_000_000;
const RUNS = 3;
const SLOWDOWNS = [4, 6] as const;
/** No step may take longer, in ms. The slowest is a first visit, about 30 seconds. */
const LIMIT = 60_000;
/** Time a person spends on the page before choosing a file. */
const LOOKING_AROUND = 10_000;

const pathOf = (id: string) =>
  buildPages(tools, ['en']).find((page) => page.id === id && !page.variant)?.path ?? '';
const folder = mkdtempSync(path.join(tmpdir(), 'pdf-bench-mobile-'));
const file = (name: string) => path.join(folder, `${name}.pdf`);

/** In every page and frame from its start: when the tool can be used, and the longest stall. */
const WATCH = `(() => {
  if (window.parent === window) return;
  window.bench = { stall: 0, chosen: 0 };
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    window.bench.stall = Math.max(window.bench.stall, now - last - 10);
    last = now;
  }, 10);
  document.addEventListener('change', (event) => {
    if (event.target.type !== 'file') return;
    window.bench.chosen = performance.now();
    window.bench.stall = 0;
  }, { capture: true });
  const wait = () => {
    if (document.querySelector('input[type=file]')) window.bench.interactive = Date.now();
    else requestAnimationFrame(wait);
  };
  wait();
})()`;

/** Resolves with the time since the file was chosen once the condition holds in the frame. */
const since = (from: string, condition: string) => `new Promise((resolve, reject) => {
  const began = performance.now();
  const check = () => {
    if (${condition}) resolve(performance.now() - ${from});
    else if (performance.now() - began > ${String(LIMIT)}) reject(new Error('Took too long'));
    else requestAnimationFrame(check);
  };
  check();
})`;
const ALL_READY =
  "document.querySelector('[data-file]') && !document.querySelector('[data-file=opening]')";
const ALL_DRAWN = `(() => {
  const box = document.querySelector('.page-scroller')?.getBoundingClientRect();
  if (!box) return false;
  const end = document.querySelector('.start')?.getBoundingClientRect().top ?? innerHeight;
  const cells = [...document.querySelectorAll('.page-cell')].filter((cell) => {
    const { top, bottom } = cell.getBoundingClientRect();
    // On a phone the grid is as long as its pages. The window shows a part of it, down to the button.
    return bottom > Math.max(box.top, 0) && top < Math.min(box.bottom, end);
  });
  return cells.length > 0 && cells.every((cell) => cell.querySelector('img')?.naturalWidth > 0);
})()`;

interface Opened {
  readonly frame: Frame;
  /** From asking for the page until the tool can take a file. */
  readonly interactive: number;
}

async function open(context: BrowserContext, lane: Lane, id: string, slowdown: number) {
  const page = await context.newPage();
  await page.addInitScript(WATCH);
  await page.addInitScript(RECORD_STALLS);
  // The page and the frame are separate processes, and each is slowed down by itself.
  const slow = async (target: Parameters<BrowserContext['newCDPSession']>[0]) => {
    const session = await context.newCDPSession(target);
    await session.send('Emulation.setCPUThrottlingRate', { rate: slowdown });
  };
  await slow(page);
  const slowed = new Promise<Frame>((resolve, reject) => {
    page.on('framenavigated', (frame) => {
      if (!frame.url().startsWith(lane.tool)) return;
      slow(frame).then(() => {
        resolve(frame);
      }, reject);
    });
  });
  const started = Date.now();
  await page.goto(lane.shell + pathOf(id), { waitUntil: 'commit' });
  const frame = await slowed;
  await frame.locator('input[type=file]').waitFor({ state: 'attached', timeout: 60_000 });
  const interactive = (await frame.evaluate<number>('window.bench.interactive')) - started;
  return { page, frame, interactive } satisfies Opened & { page: unknown };
}

async function choose(frame: Frame, files: readonly string[], until: string): Promise<number> {
  await frame.evaluate('window.bench.chosen = 0');
  const done = frame.evaluate<number>(
    since('window.bench.chosen', `window.bench.chosen > 0 && ${until}`),
  );
  await frame.locator('input[type=file]').setInputFiles([...files]);
  return done;
}

const work = (frame: Frame) =>
  frame.evaluate<number>(`(() => {
    const started = performance.now();
    document.querySelector('[data-action=start]').click();
    return ${since('started', "document.querySelector('a[download][data-kind=main]')")};
  })()`);
/** Only the milder setting has a budget, so only its runs leave a trace. */
async function stallOf(frame: Frame, step: string, slowdown: number): Promise<number> {
  const stall = await frame.evaluate<number>('window.bench.stall');
  if (slowdown === SLOWDOWNS[0]) {
    const name = `mobile, ${step}`;
    await saveStallTrace(frame, { name, stall, budget: mobileBudgets.mainThreadStall });
  }
  return stall;
}

type Times = Readonly<Record<string, number>>;

/** A first visit, with nothing in the cache. */
async function cold(slowdown: number, port: number, dwell: number, id = 'merge'): Promise<Times> {
  const lane = openLane(port, slowdown);
  const browser = await chromium.launch();
  try {
    lane.setSlow(true);
    const context = await newPhone(browser);
    const { page, frame, interactive } = await open(context, lane, id, slowdown);
    await page.waitForTimeout(dwell);
    const ready = await choose(frame, [file('small')], ALL_READY);
    const name = id === 'merge' ? 'cold' : `cold, ${id}`;
    return dwell === 0
      ? { [`${name}: tool ready`]: interactive, [`${name}: file open, chosen at once`]: ready }
      : { 'cold: file open, chosen after 10 s': ready };
  } finally {
    await browser.close();
    lane.close();
  }
}

/** A later visit, with everything in the cache, and the work itself. */
async function warm(slowdown: number, port: number): Promise<Times> {
  const lane = openLane(port, slowdown);
  const browser = await chromium.launch();
  try {
    const context = await newPhone(browser);
    const first = await open(context, lane, 'merge', 1);
    await choose(first.frame, [file('small')], ALL_READY);
    await first.page.close();
    lane.setSlow(true);

    const merge = await open(context, lane, 'merge', slowdown);
    const ready = await choose(merge.frame, [file('small')], ALL_READY);
    const twoOpen = await choose(merge.frame, [file('five-a'), file('five-b')], ALL_READY);
    const merging = await work(merge.frame);
    const mergeStall = await stallOf(merge.frame, 'merge', slowdown);
    await merge.page.close();

    const grid = await open(context, lane, 'extract-pages', slowdown);
    const drawn = await choose(grid.frame, [file('pages')], ALL_DRAWN);
    const gridStall = await stallOf(grid.frame, '200 pages', slowdown);
    await grid.page.close();

    const compress = await open(context, lane, 'compress', slowdown);
    const opened = await choose(compress.frame, [file('photos')], ALL_READY);
    const compressing = await work(compress.frame);
    const compressStall = await stallOf(compress.frame, 'compress', slowdown);
    await compress.page.close();
    return {
      'warm: tool ready': merge.interactive,
      'warm: file open, chosen at once': ready,
      'merge: open two files of 5 MB': twoOpen,
      'merge: merge and save': merging,
      '200 pages: first thumbnails': drawn,
      'compress: open 10 MB': opened,
      'compress: compress 10 MB': compressing,
      'longest stall, merge': mergeStall,
      'longest stall, 200 pages': gridStall,
      'longest stall, compress': compressStall,
    };
  } finally {
    await browser.close();
    lane.close();
  }
}

const newPhone = (browser: Awaited<ReturnType<typeof chromium.launch>>) =>
  // With another density, Chromium's emulation lays out frames of other origins far too narrow.
  browser.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1 });

const results = new Map<number, Times>();
try {
  writeFile(file('small'), generatePdf({ kind: 'mixed', pages: 2, bytes: 60_000, label: 's' }));
  for (const label of ['a', 'b']) {
    writeFile(
      file(`five-${label}`),
      generatePdf({ kind: 'mixed', pages: 25, bytes: 5 * MB, label }),
    );
  }
  writeFile(
    file('pages'),
    generatePdf({ kind: 'mixed', pages: 200, bytes: 10 * MB, label: 'pages' }),
  );
  writeFileSync(file('photos'), photoPagesPdf(8));
  await Promise.all(
    SLOWDOWNS.map(async (slowdown, index) => {
      const port = 4400 + index * 20;
      // Waiting for the network is most of a first visit, so both can run beside the rest.
      const first = [
        cold(slowdown, port, 0),
        cold(slowdown, port + 2, LOOKING_AROUND),
        // One of the four tools that load the most: four fonts besides the engine.
        cold(slowdown, port + 6, 0, 'add-text'),
      ];
      const runs: Times[] = [];
      for (let run = 0; run < RUNS; run++) runs.push(await warm(slowdown, port + 4));
      const names = Object.keys(runs[0] ?? {});
      const medians = Object.fromEntries(
        names.map((name) => [name, median(runs.map((times) => times[name] ?? 0))]),
      );
      results.set(slowdown, Object.assign({}, ...(await Promise.all(first)), medians) as Times);
    }),
  );
} finally {
  rmSync(folder, { recursive: true, force: true });
}

if (options.json !== undefined) {
  writeFileSync(options.json, JSON.stringify(Object.fromEntries(results), null, 2));
}
const names = Object.keys(results.get(SLOWDOWNS[0]) ?? {});
console.log(
  [
    `| Slow 4G, times in ms | ${SLOWDOWNS.map((slowdown) => `${String(slowdown)}x slower`).join(' | ')} |`,
    `| --- | ${SLOWDOWNS.map(() => '---').join(' | ')} |`,
    ...names.map(
      (name) =>
        `| ${name} | ${SLOWDOWNS.map((slowdown) => results.get(slowdown)?.[name]?.toFixed(0) ?? '').join(' | ')} |`,
    ),
  ].join('\n'),
);

const at4 = results.get(4) ?? {};
enforce(
  (
    [
      ['cold: tool ready', mobileBudgets.toolReady],
      ['cold: file open, chosen at once', mobileBudgets.engineReadyCold],
      ['warm: file open, chosen at once', mobileBudgets.engineReadyWarm],
      ['200 pages: first thumbnails', mobileBudgets.firstThumbnails200],
      ['longest stall, merge', mobileBudgets.mainThreadStall],
      ['longest stall, 200 pages', mobileBudgets.mainThreadStall],
      ['longest stall, compress', mobileBudgets.mainThreadStall],
    ] as const
  ).map(([what, budget]) => {
    const value = at4[what];
    if (value === undefined) throw new Error(`"${what}" was not measured`);
    return { what: `4x slower, ${what} (ms)`, value: Math.round(value), budget };
  }),
);

function median(values: readonly number[]): number {
  return values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
}
