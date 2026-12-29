import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { wordsOf } from '../../../packages/pdf-core/src/text/words.ts';
import { madeText } from './made.mjs';
import { openDocument, openPage, pages, references, s37, spike } from './pages.mjs';
import { scorePage, tidy } from './score.ts';

/**
 * Writes down what stands on each page, line by line, and says how good that reference is.
 *  - Arabic public files: the text of the repaired page of S37, from "pdf-to-text" or Xpdf, whichever
 *    has more words of the paragraph that was read from the picture.
 *  - Made pages: the text itself. Others: the text of the file. Scans: a paragraph read from the picture,
 *    in spike-files/ocr/scans.json.
 * Usage: node scripts/spikes/ocr/refs.mjs
 */
const paragraphs = JSON.parse(readFileSync(`${s37}/ref.json`, 'utf8'));
const scans = existsSync(`${spike}/scans.json`)
  ? JSON.parse(readFileSync(`${spike}/scans.json`, 'utf8'))
  : {};
const linesOf = (text) =>
  text
    // Xpdf puts lines of one paragraph on one line, each between direction marks.
    .split(/[\r\n\f\t]+|\u202C\s+(?=\u202B)/)
    .map((line) => line.replaceAll(/ +(?=[\u064B-\u0652])/g, '').trim())
    .filter((line) => tidy(line) !== '');

/** Signs that no font names, read from the picture. Large letters behind the text of WIPO 450. */
const byHand = {
  WHA75: (line) => line.replaceAll(/�(?=حلول|ش)/g, 'ب').replaceAll('�', 'ي'),
  constitution: (line) =>
    line
      .replace('ا�خلال', 'الإخلال')
      .replace('المسم�اة', 'المسماة')
      .replace(/\)�/, ')')
      .replaceAll('�', 'لأ'),
  'pub-450': (line) =>
    /^[\u202A-\u202C]*[اءت][\u202A-\u202C]*$/.test(line) ? '' : line.replace(/ا ت$/, ''),
};

/** Lines of "pdf-to-text". Beside a wide gap another column or cell begins, which is a line of its own. */
function ownLines(page) {
  const [, , width, height] = openPage(page).getBounds();
  const words = wordsOf(openDocument(page), () => undefined)[page.page] ?? [];
  let text = '';
  for (const [at, word] of words.entries()) {
    const [one, two] = [words[at - 1]?.box ?? word.box, word.box].sort((a, b) => a.x - b.x);
    const isApart = (two.x - one.x - one.width) * width > 0.9 * word.box.height * height;
    text += `${word.startsLine || isApart ? '\n' : ' '}${word.text}`;
  }
  return linesOf(text);
}

mkdirSync(references, { recursive: true });
const right = ({ words, wordsMissing }) => (100 * (words - wordsMissing)) / words;
for (const page of pages) {
  const paragraph = page.set === 'arabic' ? paragraphs[page.key][0] : undefined;
  let [lines, source, quality] = [[], 'its own text', undefined];
  if (page.set === 'made') lines = madeText;
  else if (page.set === 'scans') [lines, source] = [scans[page.key] ?? [], 'read from the picture'];
  else if (paragraph === undefined) lines = ownLines(page);
  else {
    const xpdf = linesOf(readFileSync(`${s37}/ar/${page.key}.oneform.poppler.txt`, 'utf8'));
    const both = [
      ['pdf-to-text', ownLines(page)],
      ['Xpdf', xpdf],
    ].map(([name, read]) => ({
      name,
      read,
      right: right(scorePage([paragraph], read.join('\n'))),
    }));
    const best = both[1].right > both[0].right ? both[1] : both[0];
    [lines, source, quality] = [best.read, best.name, both.map((one) => Math.round(one.right))];
  }
  lines = lines.map(byHand[page.key] ?? String).filter(Boolean);
  if (paragraph !== undefined)
    quality.push(Math.round(right(scorePage([paragraph], lines.join('\n')))));
  writeFileSync(
    path.join(references, `${page.key}.json`),
    JSON.stringify({ lines, paragraph, source, quality }),
  );
  const { letters, words, numbers } = scorePage(lines, '');
  console.log([page.key, lines.length, letters, words, numbers, source, quality ?? ''].join(' | '));
}
