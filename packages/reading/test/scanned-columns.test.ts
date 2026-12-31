import { describe, expect, test } from 'vitest';
import type { Cluster } from '../src/clusters.ts';
import { textOf } from '../src/layout/figures.ts';
import { tablesInColumns } from '../src/layout/scanned-columns.ts';
import {
  partsOfRecognised,
  readBlocks,
  scannedTables,
  textOfBlock,
  type PageParts,
  type RecognisedLine,
  type Table,
} from '../src/index.ts';

/** Tables without lines on scanned pages (docs/tools/scan-to-excel.md, "Without lines"). */
type Written = readonly [text: string, left: number, baseline: number];

function line([text, left, baseline]: Written): RecognisedLine {
  let along = left;
  const words = text.split(' ').map((word) => {
    const from = along;
    along += word.length * 5 + 4;
    return {
      ...{ text: word, direction: 'ltr' as const, confidence: 0.9 },
      box: [from, baseline - 7, from + word.length * 5, baseline + 1] as const,
    };
  });
  return {
    ...{ baseline, direction: 'ltr', words },
    box: [left, baseline - 7, along - 4, baseline + 1],
  };
}

function tablesOf(written: readonly Written[]): string[][][] {
  const page = {
    ...{ page: 0, width: 500, height: 700, slant: 0, direction: 'ltr' as const, unread: 0 },
    ...{ lines: written.map(line), drawnLines: [] },
  };
  const parts = partsOfRecognised([page], scannedTables);
  return readBlocks([parts.get(0) as PageParts], new Map())
    .pages.flatMap(({ sections }) =>
      sections.flatMap(({ blocks }) =>
        blocks.filter((block): block is Table => block.kind === 'table'),
      ),
    )
    .map(({ rows }) =>
      rows.map((cells) => cells.map(({ blocks }) => blocks.map(textOfBlock).join(' ').trim())),
    );
}

/** What the rules for one column find by themselves, whatever the rest of the page shows. */
function inColumns(written: readonly Written[]): string[][][] {
  const found: string[][][] = [];
  const page = {
    ...{ page: 0, width: 500, height: 700, slant: 0, direction: 'ltr' as const, unread: 0 },
    lines: written.map(line),
  };
  const tablesIn = (_: unknown, clusters: readonly Cluster[]) => {
    for (const { rows, cells } of tablesInColumns(clusters))
      found.push(
        Array.from({ length: rows }, (_row, at) =>
          cells.filter(({ row }) => row === at).map((cell) => textOf(cell.clusters).trim()),
        ),
      );
    return [];
  };
  const parts = partsOfRecognised([page], { ...scannedTables, tablesIn });
  readBlocks([parts.get(0) as PageParts], new Map());
  return found;
}

const sentences = [
  'the goods that were sent by sea went',
  'down in that year and rose again when',
  'the harbour was open and the ships of',
  'the company could go out as before so',
  'that by the end of the war it sold as',
  'much as it had in the best years that',
  'anyone in the town could remember and',
  'it paid all of its debts to the banks',
];
const text = (left: number, from: number, times = 2): Written[] =>
  Array.from({ length: times }, () => sentences)
    .flat()
    .map((own, at) => [own, left, from + at * 12]);
const ports = ['Cadiz', 'Genoa', 'Malta', 'Tunis', 'Oran', 'Lisbon', 'Porto', 'Bari'];
const sold = ['90.3', '96.2', '110.7', '72.5', '103.6', '87.8', '171.4', '95.1'];
const paid = ['5.12', '7.40', '6.31', '9.05', '2.77', '8.16', '4.92', '3.58'];
const pairs = ports.map((port, at) => [port, sold[at] ?? '']);
const years = ports.map((_, at) => String(1935 + at));
/** Years and two figures, which a page of one column would show too. */
const table = (left: number, from: number): Written[] =>
  years.flatMap((year, at): Written[] => [
    [year, left, from + at * 12],
    [sold[at] ?? '', left + 60, from + at * 12],
    [paid[at] ?? '', left + 120, from + at * 12],
  ]);

describe('a table in one of two columns of text', () => {
  test('is found below the lines of its column, and takes none of those beside it', () => {
    const left = [...text(50, 100, 1), ...table(60, 210), ...text(50, 320, 1)];
    const wanted = years.map((year, at) => [year, sold[at], paid[at]]);
    expect(inColumns([...left, ...text(260, 103, 3)])).toEqual([wanted]);
  });

  test('is none where both columns are text', () => {
    expect(inColumns([...text(50, 100, 3), ...text(260, 103, 3)])).toEqual([]);
  });

  test('is none where names have the number of a page', () => {
    // Read with mistakes, the numbers of the pages do not go up, as those of contents would.
    const pages = ['359', '260', '260', '360', '261', '262', '361', '262'];
    const contents = ports.flatMap((port, at): Written[] => [
      [`${port} and its harbour`, 50, 210 + at * 12],
      [pages[at] ?? '', 215, 210 + at * 12],
    ]);
    const left = [...text(50, 100, 1), ...contents, ...text(50, 320, 1)];
    expect(inColumns([...left, ...text(260, 103, 3)])).toEqual([]);
  });
});

