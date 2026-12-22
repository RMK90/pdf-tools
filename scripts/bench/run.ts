import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium, devices, firefox, webkit } from '@playwright/test';
import type { BenchResult } from '../../apps/tool-frame/src/bench-result.ts';
import { generatePdf, writeFile, type PdfOptions } from '../../fixtures/pdf.ts';
import { budgets, enforce } from './budgets.ts';
import { rendererPeak } from './memory.ts';

/**
 * Measures the PDF engine in real browsers, on files made for the run and deleted afterwards.
 *
 *   pnpm bench              every size, on this computer
 *   pnpm bench --ci         1 and 10 MB only
 *   pnpm bench --json <f>   also writes the raw numbers of every run
 */
const { values: options } = parseArgs({
  options: { ci: { type: 'boolean', default: false }, json: { type: 'string' } },
});

const MB = 1_000_000;
const cases = {
  '1 MB': { kind: 'mixed', pages: 10, bytes: MB },
  '10 MB': { kind: 'mixed', pages: 50, bytes: 10 * MB },
  '30 MB': { kind: 'mixed', pages: 100, bytes: 30 * MB },
  '100 MB': { kind: 'mixed', pages: 200, bytes: 100 * MB },
  '2,000 pages': { kind: 'text', pages: 2000 },
  '100 MB, 2,000 pages': { kind: 'mixed', pages: 2000, bytes: 100 * MB },
} as const satisfies Record<string, PdfOptions>;
type Case = keyof typeof cases;

const desktop: Case[] = options.ci
  ? ['1 MB', '10 MB']
  : ['1 MB', '10 MB', '100 MB', '2,000 pages', '100 MB, 2,000 pages'];
const mobile: Case[] = options.ci ? ['1 MB', '10 MB'] : ['1 MB', '10 MB', '30 MB'];

/** Roughly a mid-range phone compared with a desktop computer. */
const MOBILE_SLOWDOWN = 4;

const profiles = [
  { name: 'Chromium', type: chromium, cases: desktop, slowdown: 1 },
  { name: 'Firefox', type: firefox, cases: desktop, slowdown: 1 },
  { name: 'WebKit', type: webkit, cases: desktop, slowdown: 1 },
  { name: 'Mobile (Chromium)', type: chromium, cases: mobile, slowdown: MOBILE_SLOWDOWN },
];

/** Timings vary between runs, so the table shows the middle one. */
const RUNS = options.ci ? 1 : 3;

interface Measurement extends BenchResult {
  readonly profile: string;
  readonly case: Case;
  readonly processPeak?: number;
}

const repo = fileURLToPath(new URL('../..', import.meta.url));
const app = path.join(repo, 'apps/tool-frame');
const folder = mkdtempSync(path.join(tmpdir(), 'pdf-bench-'));
const port = '4399';

execFileSync(
  process.execPath,
  [path.join(app, 'node_modules/vite/bin/vite.js'), 'build', '--mode', 'bench'],
  {
    cwd: app,
    stdio: ['ignore', 'ignore', 'inherit'],
  },
);
const server = spawn(
  process.execPath,
  [path.join(repo, 'scripts/static-server/serve.ts'), path.join(app, 'dist-bench'), port],
  { stdio: 'inherit' },
);

const results: Measurement[] = [];
try {
  for (const name of new Set(profiles.flatMap((profile) => profile.cases))) {
    for (const label of ['A', 'B'])
      writeFile(fileOf(name, label), generatePdf({ ...cases[name], label }));
  }
  // One at a time, so that runs do not slow each other down.
  for (const profile of profiles) {
    for (const name of profile.cases) {
      for (let run = 0; run < RUNS; run++) results.push(await measure(profile, name));
      console.error(`${profile.name}, ${name}: done`);
    }
  }
} finally {
  server.kill();
  rmSync(folder, { recursive: true, force: true });
}

if (options.json !== undefined) writeFileSync(options.json, JSON.stringify(results, null, 2));
console.log(table(results));
// Two files of 100 MB make a job of 200 MB, the size the memory budget is set for.
enforce(
  results
    .filter(
      (result) =>
        (cases[result.case] as PdfOptions).bytes === 100 * MB &&
        result.profile !== 'Mobile (Chromium)',
    )
    .map((result) => ({
      what: `${result.profile}, ${result.case}: engine memory (MB)`,
      value: Math.round(Math.max(...Object.values(result.memory)) / MB),
      budget: budgets.engineMemoryFor200MB,
    })),
);
for (const { profile, case: name, outputPages, error } of results) {
  if (error !== undefined || outputPages !== cases[name].pages * 2) process.exitCode = 1;
  if (error === undefined && outputPages !== cases[name].pages * 2) {
    console.error(`${profile}, ${name}: the merged file has ${String(outputPages)} pages`);
  }
}

function fileOf(name: Case, label: string): string {
  return path.join(folder, `${name.replaceAll(/\W+/g, '-')}-${label}.pdf`);
}

async function measure(profile: (typeof profiles)[number], name: Case): Promise<Measurement> {
  // A new browser every time: its memory use would otherwise include earlier runs.
  const browser = await profile.type.launch();
  try {
    const isMobile = profile.slowdown > 1;
    const page = await browser.newPage(isMobile ? devices['Pixel 7'] : {});
    await page.goto(`http://localhost:${port}/bench.html`);
    await page.setInputFiles('input', [fileOf(name, 'A'), fileOf(name, 'B')]);

    // Browsers can only slow down a page, not a worker, so this profile runs the engine there.
    if (isMobile) {
      const session = await page.context().newCDPSession(page);
      await session.send('Emulation.setCPUThrottlingRate', { rate: profile.slowdown });
    }
    const result = await page.evaluate<BenchResult>(`runBench('${isMobile ? 'page' : 'worker'}')`);
    const processPeak = profile.type === chromium ? await rendererPeak(browser) : undefined;
    return {
      profile: profile.name,
      case: name,
      ...result,
      ...(processPeak === undefined ? {} : { processPeak }),
    };
  } finally {
    await browser.close();
  }
}

function table(rows: readonly Measurement[]): string {
  const steps = ['load engine', 'open', 'render page 1', 'merge', 'save'];
  const head = [
    'Profile',
    'File (two of each)',
    ...steps.map((step) => `${step} (ms)`),
    'Engine memory (MB)',
    'Process memory (MB)',
    'Result',
  ];
  const body = [...Map.groupBy(rows, (row) => `${row.profile}|${row.case}`).values()].map(
    (runs) => [
      runs[0]?.profile ?? '',
      runs[0]?.case ?? '',
      ...steps.map((step) => median(runs.map((run) => run.times[step]))),
      median(runs.map((run) => Math.max(...Object.values(run.memory)) / MB)),
      median(runs.map((run) => run.processPeak && run.processPeak / MB)),
      runs.find((run) => run.error !== undefined)?.error ?? 'ok',
    ],
  );
  return [head, head.map(() => '---'), ...body]
    .map((cells) => `| ${cells.join(' | ')} |`)
    .join('\n');
}

function median(values: readonly (number | undefined)[]): string {
  const sorted = values.filter((value) => value !== undefined).sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]?.toFixed(0) ?? 'n/a';
}
