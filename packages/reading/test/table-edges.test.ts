import { describe, expect, test } from 'vitest';
import type { Table, Tag } from '../src/index.ts';
import { clustersOf } from '../src/clusters.ts';
import { cellsByLines } from '../src/layout/cells-by-lines.ts';
import { clustersIn, gridsOf, tableIn } from '../src/layout/grids.ts';
import { withRowsBelow } from '../src/layout/rows-below.ts';
import { rowsOf } from '../src/layout/spaces.ts';
import { blocksOf, line, page, said, type Box } from './pages.ts';

/** Rows and names at the edges of a table, which its lines or its tags do not hold (S42). */
const row = (top: number, ...cells: readonly (readonly [text: string, from: number])[]) =>
  cells.flatMap(([text, from]) => line(text, top, from));
const across = (y: number, from = 0, to = 400): Box => [from, y, to, y + 1];
const down = (x: number, from: number, to: number): Box => [x, from, x + 1, to];
const saidOf = (letters: readonly ReturnType<typeof line>[], rules: Box[], tags?: Tag) =>
  blocksOf(page(letters.flat(), { rules, ...(tags === undefined ? {} : { tags }) })).map(said);

describe('a row below the lines of a table', () => {
  const sides = [0, 130, 260, 399].map((x) => down(x, 100, 181));
  const rules = [...[100, 120, 140, 160, 180].map((y) => across(y)), ...sides];
  const letters = [
    row(105, ['Item', 5], ['Each', 190], ['Sum', 350]),
    row(125, ['Books', 5], ['3.50', 190], ['17.50', 340]),
    row(145, ['Lamps', 5], ['4.00', 190], ['20.00', 340]),
    row(165, ['Rooms', 5], ['9.25', 190], ['92.50', 340]),
  ];

  test('is the last of its rows when its figures stand under those of the table', () => {
    expect(
      saidOf(
        [...letters, row(185, ['Total', 180], ['130.00', 330]), line('And so on.', 260)],
        rules,
      ),
    ).toEqual([
      'table Item | Each | Sum\nBooks | 3.50 | 17.50\nLamps | 4.00 | 20.00\nRooms | 9.25 | 92.50\n | Total | 130.00',
      'paragraph: And so on.',
    ]);
  });

  test('can be followed by another', () => {
    const more = [
      row(185, ['Sum', 200], ['130.00', 330]),
      row(205, ['Tax', 200], ['13.00', 340]),
      row(225, ['Total', 180], ['143.00', 330]),
    ];
    const [table] = saidOf([...letters, ...more], rules);
    expect(table?.split('\n').slice(4)).toEqual([
      ' | Sum | 130.00',
      ' | Tax | 13.00',
      ' | Total | 143.00',
    ]);
  });

  test('is not taken where so many follow that the lines are only around the first ones', () => {
    const head = [
      across(100),
      across(120),
      across(140),
      across(160),
      ...[0, 130, 260, 399].map((x) => down(x, 100, 161)),
    ];
    const names = ['Cups', 'Rooms', 'Halls', 'Beds', 'Doors', 'Desks', 'Pens'];
    const more = names.map((name, at) =>
      row(165 + at * 20, [name, 5], ['4.00', 190], ['20.00', 340]),
    );
    const own = clustersOf([...letters.slice(0, 3), ...more].flat());
    const [grid] = gridsOf(head);
    const table = grid && tableIn(grid, clustersIn(grid.box, own));
    if (table === undefined) throw new Error('No table');
    const below = (count: number) =>
      withRowsBelow(table, rowsOf(own.filter(({ top }) => top < 160 + count * 20))).table.rows;
    expect([below(0), below(3), below(7)]).toEqual([3, 6, 3]);
  });

  test('has a name that can begin before its column', () => {
    const [table] = saidOf([...letters, row(185, ['Total with tax', 90], ['130.00', 330])], rules);
    expect(table?.split('\n').at(-1)).toBe(' | Total with tax | 130.00');
  });

  test.each([
    ['a sentence', line('All of it is in 2026 money.', 185)],
    ['two words of text', row(185, ['Source:', 5], ['the library', 260])],
    ['figures that stand elsewhere', row(185, ['Page', 100], ['12', 270])],
    ['a row that is far below', row(260, ['Total', 180], ['130.00', 330])],
  ])('is none: %s', (_, below) => {
    const [table] = saidOf([...letters, below], rules);
    expect(table?.split('\n')).toHaveLength(4);
  });

  test('in an Arabic table, too', () => {
    const arabic = (top: number, name: string, from: number, sum: string) => [
      ...line(name, top, from, true),
      ...line(sum, top, 60 - sum.length * 10 + 40),
    ];
    const own = [
      arabic(105, 'البند', 110, '2026'),
      arabic(125, 'الكتب', 110, '17.50'),
      arabic(145, 'المصابيح', 110, '20.00'),
      arabic(165, 'القاعات', 110, '92.50'),
      arabic(185, 'المجموع', 110, '130.00'),
    ];
    const [table] = saidOf(own, rules);
    expect(table?.split('\n').at(-1)).toMatch(/المجموع.* \| 130\.00$/u);
    expect(table?.split('\n')).toHaveLength(5);
  });
});

