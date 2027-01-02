import { execFile, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { loadSiteConfig } from '@pdf-tools/config';
import { buildPages, tools } from '@pdf-tools/tools';
import { chromium, firefox, webkit, type Frame } from '@playwright/test';
import { budgets, enforce, untilDecided, type Measured } from './budgets.ts';
import { partOf } from './part.ts';
import { sizes, toolCases } from './tool-cases.ts';
import { RECORD_STALLS, saveStallTrace } from './trace.ts';

/**
 * Measures tools as people use them, in every browser, one run at a time:
 *
 *   pnpm bench:tools                 all that "tool-cases.ts" lists
 *   pnpm bench:tools repair bates    only these. A page of a tool has its id: pdf-to-word/scan
 *   pnpm bench:tools --part=1/3      every third one, as the weekly run does on three computers
 *
 * A stall over its budget is measured again in a new browser, as in "pages.ts", and what comes back counts: the first
 * window of a computer that has just started loads fonts and programs from its disk (S47).
 *
 * Fails when a budget of SPECS 5.3 is exceeded. Needs "pnpm build" first. About a minute a tool.
 */
const engines = { Chromium: chromium, Firefox: firefox, WebKit: webkit };
/** 200 MB is measured in the engine alone: what counts there is memory, which is the same anywhere. */
const pdfSizes = Object.keys(sizes).filter((size) => size !== '200 MB');
const LIMIT = 180_000;

const PART = '--part=';
const given = process.argv.slice(2);
const part = given.find((one) => one.startsWith(PART))?.slice(PART.length);
const asked = given.filter((one) => !one.startsWith(PART));
const unknown = asked.filter((id) => !Object.hasOwn(toolCases, id));
if (unknown.length > 0) throw new Error(`Nothing is known about: ${unknown.join(', ')}`);
const wanted = asked.length > 0 ? asked : Object.keys(toolCases);
const ids = part === undefined ? wanted : partOf(wanted, part);

const { origins } = loadSiteConfig(process.env);
const folder = mkdtempSync(path.join(tmpdir(), 'pdf-bench-tools-'));
const servers = [
  ['apps/web/dist', origins.shell],
  ['apps/tool-frame/dist', origins.tool],
].map(([dist = '', origin = '']) =>
  spawn(process.execPath, ['scripts/static-server/serve.ts', dist, new URL(origin).port], {
    stdio: 'inherit',
  }),
);

/** Runs inside the tool, so that the time this script needs to notice a change is not counted. */
const WATCH = `(() => {
  const watch = window.benchWatch = { stall: 0, chosen: 0, ready: 0 };
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    if (watch.chosen > 0) watch.stall = Math.max(watch.stall, now - last - 10);
    last = now;
  }, 10);
  document.addEventListener('change', (event) => {
    if (watch.chosen === 0 && event.target.type === 'file') watch.chosen = performance.now();
  }, true);
  new MutationObserver(() => {
    if (watch.ready === 0 && document.querySelector('[data-file]') && !document.querySelector('[data-file=opening]'))
      watch.ready = performance.now();
  }).observe(document.querySelector('#tool'), { subtree: true, childList: true, attributes: true });
})()`;
/** The policy of the tool allows no "waitForFunction". */
const READY = `new Promise((resolve) => {
  const timer = setInterval(() => {
    if (window.benchWatch.ready === 0) return;
    clearInterval(timer);
    resolve();
  }, 20);
})`;
const workFrom = (from: string, start: string) => `new Promise((resolve, reject) => {
  const tool = document.querySelector('#tool');
  const from = ${from};
  new MutationObserver(() => {
    if (tool.querySelector('.job-actions, .saved')) resolve({
      work: performance.now() - from,
      workerCanvas: typeof OffscreenCanvas !== 'undefined',
      ...window.benchWatch,
      ready: window.benchWatch.ready || window.benchWatch.chosen,
    });
    if (tool.querySelector('[role=alert] .problem')) reject(new Error('The tool failed: ' + tool.querySelector('[role=alert] .problem').textContent));
  }).observe(tool, { subtree: true, childList: true });
  ${start}
})`;
const START = workFrom(
  'performance.now()',
  "document.querySelector('[data-action=start], [data-split=main]').click();",
);
/** From choosing the files, for a tool without a button. It cannot say when they were open. */
const WAIT = workFrom('window.benchWatch.chosen', '');

interface Times {
  readonly work: number;
  readonly stall: number;
  readonly chosen: number;
  readonly ready: number;
  /** Whether workers have a canvas. */
  readonly workerCanvas: boolean;
}

const rows: string[] = [];
const measured: Measured[] = [];
/** Not held against the budget: these browsers have no canvas in workers. */
const onPage: string[] = [];
try {
  for (const id of ids) {
    const inBrowsers = toolCases[id]?.inputs ?? pdfSizes;
    const files = new Map<string, string[]>();
    for (const size of inBrowsers) {
      files.set(size, (await toolCases[id]?.files(folder, size)) ?? []);
    }
    const memory = await engineMemory(id);
    if (memory !== undefined) {
      rows.push(`| ${id} | engine alone | 200 MB | | | | ${String(memory)} |`);
      const what = `${id}, engine memory for 200 MB (MB)`;
      measured.push({ what, value: memory, budget: budgets.engineMemoryFor200MB });
    }
    for (const [browserName, type] of Object.entries(engines)) {
      for (const size of inBrowsers) {
        const what = `${id}, ${browserName}, ${size}, longest stall (ms)`;
        const isOnPage = ({ workerCanvas }: Times) =>
          toolCases[id]?.needsWorkerCanvas === true && !workerCanvas;
        const { runs, measured: decided } = await untilDecided(
          () => run(id, browserName, type, size, files),
          (times) =>
            isOnPage(times)
              ? []
              : [{ what, value: Math.round(times.stall), budget: budgets.mainThreadStall }],
        );
        measured.push(...decided);
        for (const [at, times] of runs.entries()) {
          const { chosen, ready, work, stall } = times;
          if (at === 0 && isOnPage(times)) onPage.push(what);
          const cells = [ready - chosen, work, stall].map((value) => String(Math.round(value)));
          rows.push(`| ${[id, browserName, size, ...cells, ''].join(' | ')} |`);
        }
      }
    }
  }
} finally {
  for (const server of servers) server.kill();
  rmSync(folder, { recursive: true, force: true });
}
console.log(
  [
    '| Tool | Browser | File | Open (ms) | Work (ms) | Longest stall (ms) | Engine memory (MB) |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n'),
);
if (onPage.length > 0)
  console.log(`No canvas in workers, so the page did the work:\n- ${onPage.join('\n- ')}`);
enforce(measured);

/** In a process of its own, since the memory of the engine only ever grows. */
async function engineMemory(id: string): Promise<number | undefined> {
  if (toolCases[id]?.engine === undefined) return undefined;
  const { stdout } = await promisify(execFile)(process.execPath, [
    'scripts/bench/tool-memory.ts',
    id,
    folder,
  ]);
  return Number(stdout.trim().split('\n').at(-1));
}

async function run(
  id: string,
  browserName: string,
  type: (typeof engines)[keyof typeof engines],
  size: string,
  files: ReadonlyMap<string, string[]>,
): Promise<Times> {
  const pageId = toolCases[id]?.page ?? id;
  const address = buildPages(tools, ['en']).find((page) => page.id === pageId)?.path ?? '';
  // A new browser every time: its memory would otherwise include earlier runs.
  const browser = await type.launch();
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(LIMIT);
    await page.addInitScript(RECORD_STALLS);
    await page.goto(origins.shell + address);
    const input = page.frameLocator('#tool-frame iframe').locator('input[type=file]').first();
    await input.waitFor({ state: 'attached' });
    const frame = page.frames().find((one) => one.url().startsWith(origins.tool)) as Frame;
    await frame.evaluate(WATCH);
    const { beforeFiles, prepare, startsItself = false } = toolCases[id] ?? {};
    await beforeFiles?.(frame);
    if (startsItself) await prepare?.(frame);
    await input.setInputFiles(files.get(size) ?? []);
    if (!startsItself) {
      await frame.evaluate(READY);
      await prepare?.(frame);
      // The one of the editor can always be pressed, and says around it whether there is anything to save.
      await frame
        .locator(
          '[data-action=start]:not([aria-disabled=true]), [data-has-work=true] [data-split=main]',
        )
        .first()
        .waitFor();
    }
    const times = await frame.evaluate<Times>(startsItself ? WAIT : START);
    await saveStallTrace(frame, {
      name: `${id}, ${browserName}, ${size}`,
      stall: times.stall,
      budget: budgets.mainThreadStall,
    });
    return times;
  } finally {
    await browser.close();
  }
}
