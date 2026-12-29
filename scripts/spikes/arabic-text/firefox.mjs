/**
 * What pdf.js, the reader of Firefox, makes of the first page of each file. Prints one JSON list. For
 * tests only: nothing of it is in the site. Once before, in this folder:
 *
 *   npm install --ignore-scripts --omit=optional
 */
import { readFileSync } from 'node:fs';
import { getDocument, normalizeUnicode, VerbosityLevel } from 'pdfjs-dist/legacy/build/pdf.mjs';

/** As Firefox copies: its pieces of text one after another, with shapes turned back to letters. */
async function textOf(file) {
  const task = getDocument({
    data: new Uint8Array(readFileSync(file)),
    verbosity: VerbosityLevel.ERRORS,
    useSystemFonts: false,
    isEvalSupported: false,
  });
  try {
    const page = await (await task.promise).getPage(1);
    const { items } = await page.getTextContent();
    const text = items.map(({ str = '', hasEOL = false }) => str + (hasEOL ? '\n' : '')).join('');
    return normalizeUnicode(text);
  } finally {
    await task.destroy();
  }
}

const texts = [];
for (const file of process.argv.slice(2)) texts.push(await textOf(file));
console.log(JSON.stringify(texts));
