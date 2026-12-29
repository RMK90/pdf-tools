import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { readPages, textOf } from '../../../packages/reading/src/index.ts';
import { textOfBlock, type Block } from './blocks.ts';
import { arabic, english } from './content.ts';
import { readDocx } from './docx-read.ts';
import { publicFiles, samples, spikeFiles, type Sample } from './files.ts';
import { repairInMemory, type Kept } from './reader.ts';
import { asSpikeBlocks } from './product-blocks.ts';
import { partsOf } from './page.ts';
import { numbersIn, rightNumbers } from '../../public-files/arabic-words.ts';
import {
  inOrder,
  rightWords,
  scoreStructure,
  wordsIn,
  type Structure,
  type Wanted,
} from './score.ts';
import truths from './truth.json' with { type: 'json' };

/**
 * Holds what MuPDF gives, what its writer writes and what our prototype writes against the 20 files.
 * Usage, after made.ts, mupdf-docx.py and convert.ts: node scripts/spikes/word/yardstick.ts [--files]
 */
type Place = [number, number, number, number];
interface Truth {
  readonly kind: string;
  readonly box: number[];
  readonly columns?: number;
  readonly rows?: number[];
}

/** The truth of a public page is places alone, so that no text of it is kept here. */
function wantedOf(sample: Sample, document: mupdf.Document): Wanted[] {
  if (sample.name.startsWith('made')) return wantedOfMade(sample);
  return sample.pages.flatMap((page) => {
    const { letters } = partsOf(document, page);
    const all = (truths as unknown as Record<string, Truth[]>)[`${sample.name}-${String(page)}`];
    return (all ?? []).map(({ kind, box, columns, rows }): Wanted => {
      const [left, top, right, bottom] = box as Place;
      // The box is that of a line, and the letters of the lines around it reach into it.
      const inside = letters.filter((letter) => {
        const [x, y] = [(letter.left + letter.right) / 2, (letter.top + letter.bottom) / 2];
        const slack = kind === 'table' ? 0 : (bottom - top) * 0.25;
        return (
          x > left - 2 &&
          x < right + 2 &&
          y > top + slack &&
          y < bottom - slack &&
          letter.size < 150
        );
      });
      const line = readPages([inside]).map(textOf).join(' ').replace(/\s+/g, ' ');
      return {
        kind: kind as Wanted['kind'],
        line,
        isRtl:
          sample.isArabic && !/^[\p{Script=Latin}\P{L}]*$/u.test(line.replaceAll('\uFFFD', 'ا')),
        ...(columns === undefined ? {} : { columns }),
        ...(rows === undefined ? {} : { rows: rows as [number, number] }),
      };
    });
  });
}

const blocksOfMade = ({ isArabic }: Sample) =>
  (isArabic ? arabic : english).flatMap(({ blocks }) => blocks);

function wantedOfMade(sample: Sample): Wanted[] {
  return blocksOfMade(sample).map((block): Wanted => {
    const { kind, isRtl } = block;
    const text = textOfBlock(block);
    if (block.kind !== 'table') return { kind, isRtl, line: text.split(' ').slice(0, 7).join(' ') };
    return { kind, isRtl, line: text, columns: 3, rows: [4, 4] };
  });
}

interface JsonBlock {
  readonly type: string;
  readonly std?: string;
  readonly contents?: readonly JsonBlock[];
  readonly lines?: readonly { readonly text: string }[];
}

/** What a set of options makes of a page, taken as it is: a block of text is a paragraph. */
function blocksOfMupdf(document: mupdf.Document, page: number, options: string): Block[] {
  const text = document
    .loadPage(page - 1)
    .toStructuredText(['preserve-whitespace', options].filter(Boolean).join(','));
  const { blocks } = JSON.parse(text.asJSON()) as { blocks: readonly JsonBlock[] };
  text.destroy();
  const textIn = (block: JsonBlock): string =>
    block.type === 'text'
      ? (block.lines ?? []).map((line) => line.text).join(' ')
      : (block.contents ?? []).map(textIn).join(' ');
  const rowsIn = (block: JsonBlock): JsonBlock[] =>
    (block.contents ?? []).flatMap((own) => (own.std === 'TR' ? [own] : rowsIn(own)));
  const visit = (block: JsonBlock): Block[] => {
    const says = (kind: 'paragraph' | 'heading' | 'item'): Block[] => [
      { kind, isRtl: false, runs: [{ text: textIn(block) }] },
    ];
    const kind = block.std ?? '';
    if (block.type === 'text' || kind === 'P') return says('paragraph');
    if (/^(?:H\d?|Title)$/.test(kind)) return says('heading');
    if (kind === 'LI') return says('item');
    if (kind === 'Table')
      return [
        {
          kind: 'table',
          isRtl: false,
          rows: rowsIn(block).map((row) =>
            (row.contents ?? []).filter(({ type }) => type === 'structure').map(textIn),
          ),
        },
      ];
    return (block.contents ?? []).flatMap(visit);
  };
  return blocks.flatMap(visit);
}

const mupdfSets: Readonly<Record<string, string>> = {
  'text, no options': '',
  'text, paragraph-break': 'paragraph-break',
  'text, segment': 'segment',
  'text, segment and paragraph-break': 'segment,paragraph-break',
  'text, all three with table-hunt': 'segment,paragraph-break,table-hunt',
  'text, structured': 'structured',
};
const folders: Readonly<Record<string, string>> = {
  'MuPDF .docx': 'mupdf',
  'MuPDF .docx, analyse': 'mupdf-analyse',
  'ours, places alone': 'ours-places',
  'ours, tags first': 'ours-tags',
  'Reamkit, places alone': 'reamkit-places',
  'Reamkit, tags first': 'reamkit-tags',
};