test('a stroke that is read between two columns again and again is no word', () => {
  const rows = pairs.flatMap(([port = '', figure = ''], at): Written[] => [
    [port, 60, 100 + at * 12],
    [figure, 200, 100 + at * 12],
    ['|', 227, 100 + at * 12],
    [paid[at] ?? '', 236, 100 + at * 12],
  ]);
  expect(tablesOf(rows)).toEqual([pairs.map((pair, at) => [...pair, paid[at]])]);
});

test('dashes that stand between two columns, below no name, are no column', () => {
  const rows = years.flatMap((year, at): Written[] => [
    [year, 60, 100 + at * 12],
    ...(at % 2 === 0 ? [['—', 100, 100 + at * 12] as const] : []),
    ...(at === 3 ? [['—', 180, 100 + at * 12] as const] : []),
    [sold[at] ?? '', 140, 100 + at * 12],
    [paid[at] ?? '', 200, 100 + at * 12],
  ]);
  const wanted = years.map((year, at) => [year, sold[at], paid[at]]);
  expect(tablesOf(rows)).toEqual([wanted]);
  // Also below the lines of a text, which are no names.
  expect(tablesOf([...text(60, 0, 1), ...rows])).toEqual([wanted]);
});

test('dashes below a name say that there is nothing, and stay', () => {
  const head: Written[] = [
    ['Port', 60, 88],
    ['Tin', 120, 88],
    ['Zinc', 180, 88],
  ];
  const rows = pairs.flatMap(([port = '', figure = ''], at): Written[] => [
    [port, 60, 100 + at * 12],
    ['—', 125, 100 + at * 12],
    [figure, 180, 100 + at * 12],
  ]);
  const [found] = tablesOf([...head, ...rows]);
  expect(found?.flat().filter((own) => own === '—')).toHaveLength(ports.length);
});

test('the dashes of a list in the second column of a page stay', () => {
  const items = ports.map((port, at): Written => [
    `— ${port} and what it sold`,
    260,
    103 + at * 12,
  ]);
  const page = {
    ...{ page: 0, width: 500, height: 700, slant: 0, unread: 0 },
    direction: 'ltr' as const,
  };
  const lines = [...text(50, 100), ...items].map(line);
  const read = scannedTables.prepared({ ...page, lines });
  const count = read.lines.flatMap(({ words }) => words).filter(({ text: own }) => own === '—');
  expect(count).toHaveLength(ports.length);
});

describe('dots that lead from a name to its figures', () => {
  const led = (dots: (nth: number) => string, last = paid) =>
    ports.flatMap((port, at): Written[] => {
      const name = `${port}${dots(at)}`;
      return [
        [name, 60, 100 + at * 12],
        [sold[at] ?? '', 60 + 22 * 5 + 10, 100 + at * 12],
        ...(last.length === 0 ? [] : [[last[at] ?? '', 250, 100 + at * 12] as const]),
      ];
    });
  const upTo = (letters: number) => (at: number) =>
    '.'.repeat(Math.max(0, letters - (ports[at] ?? '').length));

  test('are not read as a part of it, also where they were misread', () => {
    const wanted = pairs.map((pair, at) => [...pair, paid[at]]);
    expect(tablesOf(led(upTo(22)))).toEqual([wanted]);
    const misread = (at: number) => (at === 2 ? '......ooiiiiiie..' : upTo(22)(at));
    expect(tablesOf(led(misread))).toEqual([wanted]);
  });

  test('go where they were read as anything, before a line that is drawn', () => {
    const word = (text: string, left: number, right: number, confidence = 0.9) => ({
      ...{ text, confidence, direction: 'ltr' as const },
      box: [left, 93, right, 101] as const,
    });
    const names = [word('Sonstiges', 60, 105, 0.4)];
    const noise = [
      word('....0.00000', 110, 180, 0),
      word('00ER', 184, 300, 0),
      word('E', 303, 308, 0),
    ];
    const prepared = (drawn: boolean) =>
      scannedTables.prepared({
        ...{ page: 0, width: 500, height: 700, slant: 0, direction: 'ltr', unread: 0 },
        lines: [
          {
            ...{ baseline: 101, direction: 'ltr', box: [60, 93, 345, 101] },
            words: [...names, ...noise, word('17', 330, 340)],
          },
        ],
        drawnLines: drawn ? [[319.5, 60, 320.5, 300]] : [],
      });
    const textsIn = (page: ReturnType<typeof prepared>) =>
      page.lines.flatMap(({ words }) => words.map(({ text }) => text));
    expect(textsIn(prepared(true))).toEqual(['Sonstiges', '17']);
    // Without the line it can be the contents of a book.
    expect(textsIn(prepared(false))).toHaveLength(5);
  });

  test('make no table of contents, whose names have one number', () => {
    const pages = ['3', '5', '5', '9', '7', '14', '18', '21'];
    const contents = ports.flatMap((port, at): Written[] => [
      [`${port}${upTo(22)(at)}`, 60, 100 + at * 12],
      [pages[at] ?? '', 180, 100 + at * 12],
    ]);
    expect(tablesOf(contents)).toEqual([]);
  });
});