describe('lines across a table without others', () => {
  const letters = [
    row(100, ['Tag', 0], ['Kind', 80], ['What it is', 200]),
    row(120, ['xx1', 0], ['number', 80], ['a whole number', 200]),
    row(140, ['000', 0], ['object', 80], ['one of many', 200]),
    row(160, ['010', 0], ['number', 80], ['with decimals', 200]),
    row(180, ['100', 0], ['string', 80], ['some text', 200]),
    row(200, ['110', 0], ['true or', 80], ['yes and no', 200]),
    row(220, ['none', 80]),
  ];
  const below = line('And so it goes on, a line below.', 260);

  test('part the head from a first row without figures, and end it', () => {
    expect(saidOf([...letters, below], [across(115), across(235)])).toEqual([
      'table Tag | Kind | What it is\nxx1 | number | a whole number\n000 | object | one of many\n010 | number | with decimals\n100 | string | some text\n110 | true or none | yes and no',
      'paragraph: And so it goes on, a line below.',
    ]);
  });

  test('do not part the names of a head from those above them', () => {
    const table = blocksOf(
      page(
        [
          row(80, ['Kilograms', 220]),
          ...[row(100, ['Fruit', 0], ['Old', 200], ['New', 300])],
          ...[0, 1, 2].map((at) =>
            row(120 + at * 20, ['Apples', 0], [`${String(at + 1)}2`, 200], ['14', 300]),
          ),
        ].flat(),
        { rules: [across(95), across(175)] },
      ),
    ).find(({ kind }) => kind === 'table');
    expect(table).toMatchObject({ kind: 'table', headRows: 2 });
  });
});

const cell = (name: 'TH' | 'TD', ...boxes: Box[]): Tag => ({ name, children: boxes });
const placeOf = (text: string, top: number, from: number): Box => [
  from,
  top,
  from + text.length * 10,
  top + 10,
];
const tagged = (...rows: readonly (readonly (readonly [text: string, box: Box])[])[]): Tag => ({
  name: 'Page',
  children: [
    {
      name: 'Table',
      children: rows.map((cells, at) => ({
        name: 'TR',
        children: cells.map(([, box]) => cell(at < 2 ? 'TH' : 'TD', box)),
      })),
    },
  ],
});
const inRow = (top: number, ...cells: readonly (readonly [text: string, from: number])[]) =>
  cells.map(([text, from]) => [text, placeOf(text, top, from)] as const);
const spansOf = (table: Table | undefined, at: number) =>
  table?.rows[at]?.map(({ columnSpan, rowSpan }) => `${String(columnSpan)}x${String(rowSpan)}`);

