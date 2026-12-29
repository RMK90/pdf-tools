import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { lettersOf, namedLettersOf } from '../../packages/pdf-core/src/text/letters.ts';

/**
 * How long the letters of a page take with labels for copying and without (docs/tools/pdf-to-text.md).
 * Labels are looked for only on pages with signs that no table names, so only these are
 * timed, all together and the one that takes the longest more, in ms. Run it alone. It takes under a minute.
 *
 *   node scripts/public-files/labels-time.ts [part of a name]
 */
const folder = process.env.PUBLIC_FILES ?? path.resolve(import.meta.dirname, '../../public-files');
const [part = ''] = process.argv.slice(2);
/** Of each file, at most, spread over it. */
const MOST_PAGES = 40;
const UNKNOWN = /[\uFFFD\uE000-\uF8FF]/;

const timed = (work: () => unknown) => {
  const start = performance.now();
  work();
  return performance.now() - start;
};
const sum = (all: readonly number[]) => all.reduce((one, other) => one + other, 0);

console.log(
  '| File | Pages | Without | With | Slowest page more |\n| --- | --- | --- | --- | --- |',
);
for (const name of readdirSync(folder).filter(
  (own) => own.endsWith('.pdf') && own.includes(part),
)) {
  const document = mupdf.Document.openDocument(
    new Uint8Array(readFileSync(path.join(folder, name))),
    'application/pdf',
  ).asPDF();
  if (document === null) continue;
  const step = Math.max(1, Math.floor(document.countPages() / MOST_PAGES));
  const [without, withThem]: [number[], number[]] = [[], []];
  for (let at = 0; at < document.countPages(); at += step) {
    const page = document.loadPage(at) as mupdf.PDFPage;
    // The first reading loads the fonts, and is not timed.
    if (lettersOf(page).some(({ text }) => UNKNOWN.test(text))) {
      without.push(timed(() => lettersOf(page)));
      withThem.push(timed(() => namedLettersOf(mupdf, page)));
    }
    page.destroy();
  }
  document.destroy();
  if (without.length === 0) continue;
  const more = Math.max(...withThem.map((own, at) => own - (without[at] ?? 0)));
  const cells = [
    without.length,
    sum(without).toFixed(0),
    sum(withThem).toFixed(0),
    more.toFixed(1),
  ];
  console.log(`| ${name.slice(0, 40)} | ${cells.map(String).join(' | ')} |`);
}
