import { describe, expect, test } from 'vitest';
import type { Table } from '../src/index.ts';
import { blocksOf, line, page, read, said, texts, type Box } from './pages.ts';

/** A row of cells: each with where it begins. */
const row = (top: number, ...cells: readonly (readonly [text: string, from: number])[]) =>
  cells.flatMap(([text, from]) => line(text, top, from));
const arabicRow = (top: number, ...cells: readonly (readonly [text: string, from: number])[]) =>
  cells.flatMap(([text, from]) =>
    // Figures run from the left, also there.
    /\p{Nd}/u.test(text)
      ? line(text, top, 500 - from - text.length * 10)
      : line(text, top, from, true),
  );
const tablesOf = (...letters: ReturnType<typeof line>[]): Table[] =>
  blocksOf(page(letters.flat())).filter((block) => block.kind === 'table');

describe('a table that no line shows', () => {
  test('its columns stand below each other, and years above them are its head', () => {
    const document = read(
      page([
        ...row(100, ['Fruit', 0], ['2019', 200], ['2020', 300]),
        ...row(120, ['Apples', 0], ['12', 220], ['14', 320]),
        ...row(140, ['Pears', 0], ['7', 230], ['-', 330]),
        ...row(160, ['Total', 0], ['19', 220], ['14', 320]),
      ]),
    );
    const blocks = document.pages[0]?.sections.flatMap((section) => section.blocks) ?? [];
    expect(blocks.map(said)).toEqual([
      'table Fruit | 2019 | 2020\nApples | 12 | 14\nPears | 7 | -\nTotal | 19 | 14',
    ]);
    expect(blocks[0]).toMatchObject({ direction: 'ltr', headRows: 1 });
    expect(document.pages[0]?.notes).toEqual([]);
  });

  test('a cell of two lines is one, the name of a group is a row, and a cell can be empty', () => {
    expect(
      tablesOf(
        row(100, ['Fruit', 0], ['2019', 200], ['2020', 300]),
        row(120, ['From trees:', 0]),
        row(140, ['Apples', 0], ['12', 220], ['14', 320]),
        row(160, ['Pears of other', 0], ['7', 230]),
        row(180, ['kinds', 0]),
        row(200, ['Total', 0], ['19', 220], ['14', 320]),
      ).map(said),
    ).toEqual([
      'table Fruit | 2019 | 2020\nFrom trees: |  | \nApples | 12 | 14\nPears of other kinds | 7 | \nTotal | 19 | 14',
    ]);
  });

  test('a head stands over the columns that it names', () => {
    const [table] = tablesOf(
      row(100, ['North', 175], ['South', 375]),
      row(120, ['Old', 150], ['New', 220], ['Old', 350], ['New', 420]),
      row(140, ['Apples', 0], ['12', 150], ['14', 220], ['15', 350], ['16', 420]),
      row(160, ['Pears', 0], ['22', 150], ['24', 220], ['25', 350], ['26', 420]),
      row(180, ['Plums', 0], ['32', 150], ['34', 220], ['35', 350], ['36', 420]),
    );
    expect(table?.rows.map((cells) => cells.map(({ columnSpan }) => columnSpan))).toEqual([
      [1, 2, 2],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
    ]);
    expect(table?.headRows).toBe(2);
  });

  test('a head of two lines over the last columns alone is one row, and takes no others', () => {
    const [table] = tablesOf(
      row(100, ['Change of', 320]),
      row(120, ['price', 340]),
      row(140, ['Fruit', 0], ['Old', 150], ['New', 220], ['May', 310], ['June', 400]),
      row(160, ['Apples', 0], ['12', 150], ['14', 220], ['15', 310], ['16', 400]),
      row(180, ['Pears', 0], ['22', 150], ['24', 220], ['25', 310], ['26', 400]),
      row(200, ['Plums', 0], ['32', 150], ['34', 220], ['35', 310], ['36', 400]),
    );
    expect(table === undefined ? '' : said(table).split('\n')[0]).toBe(
      'table  |  |  | Change of price',
    );
    expect(table?.rows[0]?.map(({ columnSpan }) => columnSpan)).toEqual([1, 1, 1, 2]);
  });

  test('the name of a group closely above a row is no part of its name', () => {
    expect(
      tablesOf(
        row(100, ['Trees', 0]),
        row(115, ['Apples', 0], ['12', 220], ['14', 320]),
        row(135, ['Pears', 0], ['7', 230], ['9', 330]),
        row(160, ['Bushes', 0]),
        row(175, ['Currants', 0], ['19', 220], ['3', 330]),
        row(195, ['Berries', 0], ['1', 230], ['4', 330]),
      ).map(said),
    ).toEqual([
      'table Apples | 12 | 14\nPears | 7 | 9\nBushes |  | \nCurrants | 19 | 3\nBerries | 1 | 4',
    ]);
  });

  test('its head is no header, though it is at the top of every page', () => {
    const made = (from: number) =>
      page([
        ...row(30, ['Fruit', 0], ['Red', 220], ['Green', 310]),
        ...line('And so it goes on.', 300),
        ...[0, 1, 2].flatMap((at) =>
          row(
            50 + at * 20,
            [['Apples', 'Pears', 'Plums'][at] ?? '', 0],
            [String(from + at * 7), 220],
            [String(from + 50 - at * 3), 320],
          ),
        ),
      ]);
    expect(texts(made(12), made(41))).toEqual([
      'table Fruit | Red | Green\nApples | 12 | 62\nPears | 19 | 59\nPlums | 26 | 56',
      'paragraph: And so it goes on.',
      'table Fruit | Red | Green\nApples | 41 | 91\nPears | 48 | 88\nPlums | 55 | 85',
      'paragraph: And so it goes on.',
    ]);
  });

  test('in Arabic its first column is at the right', () => {
    const [table] = tablesOf(
      arabicRow(100, ['تفاح', 0], ['12', 200], ['14%', 300]),
      arabicRow(120, ['كمثرى', 0], ['7', 200], ['9%', 300]),
      arabicRow(140, ['المجموع', 0], ['19', 200], ['23%', 300]),
    );
    expect(table === undefined ? '' : said(table)).toBe(
      'table تفاح | 12 | 14%\nكمثرى | 7 | 9%\nالمجموع | 19 | 23%',
    );
    expect(table?.direction).toBe('rtl');
  });

  test('a cell of many lines can have its figures beside the last of them', () => {
    expect(
      tablesOf(
        row(100, ['Whoever keeps', 0]),
        row(120, ['books too long', 0]),
        row(140, ['pays..........', 0], ['12', 200], ['14', 300]),
        row(160, ['Lost ones cost', 0]),
        row(180, ['more..........', 0], ['7', 210], ['9', 310]),
        row(200, ['New ones......', 0], ['19', 200], ['3', 310]),
      ).map(said),
    ).toEqual([
      'table Whoever keeps books too long pays.......... | 12 | 14\nLost ones cost more.......... | 7 | 9\nNew ones...... | 19 | 3',
    ]);
  });

  test('a head of several lines above and below its years is no part of the first row', () => {
    const [table] = tablesOf(
      arabicRow(100, ['الإقليم', 0], ['٢٠١٨-٢٠١٩', 200], ['٢٠٢٠-٢٠٢١', 350]),
      arabicRow(120, ['المنقحة', 200], ['المقترحة', 350]),
      arabicRow(140, ['أفريقيا', 0], ['٣٦٩', 220], ['٤٤٧', 370]),
      arabicRow(160, ['أوروبا', 0], ['٤٢', 220], ['٥٧', 370]),
      arabicRow(180, ['المجموع', 0], ['٤١١', 220], ['٥٠٤', 370]),
    );
    expect(table?.headRows).toBe(1);
    expect(table?.rows.map((cells) => cells.length)).toEqual([3, 3, 3, 3]);
  });

  test('rows of figures below a head with lines around it belong to it', () => {
    const rules = [0, 180, 280, 400].map((x): Box => [x, 80, x + 1, 130]);
    const letters = [
      ...row(85, ['Fruit', 10], ['Red', 200], ['Green', 300]),
      ...row(110, ['of 2020', 10], ['kg', 200], ['kg', 300]),
      ...row(140, ['Apples', 10], ['12', 210], ['14', 320]),
      ...row(160, ['Pears', 10], ['7', 220], ['9', 330]),
      ...row(180, ['Plums', 10], ['19', 210], ['3', 330]),
    ];
    const across = [80, 105, 130].map((y): Box => [0, y, 400, y + 1]);
    expect(texts(page(letters, { rules: [...rules, ...across] }))).toEqual([
      'table Fruit | Red | Green\nof 2020 | kg | kg\nApples | 12 | 14\nPears | 7 | 9\nPlums | 19 | 3',
    ]);
  });

  // A name of three lines beside its figures went to the rows above and below it, and made them higher.
  test('lines between all rows say which lines of a name belong to one', () => {
    const letters = [
      ...row(100, ['Apples', 0], ['12', 220], ['14', 320]),
      ...row(115, ['Old', 0]),
      ...row(125, ['Pears', 0], ['7', 230], ['9', 330]),
      ...row(135, ['Trees', 0]),
      ...row(150, ['Plums', 0], ['19', 220], ['3', 330]),
      ...row(165, ['Grapes', 0]),
      ...row(170, ['5', 230], ['8', 330]),
      ...row(175, ['White', 0]),
    ];
    const rules = [97, 113, 148, 163, 188].map((y): Box => [0, y, 350, y + 0.5]);
    const table = (own: readonly Box[]) =>
      blocksOf(page(letters, { rules: own }))
        .filter(({ kind }) => kind === 'table')
        .map(said);
    expect(table(rules)).toEqual([
      'table Apples | 12 | 14\nOld Pears Trees | 7 | 9\nPlums | 19 | 3\nGrapes White | 5 | 8',
    ]);
    // Lines around groups of rows say nothing about one of them.
    expect(table([97, 188].map((y): Box => [0, y, 350, y + 0.5]))).not.toEqual(table(rules));
  });

  test('the name of the book and the number of the page above it are no row', () => {
    expect(
      tablesOf(
        row(100, ['The fruits of the land', 0], ['77', 420]),
        row(120, ['All fruits that anyone has counted', 50]),
        row(140, ['Apples', 0], ['12', 320], ['14', 420]),
        row(160, ['Pears', 0], ['7', 330], ['9', 430]),
        row(180, ['Plums', 0], ['19', 320], ['3', 430]),
        row(200, ['Grapes', 0], ['5', 330], ['8', 430]),
      ).map(said),
    ).toEqual(['table Apples | 12 | 14\nPears | 7 | 9\nPlums | 19 | 3\nGrapes | 5 | 8']);
  });

  test('names a little above their figures stand in the same row', () => {
    expect(
      tablesOf(
        ...['Apples', 'Pears', 'Plums', 'Grapes'].flatMap((name, at) => [
          row(100 + at * 20, [name, 0]),
          row(104 + at * 20, [String([12, 19, 45, 33][at]), 220], [String(91 - at * 8), 320]),
        ]),
      ).map(said),
    ).toEqual(['table Apples | 12 | 91\nPears | 19 | 83\nPlums | 45 | 75\nGrapes | 33 | 67']);
  });

  test('the second line of a cell can begin with a bracket, in any column', () => {
    expect(
      tablesOf(
        row(100, ['Iowa', 0], ['12', 120], ['Lime, sand', 220]),
        row(118, ['(industrial), clay.', 220]),
        row(136, ['Maine', 0], ['7', 130], ['Peat, sand', 220]),
        row(154, ['Texas', 0], ['19', 120], ['Salt, stone', 220]),
        row(172, ['(crushed).', 220]),
        row(190, ['Utah', 0], ['4', 130], ['Copper', 220]),
      ).map(said),
    ).toEqual([
      'table Iowa | 12 | Lime, sand (industrial), clay.\nMaine | 7 | Peat, sand\nTexas | 19 | Salt, stone (crushed).\nUtah | 4 | Copper',
    ]);
  });

  test('the second line of a cell can stand further in', () => {
    expect(
      tablesOf(
        row(100, ['Apples', 0], ['12', 220], ['14', 320]),
        row(120, ['Pears and', 0], ['7', 230], ['9', 330]),
        row(134, ['quinces', 20]),
        row(154, ['Plums', 0], ['19', 220], ['3', 330]),
        row(174, ['Grapes', 0], ['4', 230], ['8', 330]),
      ).map(said),
    ).toEqual([
      'table Apples | 12 | 14\nPears and quinces | 7 | 9\nPlums | 19 | 3\nGrapes | 4 | 8',
    ]);
  });

  test('two rows are never one, also if a name goes on in small letters', () => {
    expect(
      tablesOf(
        row(100, ['Apples', 0], ['12', 220], ['14', 320]),
        row(112, ['Pears', 0], ['5', 230], ['6', 330]),
        row(124, ['Quinces and', 0]),
        row(136, ['their cider', 0], ['7', 230], ['9', 330]),
        row(148, ['Plums or', 0]),
        row(160, ['their jam', 0], ['19', 220], ['3', 330]),
      ).map(said),
    ).toEqual([
      'table Apples | 12 | 14\nPears | 5 | 6\nQuinces and their cider | 7 | 9\nPlums or their jam | 19 | 3',
    ]);
  });

  test('a head with lines can have fewer columns than the rows below it', () => {
    const rules = [0, 150, 250, 400].map((x): Box => [x, 80, x + 1, 130]);
    const across = [80, 105, 130].map((y): Box => [0, y, 400, y + 1]);
    const letters = [
      ...row(85, ['Fruit', 10], ['Red', 180], ['Green', 300]),
      ...row(110, ['of 2020', 10], ['kg', 180], ['kg', 310]),
      ...[0, 1, 2].flatMap((at) =>
        row(
          140 + at * 20,
          [['Apples', 'Pears', 'Plums'][at] ?? '', 10],
          ...[12, 47, 31].map(
            (figure, nth) => [String(figure + at * at * 9), [190, 270, 350][nth] ?? 0] as const,
          ),
        ),
      ),
    ];
    const [table, ...others] = blocksOf(page(letters, { rules: [...rules, ...across] }));
    expect(others).toEqual([]);
    expect(
      table?.kind === 'table' &&
        table.rows.map((cells) => cells.map(({ columnSpan }) => columnSpan)),
    ).toEqual([
      [1, 1, 2],
      [1, 1, 2],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
    ]);
  });

  test('rows with lines above rows without them are one table, and no head', () => {
    const rules = [0, 150, 250, 400].map((x): Box => [x, 80, x + 1, 155]);
    const across = [80, 105, 130, 155].map((y): Box => [0, y, 400, y + 1]);
    const letters = [
      ...row(87, ['By trees', 10]),
      ...row(112, ['Apples', 10], ['12', 190], ['31', 350]),
      ...row(137, ['Pears', 10], ['47', 190], ['8', 360]),
      ...row(162, ['Plums', 10], ['30', 190], ['19', 350]),
      ...row(187, ['Grapes', 10], ['55', 190], ['20', 350]),
      ...row(212, ['Quinces', 10], ['3', 200], ['41', 350]),
    ];
    const [table, ...others] = blocksOf(page(letters, { rules: [...rules, ...across] }));
    expect(others).toEqual([]);
    expect(table).toMatchObject({ kind: 'table', headRows: 0 });
  });

  test('a head between lines that every page repeats is no header of the page', () => {
    const rules = [40, 60, 160].map((y): Box => [0, y, 400, y + 1]);
    const pages = [0, 1].map((nth) =>
      page(
        [
          ...row(45, ['Fruit', 10], ['Harvest', 300]),
          ...['Apples', 'Pears', 'Plums', 'Grapes'].flatMap((name, at) =>
            row(
              70 + at * 20,
              [name + ' of old', 10],
              [String([12, 47, 31, 58][at] ?? 0 + nth), 340],
            ),
          ),
        ],
        { rules },
      ),
    );
    const document = read(...pages);
    expect(document.pages.flatMap(({ leftOut }) => leftOut)).toEqual([]);
  });

  test('a title that reaches over narrow columns is no row, and nor is the page number above it', () => {
    const letters = [
      ...row(100, ['The rules of the garden', 60], ['43', 420]),
      ...row(120, ['Index of the rules of the garden and its gates', 0]),
      ...row(140, ['Of trees and their apples', 0], ['1', 340], ['8', 380], ['2', 420]),
      ...row(160, ['Of birds and their nests', 0], ['4', 340], ['-', 380], ['7', 420]),
      ...row(180, ['Of water and its springs', 0], ['2', 340], ['3', 380], ['9', 420]),
      ...row(200, ['Of gates and their keys', 0], ['6', 340], ['1', 380], ['5', 420]),
    ];
    const table = blocksOf(page(letters)).find((block) => block.kind === 'table');
    expect(table?.rows).toHaveLength(4);
  });

  test('short notes below it are paragraphs of their own, as wide as the table could be', () => {
    const letters = [
      ...['Apples', 'Pears', 'Plums', 'Grapes'].flatMap((name, at) =>
        row(
          100 + at * 20,
          [name, 0],
          [String([12, 19, 45, 33][at]), 220],
          [String(91 - at * 8), 470],
        ),
      ),
      ...row(200, ['1 Those of old trees.', 0]),
      ...row(212, ['2 In baskets of last year', 0]),
      ...row(224, ['3 The others in crates.', 0]),
    ];
    expect(texts(page(letters)).slice(1)).toEqual([
      'paragraph: 1 Those of old trees.',
      'paragraph: 2 In baskets of last year',
      'paragraph: 3 The others in crates.',
    ]);
  });

  test('lines that part the letters of a name on a map are no table', () => {
    const rules = [
      ...[100, 110, 120, 131].map((x): Box => [x, 95, x + 1, 125]),
      ...[95, 109, 125].map((y): Box => [100, y, 131, y + 1]),
    ];
    const letters = [
      ...line('SG', 97, 101),
      ...line('S', 97, 128),
      ...line('K', 112, 101),
      ...line('I', 112, 119),
    ];
    expect(blocksOf(page(letters, { rules })).filter(({ kind }) => kind === 'table')).toEqual([]);
  });

  test('text before and after it stays text', () => {
    expect(
      texts(
        page([
          ...line('These are the fruits that we have counted.', 80),
          ...row(120, ['Apples', 0], ['12', 220], ['14', 320]),
          ...row(140, ['Pears', 0], ['7', 230], ['9', 330]),
          ...row(160, ['Plums', 0], ['19', 220], ['23', 320]),
          ...line('Source: we have counted all these ourselves.', 200),
        ]),
      ),
    ).toEqual([
      'paragraph: These are the fruits that we have counted.',
      'table Apples | 12 | 14\nPears | 7 | 9\nPlums | 19 | 23',
      'paragraph: Source: we have counted all these ourselves.',
    ]);
  });
});