describe('tags that leave out over how many columns a heading stands', () => {
  const rows = [
    inRow(105, ['Year', 5], ['North', 115], ['South', 280]),
    inRow(125, ['Old', 90], ['New', 170], ['Old', 250], ['New', 340]),
    inRow(145, ['2025', 5], ['12', 90], ['14', 170], ['15', 250], ['16', 340]),
    inRow(165, ['2026', 5], ['22', 90], ['24', 170], ['25', 250], ['26', 340]),
  ];
  const letters = rows.flat().map(([text, [from, top]]) => line(text, top, from));
  const read = (rules: Box[]) =>
    blocksOf(page(letters.flat(), { rules, tags: tagged(...rows) })).find(
      (block) => block.kind === 'table',
    );

  test('ask the lines around its cell', () => {
    const table = read([
      ...[100, 140, 160, 180].map((y) => across(y)),
      across(120, 80, 400),
      ...[0, 80, 240, 399].map((x) => down(x, 100, 181)),
      ...[160, 320].map((x) => down(x, 120, 181)),
    ]);
    expect(spansOf(table, 0)).toEqual(['1x2', '2x1', '2x1']);
    expect(table && said(table)).toBe(
      'table Year | North | South\nOld | New | Old | New\n2025 | 12 | 14 | 15 | 16\n2026 | 22 | 24 | 25 | 26',
    );
  });

  test('ask the places of the words where there are none', () => {
    const table = read([]);
    expect(spansOf(table, 0)).toEqual(['1x1', '2x1', '2x1']);
    expect(table && said(table).split('\n')[1]).toBe(' | Old | New | Old | New');
  });

  test('and lines beside its cells add no column where the tags have all cells of most rows', () => {
    const own = [rows[0] ?? [], ...rows.slice(2), inRow(185, ['2027', 5], ['32', 90], ['34', 170])];
    const whole = own.map((cells, at) =>
      at === 3 ? [...cells, ...inRow(185, ['35', 250], ['36', 340])] : cells,
    );
    const all = whole.flat().flatMap(([text, [from, top]]) => line(text, top, from));
    const rules = [0, 80, 130, 160, 240, 290, 330, 399].map((x) => down(x, 100, 200));
    const [table] = blocksOf(page(all, { rules, tags: tagged(...whole) }));
    expect((table as Table).columns).toHaveLength(5);
  });

  test('and cells that are all named heads are no head', () => {
    const own = rows.slice(0, 2);
    const all = own.flat().flatMap(([text, [from, top]]) => line(text, top, from));
    const rules = [
      ...[100, 120, 140].map((y) => across(y)),
      ...[0, 80, 160, 240, 320, 399].map((x) => down(x, 100, 141)),
    ];
    expect(blocksOf(page(all, { rules, tags: tagged(...own) }))[0]).toMatchObject({
      kind: 'table',
      headRows: 0,
    });
  });

  test('and a short row whose cells stand over one column each keeps them there', () => {
    const own = [
      inRow(105, ['Old', 90], ['New', 340]),
      inRow(125, ['Year', 5], ['a', 90], ['b', 170], ['c', 250], ['d', 340]),
      ...rows.slice(2),
    ];
    const all = own.flat().flatMap(([text, [from, top]]) => line(text, top, from));
    const [table] = blocksOf(page(all, { tags: tagged(...own) }));
    expect(table && said(table).split('\n')[0]).toBe('table  | Old |  |  | New');
  });
});

