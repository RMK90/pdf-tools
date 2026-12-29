import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import * as mupdf from 'mupdf';
import { fontFiles } from '../../packages/pdf-core/src/text/font-files.ts';
import { lettersOf } from '../../packages/pdf-core/src/text/letters.ts';
import { documents, truthOf } from '../../scripts/competitor/documents.ts';
import { otherLanguages, unseenTexts, type ReadingText } from './texts.ts';

/**
 * Writes down where Chromium puts the letters of made-up texts when it prints them, for the tests of
 * packages/reading: node fixtures/reading/capture.ts [set]. The fonts are those of Windows, so CI cannot make
 * these files. They hold places and letters only, no PDF and nothing of a font.
 */
const FOLDER = new URL('../../packages/reading/test/evidence/', import.meta.url);
const ownFont = readFileSync(fontFiles.arabic).toString('base64');
const families = ['Arial', 'Tahoma', 'Times New Roman', 'Segoe UI'];
const browser = await chromium.launch();

const signs: Readonly<Record<string, string>> = { '#': 'h3', '/': 'i' };
/** "# " begins a heading, "/ " a paragraph in italics. Fonts without any are slanted by the page. */
const inColumn = (text: string) => {
  const tag = signs[text.charAt(0)];
  return tag === undefined ? `<p>${text}</p>` : `<p><${tag}>${text.slice(2)}</${tag}></p>`;
};
const plain = (texts: readonly string[]) => texts.map((text) => text.replace(/^[#/] /, ''));
const withoutSigns = (own: ReadingText): ReadingText => ({
  ...own,
  blocks: own.blocks.map((block) =>
    block.type === 'columns'
      ? { ...block, columns: [plain(block.columns[0]), plain(block.columns[1])] }
      : block,
  ),
});

async function print({ blocks, direction }: ReadingText, family: string): Promise<Uint8Array> {
  const dir = (text: string) => (/^[^A-Za-z]*\p{Script=Arabic}/u.test(text) ? 'rtl' : 'ltr');
  const paragraph = (tag: string, text: string) => `<${tag} dir="${dir(text)}">${text}</${tag}>`;
  const body = blocks.map((block) => {
    if (block.type === 'heading') return paragraph('h2', block.text);
    if (block.type === 'text') return paragraph('p', block.text);
    if (block.type === 'table') {
      const rows = block.rows.map((row) => row.map((cell) => `<td>${cell}</td>`).join(''));
      return `<table>${rows.map((row) => `<tr>${row}</tr>`).join('')}</table>`;
    }
    const sides = block.columns.map((side) => side.map(inColumn).join(''));
    return `<div class="c">${sides.map((side) => `<div>${side}</div>`).join('')}</div>`;
  });
  const page = await browser.newPage();
  await page.setContent(
    `<html dir="${direction}"><style>
     @font-face { font-family: Own; src: url(data:font/ttf;base64,${ownFont}) }
     body { font: 13pt ${family} } .c { display: flex; gap: 32px } .c div { flex: 1 }
     td { border: 1px solid; padding: 6px 12px; width: 25% } table { width: 100% }
     </style>${body.join('')}</html>`,
  );
  await page.evaluate('document.fonts.ready');
  const file = new Uint8Array(await page.pdf({ format: 'A4' }));
  await page.close();
  return file;
}

const short = (value: number) => Math.round(value * 100);

/** Each letter as text, left, right, baseline, size and whether a run begins with it. */
async function captured(name: string, own: ReadingText, family: string) {
  const page = mupdf.Document.openDocument(await print(own, family), 'application/pdf').loadPage(0);
  const letters = lettersOf(page).map(({ text, left, right, baseline, size, isFirst }) => [
    text,
    short(left),
    short(right),
    short(baseline),
    short(size),
    isFirst ? 1 : 0,
  ]);
  return { name, truth: truthOf(withoutSigns(own)), letters };
}

const sets = {
  'chromium-own-font': documents
    .filter(({ scan }) => scan === undefined)
    .map((own) => () => captured(own.about, own, 'Own, "Noto Sans", Arial')),
  ...Object.fromEntries(
    (['first', 'second', 'third'] as const).map((set) => [
      `unseen-${set}`,
      families.flatMap((family) =>
        unseenTexts[set].map(
          (own, at) => () => captured(`${family}, text ${String(at + 1)}`, own, `"${family}"`),
        ),
      ),
    ]),
  ),
  'other-languages': families.flatMap((family) =>
    (['fa', 'ur'] as const).map(
      (language) => () =>
        captured(`${family}, ${language}`, otherLanguages[language], `"${family}"`),
    ),
  ),
};
const only = process.argv[2];
for (const [name, makers] of Object.entries(sets)) {
  if (only !== undefined && name !== only) continue;
  const all = await Promise.all(makers.map((make) => make()));
  const lines = all.map((one) => JSON.stringify(one));
  writeFileSync(new URL(`${name}.json`, FOLDER), `[\n${lines.join(',\n')}\n]\n`);
  console.log(name, all.length);
}
await browser.close();