describe('what looks like a table, and is none', () => {
  test.each<[string, ReturnType<typeof line>[]]>([
    [
      'a table of contents',
      [
        row(100, ['1.1', 0], ['The first part', 60], ['4', 450]),
        row(120, ['1.2', 0], ['The second part', 60], ['9', 450]),
        row(140, ['1.3', 0], ['The last part', 60], ['17', 440]),
      ],
    ],
    [
      'two rows',
      [
        row(100, ['Apples', 0], ['12', 220], ['14', 320]),
        row(120, ['Pears', 0], ['7', 230], ['9', 330]),
      ],
    ],
    [
      'a text with numbers before its lines',
      [
        row(100, ['1', 0], ['Whoever takes a book from the', 60]),
        row(120, ['2', 0], ['library brings it back before', 60]),
        row(140, ['3', 0], ['the month ends, or pays for it.', 60]),
      ],
    ],
    [
      'a list whose text stands at a tab',
      [
        row(100, ['7.', 0], ['Apples', 60]),
        row(120, ['8.', 0], ['Pears', 60]),
        row(140, ['9.', 0], ['Plums', 60]),
      ],
    ],
    [
      'an address',
      [
        row(100, ['Library', 0], ['Telephone', 250]),
        row(120, ['Harbour 5', 0], ['555 0100', 250]),
        row(140, ['Old town', 0], ['Open daily', 250]),
      ],
    ],
    [
      'formulas with their numbers',
      [
        row(100, ['a = b + c', 100], ['(1)', 450]),
        row(120, ['d = e + f', 100], ['(2)', 450]),
        row(140, ['g = h + i', 100], ['(3)', 450]),
      ],
    ],
    [
      'the figures at both sides of a chart',
      [80, 60, 40, 20].map((value, at) =>
        row(100 + at * 20, [String(value), 0], [String(value / 2), 400]),
      ),
    ],
    [
      'the figures on the bars of a chart',
      [
        row(100, ['68', 300], ['69', 400]),
        row(113, ['56', 200], ['8', 310], ['84', 400]),
        row(140, ['44', 0], ['45', 100], ['75', 200]),
        row(149, ['69', 0], ['75', 100]),
        row(171, ['44', 300], ['45', 400]),
      ],
    ],
    [
      'the dots of a chart with their figures',
      [
        row(100, ['••', 100], ['38', 440]),
        row(120, ['•', 100], ['21', 440]),
        row(140, ['••', 100], ['44', 440]),
        row(160, ['•', 100], ['28', 440]),
      ],
    ],
    [
      'a chart with its key between two scales',
      [
        row(100, ['108', 0], ['Growth of', 150], ['2500', 400]),
        row(130, ['58', 10], ['Base here', 150], ['2100', 400]),
        row(150, ['42', 10], ['New rooms', 150], ['1500', 400]),
        row(190, ['99', 10], ['Old rooms', 150], ['700', 410]),
      ],
    ],
    [
      'contents of which a part alone would look like a table',
      [
        row(100, ['Foreword', 0], ['iv', 190], ['Rules', 250], ['163', 440]),
        row(120, ['Thanks', 0], ['xi', 190], ['Tables', 250], ['164', 440]),
        row(160, ['Aims', 0], ['1', 200], ['Lists', 250]),
        row(180, ['Air', 0], ['3', 200], ['Forms', 250]),
        row(200, ['Water', 0], ['9', 200], ['Notes', 250]),
        row(220, ['Land', 0], ['26', 190], ['Names', 250], ['214', 440]),
      ],
    ],
    [
      'contents that begin with Roman numbers',
      [
        row(100, ['Foreword', 0], ['iv', 190], ['Rules', 250], ['163', 440]),
        row(120, ['Thanks', 0], ['xi', 190], ['Tables', 250], ['164', 440]),
        row(140, ['Air', 0], ['1', 200], ['Forms', 250], ['190', 440]),
        row(160, ['Water', 0], ['3', 200], ['Notes', 250], ['202', 440]),
        row(180, ['Land', 0], ['26', 190], ['Names', 250], ['214', 440]),
      ],
    ],
    [
      'contents in two columns, both with figures',
      [
        row(100, ['Air', 0], ['3', 190], ['Rules', 250], ['163', 440]),
        row(120, ['Water', 0], ['26', 180], ['Forms', 250], ['164', 440]),
        row(140, ['Land', 0], ['40', 180], ['Names', 250], ['190', 440]),
      ],
    ],
    [
      'contents in two columns',
      [
        row(100, ['Preface', 0], ['viii', 170], ['Air', 250], ['163', 440]),
        row(120, ['Thanks', 0], ['xi', 190], ['Water', 250], ['164', 440]),
        row(140, ['Summary', 0], ['xvi', 180], ['Land', 250], ['190', 440]),
      ],
    ],
    [
      'contents of several parts, whose pages begin anew',
      [
        row(100, ['Air', 0], ['13', 440]),
        row(120, ['Water', 0], ['48', 440]),
        row(140, ['Land', 0], ['115', 430]),
        row(160, ['Forms for air', 0], ['15', 440]),
        row(180, ['Forms for water', 0], ['22', 440]),
        row(200, ['Forms for land', 0], ['27', 440]),
      ],
    ],
    [
      'rows that go their own ways, one closely below the other',
      [
        row(100, ['12', 0], ['14', 200], ['31', 400]),
        row(120, ['17', 0], ['9', 200], ['35', 400]),
        row(140, ['44', 0], ['2', 200], ['30', 400]),
        row(160, ['81', 90], ['1833 1935', 205], ['7', 330]),
        row(180, ['26', 100], ['2211 1933', 165], ['1', 320]),
        row(200, ['38', 110], ['1914 4511', 170], ['9', 310]),
      ],
    ],
  ])('%s', (_, letters) => {
    expect(tablesOf(...letters)).toEqual([]);
  });

  test('a form with fields', () => {
    const letters = [100, 120, 140].flatMap((y, at) =>
      row(y, ['Income', 0], [String(y * 7), 200], [String(900 - at * 31), 300]),
    );
    expect(texts(page(letters)).join()).toMatch(/^table/u);
    expect(texts(page(letters, { hasFields: true })).join()).not.toMatch(/table/u);
  });
});