describe('names that stand upright in a table whose text is level', () => {
  const rules = [
    ...[100, 180, 200, 220].map((y) => across(y)),
    ...[0, 130, 260, 399].map((x) => down(x, 100, 221)),
  ];
  const level = [
    row(145, ['Year', 5]),
    row(185, ['2025', 5], ['12', 180], ['14', 320]),
    row(205, ['2026', 5], ['22', 180], ['24', 320]),
  ].flat();
  /** Read from below: the letters go up the page, at "x". */
  const upright = (text: string, x: number, bottom: number) =>
    // Turned back by 270 degrees, what is at (x, y) on the page is at (-y, x).
    line(text, x, -bottom, false, { turn: 270 });

  test('stand in their cells', () => {
    const letters = [...level, ...upright('North', 185, 170), ...upright('South', 325, 170)];
    const { rows } = blocksOf(page(letters, { rules }))[0] as Table;
    expect(said({ kind: 'table', direction: 'ltr', columns: [], rows, headRows: 0 })).toBe(
      'table Year | North | South\n2025 | 12 | 14\n2026 | 22 | 24',
    );
  });

  test('also where the tags say which cells there are', () => {
    const letters = [...level, ...upright('North', 185, 170), ...upright('South', 325, 170)];
    const tags = tagged(
      [
        ['Year', placeOf('Year', 145, 5)],
        ['North', [185, 120, 195, 170]],
        ['South', [325, 120, 335, 170]],
      ],
      inRow(185, ['2025', 5], ['12', 180], ['14', 320]),
      inRow(205, ['2026', 5], ['22', 180], ['24', 320]),
    );
    const [table] = blocksOf(page(letters, { tags }));
    expect(table && said(table).split('\n')[0]).toBe('table Year | North | South');
  });

  test('and stay one cell over columns that only the figures below them show', () => {
    const letters = [
      ...line('2025', 185, 5),
      ...line('2026', 205, 5),
      ...line('2027', 225, 5),
      ...[185, 205, 225].flatMap((top) => [...line('12', top, 160), ...line('14', top, 220)]),
      ...[185, 205, 225].flatMap((top) => line('33', top, 320)),
      ...upright('Rooms', 170, 175),
      ...upright('and beds', 185, 175),
      ...upright('Sum', 325, 170),
    ];
    const own = [
      ...[95, 180, 200, 220, 240].map((y) => across(y)),
      ...[0, 140, 280, 399].map((x) => down(x, 95, 241)),
    ];
    const table = blocksOf(page(letters, { rules: own }))[0] as Table;
    expect(spansOf(table, 0)).toEqual(['1x1', '2x1', '1x1']);
    expect(said(table).split('\n')[1]).toBe('2025 | 12 | 14 | 33');
  });

  test('but not in a cell whose own text is elsewhere, as tags say of some page numbers', () => {
    const letters = [...level, ...upright('North', 185, 170), ...upright('130', 450, 60)];
    const first = [
      ['Year', placeOf('Year', 145, 5)],
      ['North', [185, 120, 195, 170]],
    ] as const;
    const { children } = tagged(first, inRow(185, ['2025', 5], ['12', 180], ['14', 320]))
      .children[0] as Tag;
    const last = {
      name: 'TR',
      children: [
        cell('TD', placeOf('2026', 205, 5)),
        cell('TD', placeOf('22', 205, 180)),
        cell('TD', placeOf('24', 205, 320), [450, 20, 460, 62]),
      ],
    };
    const tags = { name: 'Page', children: [{ name: 'Table', children: [...children, last] }] };
    const table = blocksOf(page(letters, { tags })).find(({ kind }) => kind === 'table');
    expect(table && said(table).split('\n').at(-1)).toBe('2026 | 22 | 24');
  });

  test('and beside the table they are in the margin, as before', () => {
    const letters = [...level, ...upright('printed', 450, 170)];
    const [table] = blocksOf(page(letters, { rules }));
    expect(table && said(table)).not.toContain('printed');
  });
});

test('beside a shaded cell, a text without a line at its other side stands where it is', () => {
  const text = (from: number, top: number): Box => [from, top, from + 40, top + 10];
  const full = (top: number) => [5, 105, 205, 305].map((from) => text(from, top));
  const rows = [full(5), full(25), [text(5, 45), text(305, 45)]];
  const rules = [
    ...[0, 100, 200, 300, 400].map((x) => down(x, 0, 40)),
    ...[0, 100].map((x) => down(x, 40, 60)),
    ...[0, 20, 40, 60].map((y) => across(y)),
  ];
  const found = cellsByLines(rows, rules);
  expect(found?.places[2]?.map(({ column, columnSpan }) => [column, columnSpan])).toEqual([
    [0, 1],
    [3, 1],
  ]);
});

test('a text alone in its row stands in its column if it lines up with the others there', () => {
  const text = (from: number, top: number, wide = 40): Box => [from, top, from + wide, top + 10];
  const full = (top: number) => [5, 105, 205, 305].map((from) => text(from, top));
  // Below the lines beside the cells: one under the names of the third column, one in the middle of all.
  const rows = [full(5), full(25), full(45), full(65), [text(205, 85, 60)], [text(180, 105)]];
  const rules = [
    ...[0, 100, 200, 300, 400].map((x) => down(x, 0, 80)),
    ...[0, 20, 40, 60, 80, 100, 120].map((y) => across(y)),
  ];
  const found = cellsByLines(rows, rules);
  expect(found?.places.slice(4).map(([one]) => [one?.column, one?.columnSpan])).toEqual([
    [2, 1],
    [0, 4],
  ]);
});
