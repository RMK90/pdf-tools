import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit } from '@playwright/test';
import { openPage, serve } from './browser.mjs';
import { spike } from './pages.mjs';

/**
 * Time and memory of recognition in browsers, for the cells TIMING of docs/studies/ocr.md. Nothing else
 * may run beside it. Needs the pictures of draw.mjs for the pages below. Windows only, for the memory.
 *
 *   node scripts/spikes/ocr/timing.mjs [--tiny]     ten to twelve minutes; --tiny only tries every step
 */
const isTiny = process.argv.includes('--tiny');
const RUNS = isTiny ? 1 : 2;
const sizes = isTiny ? [150] : [150, 200, 300];
/** A page of a report in two columns with 498 words, and a page of prose in English with 505. */
const pages = { Arabic: ['ca9692ar', 'ara'], English: ['csf', 'eng'] };
const paddle = {
  detector: 'PP-OCRv6_small_det_onnx',
  recogniser: 'arabic_PP-OCRv5_mobile_rec_onnx',
  options: { textDetLimitSideLen: 4000, textDetLimitType: 'max' },
};
const pictureOf = (key, dpi) => `/pictures/${key}-${dpi}-clean.png`;
const { address, close } = await serve();
const rows = [];
const say = (what, value) => {
  rows.push([what, value]);
  console.log(`| ${what} | ${value} |`);
};
const mean = (values) => values.reduce((a, b) => a + b) / values.length;
const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;

const start = (page, kind, options) =>
  page.evaluate(
    async ([one, two]) => {
      const began = performance.now();
      await engines.start(one, two);
      return performance.now() - began;
    },
    [kind, options],
  );
const readAll = (page, pictures, beside) =>
  page.evaluate(([one, two]) => engines.readAll(one, two), [pictures, beside]);
/** The first page is read once before: browsers make WebAssembly fast only while it runs. */
async function perPage(page, picture) {
  const first = await readAll(page, [picture], 1);
  const times = [];
  for (let run = 0; run < RUNS; run++) times.push(await readAll(page, [picture], 1));
  return `${seconds(mean(times))} (first ${seconds(first)})`;
}

async function inBrowser(type, work, options = {}) {
  const browser = await type.launch({
    ...(type === chromium && { channel: 'chromium' }),
    ...options,
  });
  try {
    const { page } = await openPage(browser, address);
    return await work(page, browser);
  } finally {
    await browser.close();
  }
}

for (const type of [chromium, firefox, webkit]) {
  for (const [language, [key, lang]] of Object.entries(pages)) {
    // One browser is enough to see whether the language matters.
    if (language !== 'Arabic' && type !== chromium) continue;
    await inBrowser(type, async (page) => {
      say(
        `Tesseract, ${language}, ${type.name()}, start`,
        seconds(await start(page, 'tesseract', { lang })),
      );
      for (const dpi of sizes)
        say(
          `Tesseract, ${language}, ${type.name()}, ${dpi} dpi`,
          await perPage(page, pictureOf(key, dpi)),
        );
    });
  }
  await inBrowser(type, async (page) => {
    say(`PaddleOCR, Arabic, ${type.name()}, start`, seconds(await start(page, 'paddle', paddle)));
    const times = [];
    for (let run = 0; run < (isTiny ? 1 : 2); run++)
      times.push(await readAll(page, [pictureOf(pages.Arabic[0], isTiny ? 150 : 200)], 1));
    say(
      `PaddleOCR, Arabic, ${type.name()}, ${isTiny ? 150 : 200} dpi`,
      seconds(Math.min(...times)),
    );
  });
}

// The phone of our benchmarks: a processor four times slower. See scripts/bench/slow-worker.ts.
await inBrowser(chromium, async (page) => {
  const [key, lang] = pages.Arabic;
  say(
    'Tesseract, Arabic, phone, start',
    seconds(await start(page, 'tesseract', { lang, slowdown: 4 })),
  );
  for (const dpi of sizes.slice(0, 2))
    say(
      `Tesseract, Arabic, phone, ${dpi} dpi`,
      seconds(await readAll(page, [pictureOf(key, dpi)], 1)),
    );
});

for (const workers of isTiny ? [1, 2] : [1, 2, 4, 6]) {
  await inBrowser(chromium, async (page) => {
    await start(page, 'tesseract', { lang: 'ara', workers });
    const picture = pictureOf(pages.Arabic[0], isTiny ? 150 : 200);
    await readAll(page, Array(workers).fill(picture), workers);
    const count = isTiny ? 2 : 12;
    const took = await readAll(page, Array(count).fill(picture), workers);
    say(
      `${count} pages of 200 dpi, workers: ${workers}`,
      `${seconds(took)}, ${seconds(took / count)} a page`,
    );
  });
}

/** What a browser and all of its processes hold for themselves, in MB. */
function memoryOf(marker) {
  const script =
    'Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,PrivatePageCount,CommandLine | ConvertTo-Json -Compress';
  const all = JSON.parse(
    execFileSync('powershell', ['-NoProfile', '-Command', script], {
      maxBuffer: 1e8,
      encoding: 'utf8',
    }),
  );
  const mine = new Set(
    all
      .filter(({ CommandLine }) => CommandLine?.includes(marker))
      .map(({ ProcessId }) => ProcessId),
  );
  for (let size = 0; size !== mine.size;) {
    size = mine.size;
    for (const one of all) if (mine.has(one.ParentProcessId)) mine.add(one.ProcessId);
  }
  const bytes = all
    .filter(({ ProcessId }) => mine.has(ProcessId))
    .reduce((sum, { PrivatePageCount }) => sum + Number(PrivatePageCount), 0);
  return Math.round(bytes / 1e6);
}

for (const workers of isTiny ? [1] : [1, 4]) {
  // A mark in the command line tells this browser from every other on the computer.
  const marker = `--ocr-timing=${process.pid}-${workers}`;
  await inBrowser(
    chromium,
    async (page) => {
      say(`Memory, ${workers} worker(s), before`, `${memoryOf(marker)} MB`);
      await start(page, 'tesseract', { lang: 'ara', workers });
      const picture = pictureOf(pages.Arabic[0], isTiny ? 150 : 200);
      let most = 0;
      // One worker takes four times as long, and is only there to compare.
      const total = isTiny ? 2 : workers === 1 ? 50 : 200;
      const step = isTiny ? 1 : 10;
      for (let done = step; done <= total; done += step) {
        await readAll(page, Array(step).fill(picture), workers);
        most = Math.max(most, memoryOf(marker));
        if (done === 50 || done === total)
          say(`Memory, ${workers} worker(s), most in ${done} pages`, `${most} MB`);
      }
    },
    { args: [marker] },
  );
}

close();
const file = path.join(spike, `timing${isTiny ? '-tiny' : ''}.json`);
writeFileSync(file, JSON.stringify(rows, null, 1));
console.log(`Kept in ${file}`);