const add = (all: readonly Structure[]): Structure =>
  Object.fromEntries(
    Object.keys(all[0] ?? {}).map((key) => [
      key,
      all.reduce((sum, own) => sum + own[key as keyof Structure], 0),
    ]),
  ) as unknown as Structure;

const show = (name: string, one: Structure) =>
  [
    name,
    `${String(one.found)} of ${String(one.wanted)}`,
    one.extra,
    `${String(one.pairsInOrder)} of ${String(one.pairs)}`,
    `${String(one.headings)} of ${String(one.headingsWanted)} (+${String(one.wrongHeadings)})`,
    `${String(one.items)} of ${String(one.itemsWanted)}`,
    `${String(one.tables)} of ${String(one.tablesWanted)}, ${String(one.tablesRight)} right (+${String(one.wrongTables)})`,
    `${String(one.directions)} of ${String(one.directionsWanted)}`,
  ].join(' | ');

const open = (file: string) => mupdf.Document.openDocument(readFileSync(file), 'application/pdf');
const documents = new Map(samples.map((sample) => [sample, open(sample.file)]));
const truth = new Map(
  [...documents].map(([sample, document]) => [sample, wantedOf(sample, document)]),
);
/** The truth is places, read with the letters of the file. The product repairs those first. */
const truthRepaired = new Map(
  samples.map((sample) => {
    const document = open(sample.file);
    const pdf = document.asPDF();
    if (pdf !== null) repairInMemory(pdf);
    return [sample, wantedOf(sample, document)];
  }),
);

const docx = (folder: string, name: string) =>
  readDocx(readFileSync(path.join(spikeFiles, 'out', folder, `${name}.docx`)));
/** What the reader of the product found, if "reader.ts" kept it in the folder that PDF_TOOLS_BLOCKS names. */
const kept = process.env['PDF_TOOLS_BLOCKS'];
const PRODUCT = 'ours, the reader of the product';
const readerSystems: [string, (sample: Sample) => Block[]][] =
  kept === undefined
    ? []
    : [
        [
          PRODUCT,
          ({ file, pages }) => {
            const { pages: all } = JSON.parse(
              readFileSync(path.join(kept, `${path.basename(file)}.json`), 'utf8'),
            ) as Kept;
            return pages.flatMap((page) => {
              const own = all[page - 1];
              return own === undefined ? [] : asSpikeBlocks(own);
            });
          },
        ],
      ];
const systems: [string, (sample: Sample) => Block[]][] = [
  ...Object.entries(mupdfSets).map(([name, options]): [string, (sample: Sample) => Block[]] => [
    name,
    (sample) =>
      sample.pages.flatMap((page) =>
        blocksOfMupdf(documents.get(sample) as mupdf.Document, page, options),
      ),
  ]),
  // Kept from earlier trials, on this computer alone. One that is gone is left out.
  ...Object.entries(folders)
    .filter(([, folder]) => existsSync(path.join(spikeFiles, 'out', folder)))
    .map(([name, folder]): [string, (sample: Sample) => Block[]] => [
      name,
      ({ name: file }) => docx(folder, file),
    ]),
  ...readerSystems,
];

console.log('beginnings | extra | order | headings | items | tables | direction');
for (const isArabic of [true, false]) {
  console.log(isArabic ? '\nTen Arabic files' : '\nTen others');
  for (const [name, read] of systems) {
    const own = samples
      .filter((sample) => sample.isArabic === isArabic)
      .map((sample) => ({
        sample,
        one: scoreStructure(
          (name === PRODUCT ? truthRepaired : truth).get(sample) ?? [],
          read(sample),
        ),
      }));
    console.log(show(name, add(own.map(({ one }) => one))));
    if (process.argv.includes('--files') && /^(?:ours|Reamkit)/.test(name))
      for (const { sample, one } of own) console.log(show(`    ${sample.name}`, one));
  }
}

/** Words of the made files, whose whole text is known, and of S37's paragraphs of the nine others. */
console.log('\nWords right, and words right in their order, in per cent');
const references = path.join(publicFiles, '../arabic-check/s37/ref.json');
const paragraphs = existsSync(references)
  ? (JSON.parse(readFileSync(references, 'utf8')) as Record<string, [string, number]>)
  : {};
const percent = (part: number, all: number) => String(Math.round((100 * part) / Math.max(all, 1)));
for (const [name, read] of systems.filter(([own]) => !/segment|break/.test(own))) {
  const cells = samples.flatMap((sample) => {
    const known = sample.name.startsWith('made')
      ? blocksOfMade(sample).map(textOfBlock).join(' ')
      : paragraphs[sample.name]?.[0];
    if (known === undefined) return [];
    const wanted = wordsIn(known);
    const text = read(sample).map(textOfBlock).join(' ');
    const given = wordsIn(text);
    const numbers = numbersIn(known);
    return [
      `${sample.name} ${percent(rightWords(wanted, given), wanted.length)}/${percent(inOrder(wanted, given), wanted.length)}, numbers ${String(rightNumbers(numbers, text).right)} of ${String(numbers.length)}`,
    ];
  });
  console.log(`${name}: ${cells.join('; ')}`);
}
