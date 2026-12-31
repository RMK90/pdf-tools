import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type {
  Block,
  Cell,
  DocumentBlocks,
  Paragraph,
  Run,
} from '../../../packages/reading/src/index.ts';
import { readPagesOf } from '../../../packages/pdf-core/src/docx/index.ts';
import { writeDocx } from '../../../packages/pdf-core/src/docx/write/write.ts';
import { A4 } from './pages.ts';
import { COLUMNS, samples, wordsOf, type Sample } from './samples.ts';

/**
 * The same documents as Word files, through the contract that PDF to Word uses, to see whether a builder
 * could give both: node scripts/spikes/builder/to-word.ts <folder>
 */
const folder = process.argv[2];
if (folder === undefined) throw new Error('Name a folder for the files');
mkdirSync(folder, { recursive: true });

function blocksOf({ direction, from, to, title, before, head, rows, after }: Sample): Block[] {
  const run = (text: string, isBold: boolean, size: number): Run => ({
    text,
    direction,
    size,
    isBold,
    isItalic: false,
    colour: '000000',
  });
  const paragraph = (text: string, isBold = false): Paragraph => ({
    kind: 'paragraph',
    direction,
    align: 'start',
    runs: [run(text, isBold, 11)],
  });
  const cell = (text: string, isHead: boolean): Cell => ({
    columnSpan: 1,
    rowSpan: 1,
    blocks: [paragraph(text, isHead)],
  });
  const table: Block[] =
    head === undefined || rows === undefined
      ? []
      : [
          {
            kind: 'table',
            direction,
            columns: COLUMNS,
            headRows: 1,
            rows: [
              head.map((text) => cell(text, true)),
              ...rows.map((one) => one.map((text) => cell(text, false))),
            ],
          },
        ];
  return [
    ...from.map((text) => paragraph(text, true)),
    ...to.map((text) => paragraph(text)),
    { kind: 'heading', level: 1, direction, align: 'start', runs: [run(title, true, 16)] },
    ...before.map((text) => paragraph(text)),
    ...table,
    ...after.map((text) => paragraph(text)),
  ];
}

for (const sample of samples) {
  const document: DocumentBlocks = {
    pages: [
      {
        page: 0,
        width: A4[0],
        height: A4[1],
        source: 'places',
        sections: [{ columns: 1, direction: sample.direction, blocks: blocksOf(sample) }],
        leftOut: [],
        notes: [],
      },
    ],
    pictures: new Map(),
  };
  const file = writeDocx(document);
  writeFileSync(path.join(folder, `${sample.name}.docx`), file);
  const read = [...readPagesOf(file).values()].flat().flatMap(({ text }) => text.split(/\s+/));
  const missing = wordsOf(sample).filter((word) => !read.includes(word));
  console.log(
    `${sample.name}.docx: ${String(file.length)} bytes, words that are not in it: ${String(missing.length)}`,
  );
}
