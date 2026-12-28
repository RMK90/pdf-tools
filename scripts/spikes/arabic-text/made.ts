import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { chromium, type Browser } from '@playwright/test';
import * as mupdf from 'mupdf';
import { arabicLines, generateArabicPdf, type Broken } from '../../../fixtures/arabic.ts';
import { wordsOf } from '../../../packages/pdf-core/src/text/words.ts';

/**
 * One made file for each way in which Arabic text comes out broken, read by copying from the viewer of
 * Chromium and by "pdf-to-text". Prints each line that is not what a person reads, see
 * docs/studies/arabic-text.md. Usage: node scripts/spikes/arabic-text/made.ts
 */
const isPair = (glyph: string) => Array.from(glyph.normalize('NFKC')).length > 1;
const letters = (glyph: string) => glyph.normalize('NFKC');

const files: readonly (readonly [name: string, mapping: 'letters' | 'presentation', Broken])[] = [
  ['as programs write it now', 'letters', {}],
  [
    'the same, a pair of letters as one sign',
    'letters',
    { maps: (g) => (isPair(g) ? g : letters(g)) },
  ],
  ['shapes instead of letters', 'presentation', {}],
  ['no table', 'letters', { maps: () => undefined }],
  [
    'a wrong letter in the table',
    'letters',
    { maps: (g) => (letters(g) === 'ل' ? 'ي' : letters(g)) },
  ],
  ['a pair that lost its first letter', 'letters', { maps: (g) => letters(g).slice(-1) }],
  ['letters apart', 'letters', { gap: 350 }],
  ['written from the right, letter by letter', 'letters', { isFromRight: true }],
];

/** Runs in the page: the viewer answers messages of the page around it. */
const ASK = `new Promise((resolve) => {
  const viewer = document.querySelector('embed');
  addEventListener('message', ({ data }) => {
    if (data.type === 'getSelectedTextReply') resolve(data.selectedText);
  });
  viewer.postMessage({ type: 'selectAll' });
  setTimeout(() => viewer.postMessage({ type: 'getSelectedText' }), 700);
  setTimeout(() => resolve('(no answer)'), 8000);
})`;

async function copied(browser: Browser, bytes: Uint8Array): Promise<string> {
  const server = createServer((request, response) => {
    const isPdf = request.url === '/a.pdf';
    response.setHeader('content-type', isPdf ? 'application/pdf' : 'text/html');
    response.end(
      isPdf ? bytes : '<embed src="/a.pdf" type="application/pdf" width="900" height="700">',
    );
  }).listen(0);
  const page = await browser.newPage();
  try {
    await page.goto(`http://localhost:${String((server.address() as AddressInfo).port)}/`);
    await page.waitForTimeout(3000);
    return await page.evaluate<string>(ASK);
  } finally {
    await page.close();
    server.close();
  }
}

function ours(bytes: Uint8Array): string {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  const [words = []] = wordsOf(document, () => undefined);
  return words.map(({ text, startsLine }) => `${startsLine ? '\n' : ' '}${text}`).join('');
}

const linesOf = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
const browser = await chromium.launch({ channel: 'chromium' });
const wanted = arabicLines.map(({ source }) => source);
const results = await Promise.all(
  files.map(async ([name, mapping, broken]) => {
    const bytes = Buffer.concat([...generateArabicPdf(arabicLines, mapping, broken)]);
    const readers = { Chromium: await copied(browser, bytes), 'pdf-to-text': ours(bytes) };
    return Object.entries(readers).map(([reader, text]) => {
      const read = linesOf(text);
      const wrong = wanted.filter((line) => !read.includes(line));
      const example = read.find((line) => !wanted.includes(line)) ?? '';
      return `${name} | ${reader} | ${String(wanted.length - wrong.length)} of ${String(wanted.length)} | ${example}`;
    });
  }),
);
await browser.close();
console.log(results.flat().join('\n'));
