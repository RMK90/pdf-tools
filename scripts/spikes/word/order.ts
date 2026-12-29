import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { lettersOf } from '../../../packages/pdf-core/src/text/letters.ts';
import { readPages, textOf } from '../../../packages/reading/src/index.ts';
import { textOfBlock } from './blocks.ts';
import { arabic, english } from './content.ts';
import { readDocx } from './docx-read.ts';
import { writeDocx } from './docx-write.ts';
import { publicFiles, spikeFiles } from './files.ts';
import { partsOf } from './page.ts';
import { planPages } from './plan.ts';
import { numbersIn, rightNumbers } from '../../public-files/arabic-words.ts';
import { inOrder, rightWords, wordsIn } from './score.ts';

/**
 * Two questions beside the yardstick. How does the reader of "pdf-to-text" order the two columns of the
 * made files? And what does the prototype read from the nine Arabic pages once S37's prototype has
 * repaired their tables? Usage: node scripts/spikes/word/order.ts
 */
const open = (file: string) => mupdf.Document.openDocument(readFileSync(file), 'application/pdf');
const show = (name: string, known: string, given: string) => {
  const [wanted, found] = [wordsIn(known), wordsIn(given)];
  console.log(
    `${name}: ${String(rightWords(wanted, found))} of ${String(wanted.length)} words, ${String(inOrder(wanted, found))} in order, ${String(rightNumbers(numbersIn(known), given).right)} of ${String(numbersIn(known).length)} numbers and signs`,
  );
};

for (const [name, content] of [
  ['made-ar', arabic],
  ['made-en', english],
] as const) {
  const known = (content[1]?.blocks ?? []).map(textOfBlock).join(' ');
  const document = open(path.join(spikeFiles, 'made', `${name}.pdf`));
  const [page] = readPages([lettersOf(document.loadPage(1))]);
  show(`${name}, page 2, reader of pdf-to-text`, known, page === undefined ? '' : textOf(page));
  const plans = planPages([partsOf(document, 2)], 'places');
  show(
    `${name}, page 2, prototype`,
    known,
    plans.flatMap(({ blocks }) => blocks.map(textOfBlock)).join(' '),
  );
}

const study = path.join(publicFiles, '../arabic-check/s37');
if (existsSync(study)) {
  const paragraphs = JSON.parse(readFileSync(path.join(study, 'ref.json'), 'utf8')) as Record<
    string,
    [string, number]
  >;
  for (const [name, [known]] of Object.entries(paragraphs)) {
    const [plan] = planPages([partsOf(open(path.join(study, 'ar', `${name}.fix.pdf`)), 1)]);
    const read = readDocx(writeDocx(plan?.sections ?? []));
    show(`${name}, repaired`, known, read.map(textOfBlock).join(' '));
  }
}
