import { checkDocx, writeDocx } from '../../../packages/pdf-core/src/docx/index.ts';
import { arabicDocument, englishDocument } from '../../../packages/pdf-core/src/docx/made.ts';
import { textOfBlock, type DocumentBlocks } from '../../../packages/reading/src/index.ts';

/**
 * How long the writer of Word files and its check take for 10, 100 and 500 pages: the middle of five runs.
 * To run alone, with nothing else at work. Usage: node scripts/spikes/word/time-docx.ts
 */
const own = [...arabicDocument.pages, ...englishDocument.pages].filter(
  ({ sections }) => sections.length > 0,
);
const pictures = new Map([...arabicDocument.pictures, ...englishDocument.pictures]);
const middle = (times: readonly number[]) =>
  Math.round(times.toSorted((a, b) => a - b)[Math.floor(times.length / 2)] ?? 0);

for (const count of [10, 100, 500]) {
  const pages = Array.from({ length: count }, (_, page) => own[page % own.length]).flatMap(
    (given, page) => (given === undefined ? [] : [{ ...given, page }]),
  );
  const document: DocumentBlocks = { pages, pictures };
  const texts = pages.map(({ sections, leftOut }) => ({
    text: [
      ...leftOut.map(({ text }) => text),
      ...sections.flatMap(({ blocks }) => blocks.map(textOfBlock)),
    ].join('\n'),
    leftOut,
  }));
  const [writing, checking]: [number[], number[]] = [[], []];
  let [size, named] = [0, 0];
  for (let run = 0; run < 5; run++) {
    const start = performance.now();
    const bytes = writeDocx(document);
    const written = performance.now();
    named = checkDocx(bytes, texts).length;
    writing.push(written - start);
    checking.push(performance.now() - written);
    size = bytes.length;
  }
  console.log(
    `${String(count)} pages: write ${String(middle(writing))} ms, check ${String(middle(checking))} ms, ${String(Math.round(size / 1024))} KB, ${String(named)} pages named`,
  );
}
