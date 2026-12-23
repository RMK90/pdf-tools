import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from '@playwright/test';
import type { CompressBenchResult } from '../../apps/tool-frame/src/bench-result.ts';
import { photoPagesPdf } from '../../fixtures/compress.ts';
import { budgets, enforce, type Measured } from './budgets.ts';
import { RECORD_STALLS, saveStallTrace } from './trace.ts';

/**
 * Measures compression in real browsers, in a worker as the tools run it: a file of photographs of
 * 10 MB and of 100 MB with the balanced preset, and the 10 MB file to 1 MB. Fails when a budget of
 * SPECS 5.3 is exceeded, or a search makes more versions than its bound. Takes about a minute;
 * files are made for the run and deleted afterwards.
 */
const MB = 1_000_000;
/** A search tries the first and the last step, then halves the seven between: see LADDER. */
const MAX_PASSES = 5;
const engines = { Chromium: chromium, Firefox: firefox, WebKit: webkit };
/** About 1.2 MB a page. */
const cases = [
  { name: '10 MB', pages: 8, target: MB },
  { name: '100 MB', pages: 82, target: undefined },
] as const;

const repo = fileURLToPath(new URL('../..', import.meta.url));
const app = path.join(repo, 'apps/tool-frame');
const folder = mkdtempSync(path.join(tmpdir(), 'pdf-bench-compress-'));
const fileOf = (name: string) => path.join(folder, `${name.replace(' ', '')}.pdf`);
const port = '4398';

execFileSync(
  process.execPath,
  [path.join(app, 'node_modules/vite/bin/vite.js'), 'build', '--mode', 'bench'],
  { cwd: app, stdio: ['ignore', 'ignore', 'inherit'] },
);
const server = spawn(
  process.execPath,
  [path.join(repo, 'scripts/static-server/serve.ts'), path.join(app, 'dist-bench'), port],
  { stdio: 'inherit' },
);

interface Row extends CompressBenchResult {
  readonly browser: string;
  readonly case: string;
}

const rows: Row[] = [];
try {
  for (const { name, pages } of cases) {
    writeFileSync(fileOf(name), photoPagesPdf(pages));
  }
  // One at a time, so that runs do not slow each other down.
  for (const [browserName, type] of Object.entries(engines)) {
    for (const { name, target } of cases) {
      // A new browser every time: its memory would otherwise include earlier runs.
      const browser = await type.launch();
      try {
        const page = await browser.newPage();
        await page.addInitScript(RECORD_STALLS);
        await page.goto(`http://localhost:${port}/bench.html`);
        await page.setInputFiles('input', fileOf(name));
        const call =
          target === undefined ? 'runCompressBench()' : `runCompressBench(${String(target)})`;
        const result = await page.evaluate<CompressBenchResult>(call);
        await saveStallTrace(page.mainFrame(), {
          name: `compress, ${browserName}, ${name}`,
          stall: result.stall,
          budget: budgets.mainThreadStall,
        });
        rows.push({ browser: browserName, case: name, ...result });
        console.error(`${browserName}, ${name}: done`);
      } finally {
        await browser.close();
      }
    }
  }
} finally {
  server.kill();
  rmSync(folder, { recursive: true, force: true });
}

const seconds = (ms: number) => (ms / 1000).toFixed(1);
console.log(
  [
    '| Browser | File | Balanced (s) | To 1 MB (s) | Versions | Reached | Engine memory (MB) | Longest stall (ms) |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map((row) =>
      row.error === undefined
        ? `| ${row.browser} | ${row.case} | ${seconds(row.compress)} | ${row.toSize === 0 ? '' : seconds(row.toSize)} | ${row.toSize === 0 ? '' : String(row.passes)} | ${row.toSize === 0 ? '' : row.reached ? 'yes' : 'no'} | ${String(Math.round(row.memory / MB))} | ${String(Math.round(row.stall))} |`
        : `| ${row.browser} | ${row.case} | failed: ${row.error} | | | | | |`,
    ),
  ].join('\n'),
);

if (rows.some((row) => row.error !== undefined)) process.exitCode = 1;
const measured: Measured[] = rows.flatMap((row) => [
  // The budget is set for a job of 200 MB; smaller jobs must stay within it too.
  {
    what: `${row.browser} ${row.case}, engine memory (MB)`,
    value: Math.round(row.memory / MB),
    budget: budgets.engineMemoryFor200MB,
  },
  {
    what: `${row.browser} ${row.case}, longest stall (ms)`,
    value: Math.round(row.stall),
    budget: budgets.mainThreadStall,
  },
  ...(row.toSize === 0
    ? []
    : [
        {
          what: `${row.browser} ${row.case}, versions to reach a size`,
          value: row.passes,
          budget: MAX_PASSES,
        },
      ]),
]);
enforce(measured);
