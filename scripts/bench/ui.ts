import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadSiteConfig } from '@pdf-tools/config';
import { buildPages, tools } from '@pdf-tools/tools';
import { chromium, firefox, webkit } from '@playwright/test';
import { generatePdf, writeFile, type PdfOptions } from '../../fixtures/pdf.ts';
import { budgets, enforce, type Measured } from './budgets.ts';
import { rendererPeak } from './memory.ts';
import { RECORD_STALLS, saveStallTrace } from './trace.ts';

/**
 * Measures the merge tool as people use it: inside the shell page, from choosing two files to the
 * finished result. Fails when a budget of SPECS 5.3 is exceeded, and leaves a trace of every run that stalled for too long. Needs "pnpm build" first. Takes about a minute.
 */
const MB = 1_000_000;
const cases = {
  '1 MB': { kind: 'mixed', pages: 10, bytes: MB },
  '10 MB': { kind: 'mixed', pages: 50, bytes: 10 * MB },
  '100 MB': { kind: 'mixed', pages: 200, bytes: 100 * MB },
} as const satisfies Record<string, PdfOptions>;
const engines = { Chromium: chromium, Firefox: firefox, WebKit: webkit };
const RUNS = 3;

const { origins } = loadSiteConfig(process.env);
const toolPath = buildPages(tools, ['en']).find((page) => page.id === 'merge')?.path ?? '';
const folder = mkdtempSync(path.join(tmpdir(), 'pdf-bench-ui-'));
const fileOf = (name: string, label: string) =>
  path.join(folder, `${name.replaceAll(' ', '-')}-${label}.pdf`);

const servers = [
  ['apps/web/dist', origins.shell],
  ['apps/tool-frame/dist', origins.tool],
].map(([dist = '', origin = '']) =>
  spawn(process.execPath, ['scripts/static-server/serve.ts', dist, new URL(origin).port], {
    stdio: 'inherit',
  }),
);

interface Times {
  /** From choosing the files until all are open and their first pages are drawn. */
  readonly open: number;
  /** From pressing the button until the result can be downloaded. */
  readonly merge: number;
  /** The longest time in which the page around the tool did not react. */
  readonly stall: number;
}

/**
 * Runs inside the tool, so that the time this script needs to notice a change is not counted.
 * Text, because scripts have no types for pages.
 */
const MEASURE_IN_PAGE = `new Promise((resolve) => {
  const input = document.querySelector('input[type=file]');
  const tool = document.querySelector('#tool');
  let chosen = 0, ready = 0, started = 0, stall = 0;
  let last = performance.now();
  const tick = setInterval(() => {
    const now = performance.now();
    if (chosen > 0) stall = Math.max(stall, now - last - 10);
    last = now;
  }, 10);
  input.addEventListener('change', () => { chosen = performance.now(); }, { capture: true });
  new MutationObserver(() => {
    const start = document.querySelector('[data-action=start]');
    if (ready === 0 && start && start.ariaDisabled !== 'true') {
      ready = performance.now();
      setTimeout(() => {
        started = performance.now();
        start.click();
      }, 100);
    }
    if (tool.querySelector('a[download]')) {
      clearInterval(tick);
      resolve({ open: ready - chosen, merge: performance.now() - started, stall });
    }
  }).observe(tool, { subtree: true, childList: true, attributes: true });
})`;

const rows: string[] = [];
const measured: Measured[] = [];
try {
  for (const [name, options] of Object.entries(cases)) {
    for (const label of ['A', 'B'])
      writeFile(fileOf(name, label), generatePdf({ ...options, label }));
  }
  // One at a time, so that runs do not slow each other down.
  for (const [browserName, type] of Object.entries(engines)) {
    for (const name of Object.keys(cases)) {
      const runs = [];
      for (let run = 0; run < RUNS; run++) runs.push(await measure(browserName, type, name));
      measured.push({
        what: `${browserName}, two files of ${name}, longest stall (ms)`,
        value: middle(runs.map(({ stall }) => stall)),
        budget: budgets.mainThreadStall,
      });
      const cells = [
        median(runs.map(({ open }) => open)),
        median(runs.map(({ merge }) => merge)),
        median(runs.map(({ stall }) => stall)),
        median(runs.map(({ memory }) => memory)),
      ];
      rows.push(`| ${[browserName, name, ...cells].join(' | ')} |`);
    }
  }
} finally {
  for (const server of servers) server.kill();
  rmSync(folder, { recursive: true, force: true });
}
console.log(
  [
    '| Browser | File (two of each) | Open and preview (ms) | Merge and save (ms) | Longest stall of the interface (ms) | Process memory (MB) |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n'),
);
enforce(measured);

async function measure(
  browserName: string,
  type: (typeof engines)[keyof typeof engines],
  name: string,
): Promise<Times & { memory: number | undefined }> {
  // A new browser every time: its memory use would otherwise include earlier runs.
  const browser = await type.launch();
  try {
    const page = await browser.newPage();
    await page.addInitScript(RECORD_STALLS);
    await page.goto(origins.shell + toolPath);
    const frame = page.frameLocator('#tool-frame iframe');
    const input = frame.locator('input[type=file]');
    await input.waitFor({ state: 'attached' });

    const inside = page.frames().find((candidate) => candidate.url().startsWith(origins.tool));
    if (inside === undefined) throw new Error('The tool frame did not load');
    const times = inside.evaluate<Times>(MEASURE_IN_PAGE);
    await input.setInputFiles([fileOf(name, 'A'), fileOf(name, 'B')]);
    const result = await times;
    if (!(result.open > 0 && result.merge > 0)) throw new Error('Nothing was measured');
    await saveStallTrace(inside, {
      name: `merge, ${browserName}, two files of ${name}`,
      stall: result.stall,
      budget: budgets.mainThreadStall,
    });
    const peak = type === chromium ? await rendererPeak(browser) : undefined;
    return { ...result, memory: peak === undefined ? undefined : peak / MB };
  } finally {
    await browser.close();
  }
}

function middle(values: readonly (number | undefined)[]): number | undefined {
  const sorted = values.filter((value) => value !== undefined).sort((a, b) => a - b);
  const value = sorted[Math.floor(sorted.length / 2)];
  return value === undefined ? undefined : Math.round(value);
}

function median(values: readonly (number | undefined)[]): string {
  return String(middle(values) ?? 'n/a');
}
