import * as playwright from '@playwright/test';
import { spawn } from 'node:child_process';
import { setUp, startWith } from './set-up.mjs';

/**
 * The one script for time and memory, for the cells TIMING of docs/studies/office-to-pdf.md. Run it
 * alone on the computer: node scripts/spikes/office/timing.mjs
 * --tiny does the two pages only, to see that it runs. --only=ream,chromium keeps the rows that hold
 * all of these words. Everything comes from a server on this computer: no time for the network.
 *
 * Memory is what all processes of the browser hold for themselves, at the highest moment, less what
 * they held with an empty page. Windows only.
 */
const LONG = [
  'two-pages.docx',
  'two-pages.docx',
  'arabic.docx',
  'sheet.xlsx',
  'slides.pptx',
  'hundred-pages.docx',
];
const ROWS = [
  { engine: 'ream', browser: 'chromium', isolation: 'none' },
  { engine: 'ream', browser: 'firefox', isolation: 'none' },
  { engine: 'ream', browser: 'webkit', isolation: 'none' },
  { engine: 'ream', browser: 'chromium', isolation: 'none', phone: true },
  { engine: 'matbee', browser: 'chromium' },
  { engine: 'matbee', browser: 'firefox', place: 'page' },
  { engine: 'matbee', browser: 'webkit', place: 'page' },
  { engine: 'zeta', browser: 'chromium' },
  {
    engine: 'x2t-editor',
    browser: 'chromium',
    isolation: 'none',
    policy: 'open',
    files: ['two-pages.docx'],
  },
  {
    engine: 'x2t-editor',
    browser: 'chromium',
    isolation: 'none',
    policy: 'open',
    files: ['hundred-pages.docx'],
  },
];
const isTiny = process.argv.includes('--tiny');
const only =
  process.argv
    .find((each) => each.startsWith('--only='))
    ?.slice(7)
    .split(',') ?? [];

console.log('| engine | browser | start | files: seconds | memory |');
console.log('| --- | --- | --- | --- | --- |');
for (const row of ROWS) {
  const label = `${row.browser}${row.phone ? ' phone' : ''}${row.place === 'page' ? ', own page' : ', our frame'}`;
  if (!only.every((word) => `${row.engine} ${label}`.includes(word))) continue;
  const names = isTiny ? ['two-pages.docx'] : (row.files ?? LONG);
  const { tool, shell, address } = await setUp(row);
  const type = playwright[row.browser];
  const server = await type.launchServer(row.browser === 'chromium' ? { channel: 'chromium' } : {});
  const memory = watch(server.process().pid);
  const browser = await type.connect(server.wsEndpoint());
  const cells = [];
  let start = '-';
  try {
    // The phone is the profile of a middle phone on a processor four times slower. Its memory is ours.
    const context = await browser.newContext(row.phone ? playwright.devices['Pixel 7'] : {});
    const page = await context.newPage();
    await page.waitForTimeout(3000);
    const empty = memory.now();
    await page.goto(address);
    const frame = row.place === 'page' ? page.mainFrame() : page.frames()[1];
    // The frame is a process of its own, and slowing the page leaves it as it is. Workers cannot be
    // slowed like this, so there is no such row for LibreOffice.
    if (row.phone)
      for (const target of [page, frame]) {
        const session = await context.newCDPSession(target);
        await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      }
    await frame.waitForFunction(() => globalThis.engine);
    start = await seconds(() => frame.evaluate(startWith, [undefined, []]), 90);
    for (const name of names) {
      const time = await seconds(() => frame.evaluate(convert, name), 90);
      cells.push(`${name.split('.')[0]} ${time}`);
    }
    await page.waitForTimeout(700);
    cells.memory = `${((memory.highest() - empty) / 2 ** 20).toFixed(0)} MB`;
  } catch (error) {
    cells.push(`FAILED ${error.message.split('\n')[0].slice(0, 120)}`);
  }
  console.log(
    `| ${row.engine} | ${label} | ${start} | ${cells.join(', ')} | ${cells.memory ?? '-'} |`,
  );
  memory.stop();
  await browser.close();
  await server.close();
  tool.close();
  shell.close();
}

/** Runs in the frame. */
async function convert(name) {
  const filter = { docx: 'writer_pdf_Export', xlsx: 'calc_pdf_Export', pptx: 'impress_pdf_Export' };
  const bytes = new Uint8Array(await (await fetch(`/made/${name}`)).arrayBuffer());
  const result = await globalThis.engine.convert(name, bytes, filter[name.split('.').at(-1)]);
  if (result.length < 1000) throw new Error(`${name}: no PDF`);
}
async function seconds(work, most) {
  const from = performance.now();
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`nothing in ${most} s`)), most * 1000);
  });
  await Promise.race([work(), late]).finally(() => clearTimeout(timer));
  return ((performance.now() - from) / 1000).toFixed(1);
}
/** Adds up the private memory of a process and all that it started, twice a second. */
function watch(root) {
  const script = `
    while ($true) {
      $all = Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,PrivatePageCount
      $ids = @{ ${root} = $true }
      do { $n = $ids.Count; foreach ($p in $all) { if ($ids[[int]$p.ParentProcessId]) { $ids[[int]$p.ProcessId] = $true } } } while ($ids.Count -gt $n)
      $sum = 0; foreach ($p in $all) { if ($ids[[int]$p.ProcessId]) { $sum += $p.PrivatePageCount } }
      [Console]::Out.WriteLine($sum)
      Start-Sleep -Milliseconds 300
    }`;
  const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  let last = 0;
  let highest = 0;
  child.stdout.on('data', (text) => {
    for (const line of String(text).trim().split(/\s+/)) {
      last = Number(line);
      highest = Math.max(highest, last);
    }
  });
  return { now: () => last, highest: () => highest, stop: () => child.kill() };
}
