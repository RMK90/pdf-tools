import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chosen, references, results } from './pages.mjs';
import { numbersIn, rightNumbers } from '../../public-files/arabic-words.ts';
import { scorePage } from './score.ts';

/**
 * The tables of the study from the kept results: wrong letters and missing words in per cent.
 *
 *   node scripts/spikes/ocr/table.mjs [--by=sum|page] [--engines=a,b] [--numbers] [filters of pages.mjs]
 *
 * "sum" adds up all pages of a set for every size and state, "page" shows each page.
 */
const asked = (name) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3);
const engines = asked('engines')?.split(',') ?? readdirSync(results);

const references_ = new Map();
const referenceOf = (key) => {
  if (!references_.has(key))
    references_.set(key, JSON.parse(readFileSync(path.join(references, `${key}.json`), 'utf8')));
  return references_.get(key);
};

/** Comparing takes a few seconds for all pages, so a score is kept beside its result. */
function scoreOf(engine, { id, page }) {
  const file = path.join(results, engine, `${id}.json`);
  if (!existsSync(file)) return undefined;
  const result = JSON.parse(readFileSync(file, 'utf8'));
  if (result.score === undefined || process.argv.includes('--again')) {
    const { lines, paragraph } = referenceOf(page.key);
    result.score = scorePage(lines, result.text);
    if (paragraph !== undefined) {
      const signs = numbersIn(paragraph);
      const signsMissing = signs.length - rightNumbers(signs, result.text).right;
      result.paragraph = {
        ...scorePage([paragraph], result.text),
        signs: signs.length,
        signsMissing,
      };
    }
    writeFileSync(file, JSON.stringify(result));
  }
  return result;
}

const add = (scores) => {
  const sum = {};
  for (const score of scores)
    for (const [key, value] of Object.entries(score)) sum[key] = (sum[key] ?? 0) + value;
  return sum;
};
const share = (part, all) => (all ? ((100 * part) / all).toFixed(1) : '-');
const cells = (sum, paragraph) => [
  share(sum.letterErrors, sum.letters),
  share(sum.inOrderErrors, sum.letters),
  share(sum.wordsMissing, sum.words),
  share(sum.wordsExtra, sum.words),
  share(sum.numbersMissing, sum.numbers),
  ...(paragraph
    ? [
        share(paragraph.wordsMissing, paragraph.words),
        `${paragraph.signsMissing} of ${paragraph.signs}`,
      ]
    : ['', '']),
];

const isByPage = asked('by') === 'page';
console.log(
  '| Pictures | Engine | n | Letters | in order | Words missing | Words extra | Numbers | Paragraph words | its numbers and signs |',
);
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
const groups = Map.groupBy(chosen(), ({ page, dpi, state }) =>
  [isByPage ? page.key : page.set, dpi, state].join(' '),
);
for (const [name, pictures] of groups) {
  for (const engine of engines) {
    const read = pictures.map((one) => scoreOf(engine, one)).filter(Boolean);
    if (read.length === 0) continue;
    const paragraphs = read.map(({ paragraph }) => paragraph).filter(Boolean);
    const row = cells(
      add(read.map(({ score }) => score)),
      paragraphs.length ? add(paragraphs) : undefined,
    );
    const count =
      read.length === pictures.length ? read.length : `${read.length} of ${pictures.length}`;
    console.log(`| ${[name, engine, count, ...row].join(' | ')} |`);
  }
}
