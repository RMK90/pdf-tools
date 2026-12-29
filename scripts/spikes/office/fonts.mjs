import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { files } from './paths.mjs';
import { serve, toolHeaders } from './server.mjs';

/**
 * Two questions about fonts, answered in Chromium on this computer.
 * 1. Does a frame like ours get the installed fonts, and what does it need for that?
 * 2. How far are our free fonts from those of Office? Widths of the same text, in per cent.
 * Only the fonts of Office asked about are named; the others are counted.
 * Usage: node scripts/spikes/office/fonts.mjs
 */
const OFFICE = [
  'Calibri',
  'Cambria',
  'Arial',
  'Times New Roman',
  'Courier New',
  'Aptos',
  'Segoe UI',
  'Tahoma',
  'Traditional Arabic',
  'Simplified Arabic',
  'Arabic Typesetting',
  'Sakkal Majalla',
  'Dubai',
];
const LATIN = readFileSync(path.join(import.meta.dirname, 'texts', 'latin.txt'), 'utf8').trim();
const ARABIC = readFileSync(path.join(import.meta.dirname, 'texts', 'arabic.txt'), 'utf8').trim();
const PAIRS = [
  ['Calibri', ['Carlito'], LATIN],
  ['Cambria', ['Caladea'], LATIN],
  ['Arial', ['LiberationSans'], LATIN],
  ['Times New Roman', ['LiberationSerif'], LATIN],
  ['Courier New', ['LiberationMono'], LATIN],
  ...[
    'Traditional Arabic',
    'Simplified Arabic',
    'Arabic Typesetting',
    'Sakkal Majalla',
    'Arial',
    'Times New Roman',
  ].map((name) => [
    name,
    ['Amiri', 'NotoNaskhArabic', 'NotoSansArabic', 'NotoKufiArabic', 'Scheherazade', 'DejaVuSans'],
    ARABIC,
  ]),
];

let shell;
const tool = await serve({
  mounts: { '/fonts/': path.join(files, 'fonts') },
  pages: { '/': '<!doctype html><p>frame</p><button>choose</button>' },
  headers: () => toolHeaders(shell.origin, 'none'),
});
const sandbox = 'sandbox="allow-scripts allow-same-origin allow-downloads"';
shell = await serve({
  mounts: {},
  pages: {
    '/plain': `<!doctype html><iframe src="${tool.origin}/" ${sandbox}></iframe>`,
    '/allowed': `<!doctype html><iframe src="${tool.origin}/" ${sandbox} allow="local-fonts"></iframe>`,
  },
  headers: () => ({}),
});

const browser = await chromium.launch({ channel: 'chromium' });
const ask = (names) =>
  queryLocalFonts().then(
    (all) => ({
      faces: all.length,
      families: new Set(all.map(({ family }) => family)).size,
      there: names.filter((name) => all.some(({ family }) => family === name)),
    }),
    (error) => `${error.name}: ${error.message}`,
  );
for (const granted of [false, true]) {
  const context = await browser.newContext();
  if (granted) {
    for (const origin of [shell.origin, tool.origin])
      await context.grantPermissions(['local-fonts'], { origin });
  }
  for (const address of ['/plain', '/allowed']) {
    const page = await context.newPage();
    await page.goto(shell.origin + address);
    const frame = page.frames()[1];
    const answer = await Promise.race([
      frame.evaluate(ask, OFFICE),
      new Promise((resolve) => setTimeout(resolve, 4000, 'waits for the person')),
    ]);
    console.log(
      `permission ${granted ? 'granted' : 'not granted'}, frame ${address}:`,
      JSON.stringify(answer),
    );
  }
  if (!granted) {
    await context.close();
    continue;
  }
  const page = context.pages().at(-1);
  const frame = page.frames()[1];
  const rows = await frame.evaluate(async (pairs) => {
    const context = document.createElement('canvas').getContext('2d');
    const width = (family, text) => {
      context.font = `100px "${family}"`;
      const box = context.measureText(text);
      return { width: box.width, height: box.fontBoundingBoxAscent + box.fontBoundingBoxDescent };
    };
    const all = await queryLocalFonts();
    const rows = [];
    for (const [office, ours, text] of pairs) {
      const face = all.find(({ family, style }) => family === office && style === 'Regular');
      if (!face) {
        rows.push(`${office}: not on this computer`);
        continue;
      }
      // The installed file itself, so that nothing falls back without a word.
      const own = new FontFace('Office', await (await face.blob()).arrayBuffer());
      document.fonts.add(await own.load());
      for (const name of ours) {
        const response = await fetch(`/fonts/${name}-Regular.ttf`);
        const data = response.ok ? response : await fetch(`/fonts/${name}.ttf`);
        const free = new FontFace('Free', await data.arrayBuffer());
        document.fonts.add(await free.load());
        const words = text.split(/\s+/);
        const [a, b] = [width('Office', text), width('Free', text)];
        const same = words.filter(
          (word) => Math.abs(width('Office', word).width - width('Free', word).width) < 0.5,
        );
        rows.push(
          `${office} and ${name}: width ${((b.width / a.width) * 100).toFixed(1)}%, line height ${((b.height / a.height) * 100).toFixed(1)}%, words of the same width ${same.length} of ${words.length}`,
        );
        document.fonts.delete(free);
      }
      document.fonts.delete(own);
    }
    return rows;
  }, PAIRS);
  console.log(rows.join('\n'));
  await context.close();
}
await browser.close();
tool.close();
shell.close();
