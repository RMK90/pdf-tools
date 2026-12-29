import { chromium } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import * as mupdf from 'mupdf';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { wordsOf } from '../../../packages/pdf-core/src/text/words.ts';
import { files } from './paths.mjs';
import { serve } from './server.mjs';

/**
 * How many words of the Office file come out right when the PDF is read: copied in the viewer of
 * Chromium, and by our own "pdf-to-text". Method of docs/studies/arabic-text.md.
 * Usage: node scripts/spikes/office/words.mjs [folder of "out" ...]
 */
const folders = process.argv.slice(2);
const ENGINES =
  folders.length > 0
    ? folders
    : [
        'zeta-chromium',
        'matbee-chromium',
        'matbee-local',
        'matbee-mapped',
        'x2t-editor-chromium',
        'ream-chromium',
      ];
const NAMES = ['two-pages.docx', 'arabic.docx', 'slides.pptx'];

const words = (text) =>
  text
    .normalize('NFKC')
    // Direction marks, stretching signs and vowel marks do not count.
    .replace(/[\u0640\u00ad\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\u064b-\u0652\u0670]/g, '')
    .match(/[\p{L}\p{N}]+(?:[.,:/][\p{N}]+)*/gu) ?? [];
function source(name) {
  const parts = unzipSync(readFileSync(path.join(files, 'made', name)));
  return Object.entries(parts)
    .filter(([part]) => /(document|slide\d+)\.xml$/.test(part))
    .map(([, bytes]) =>
      strFromU8(bytes)
        .replace(/<\/(w|a):p>/g, '\n')
        .replace(/<[^>]*>/g, ''),
    )
    .join('\n');
}
const ASK = `new Promise((resolve) => {
  const viewer = document.querySelector('embed');
  addEventListener('message', ({ data }) => data.type === 'getSelectedTextReply' && resolve(data.selectedText));
  viewer.postMessage({ type: 'selectAll' });
  setTimeout(() => viewer.postMessage({ type: 'getSelectedText' }), 700);
  setTimeout(() => resolve(''), 8000);
})`;
const browser = await chromium.launch({ channel: 'chromium' });
const viewer = await serve({
  mounts: { '/out/': path.join(files, 'out') },
  pages: Object.fromEntries(
    ENGINES.flatMap((engine) =>
      NAMES.map((name) => [
        `/${engine}/${name}`,
        `<embed src="/out/${engine}/${name}.pdf" type="application/pdf" width="900" height="700">`,
      ]),
    ),
  ),
  headers: (url) => (url.pathname.endsWith('.pdf') ? { 'content-type': 'application/pdf' } : {}),
});
for (const engine of ENGINES) {
  for (const name of NAMES) {
    const file = path.join(files, 'out', engine, `${name}.pdf`);
    if (!existsSync(file)) continue;
    const page = await browser.newPage();
    await page.goto(`${viewer.origin}/${engine}/${name}`);
    await page.waitForTimeout(2500);
    const copied = await page.evaluate(ASK);
    await page.close();
    const document = mupdf.Document.openDocument(readFileSync(file), 'application/pdf');
    const ours = Array.from(
      wordsOf(document, () => undefined),
      (each) => each.map(({ text }) => text).join(' '),
    ).join(' ');
    const wanted = words(source(name));
    const result = [copied, ours].map((text) => {
      const have = new Map();
      for (const word of words(text)) have.set(word, (have.get(word) ?? 0) + 1);
      const missing = wanted.filter((word) => {
        const count = have.get(word) ?? 0;
        have.set(word, count - 1);
        return count <= 0;
      });
      return `${wanted.length - missing.length} of ${wanted.length}${missing.length > 0 ? ` (missing ${[...new Set(missing)].slice(0, 6).join(' ')})` : ''}`;
    });
    console.log(`${engine} | ${name} | Chromium ${result[0]} | pdf-to-text ${result[1]}`);
  }
}
await browser.close();
viewer.close();
