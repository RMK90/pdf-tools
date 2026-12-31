import { describe, expect, test } from 'vitest';
import {
  blocksProblems,
  layoutReader,
  readBlocks,
  textOfBlock,
  textOfFurniture,
  type Block,
  type DocumentBlocks,
  type PageParts,
  type Shape,
  type StyledLetter,
  type Tag,
} from '../src/index.ts';
import { line as plainLine, page as plainPage, type Box } from './pages.ts';

/** The same pages as in the other tests, read with their layout. */
const line = (
  text: string,
  top: number,
  from = 0,
  isRtl = false,
  look: Partial<StyledLetter> = {},
) => plainLine(text, top, from, isRtl, { look: { font: 0 }, ...look });
const page = (letters: StyledLetter[], shapes: Shape[] = [], more: Partial<PageParts> = {}) =>
  plainPage(letters, { shapes, ...more });
const PICTURE = { type: 'image/png', bytes: new Uint8Array([1]), width: 1, height: 1 } as const;
const FONT = { name: 'Plain', isSerif: false, isMono: false, widths: new Map<string, number>() };
function read(...pages: PageParts[]): DocumentBlocks {
  const document = readBlocks(pages, new Map([[0, PICTURE]]), {
    layout: layoutReader,
    fonts: new Map([[0, FONT]]),
  });
  expect(blocksProblems(document)).toEqual([]);
  return document;
}
const blocksOf = (document: DocumentBlocks, at = 0): Block[] =>
  document.pages[at]?.sections.flatMap(({ blocks }) => [...blocks]) ?? [];
const only = <K extends Block['kind']>(blocks: readonly Block[], kind: K) =>
  blocks.filter((block): block is Extract<Block, { kind: K }> => block.kind === kind);

const shade = (box: Box, colour: string): Shape => ({
  box,
  colour,
  isLine: false,
  isRectangle: true,
  picturesBefore: 0,
});
/** A stroke of a line: its box is twice as thick as it is. */
const stroke = (left: number, right: number, at: number, width = 1): Shape => ({
  box: [left - width, at - width, right + width, at + width],
  colour: '224466',
  isLine: true,
  isRectangle: true,
  picturesBefore: 0,
});
const WIDE = 'aaaa bbbb cccc dddd eeee ffff gggg hhhh';
const wide = (top: number, from = 0) => line(WIDE, top, from);
const body = (top: number, from = 0) => [
  ...wide(top, from),
  ...wide(top + 14, from),
  ...wide(top + 28, from),
  ...line('iiii.', top + 42, from),
];

test('what a drawing lies on is behind the text as the drawing is, and before it', () => {
  const drawing = (picturesBefore: number) => ({
    ...{ picture: 0, box: [20, 300, 200, 400] as Box },
    ...{ stands: 'behind' as const, picturesBefore },
  });
  const shadow = { picture: 0, box: [22, 310, 60, 330] as Box };
  const stands = (before: number) =>
    only(
      blocksOf(read(page(body(200), [], { pictures: [shadow], drawings: [drawing(before)] }))),
      'picture',
    ).map((own) => [own.box[0], own.stands]);
  expect(stands(1)).toEqual([
    [22, 'behind'],
    [20, 'behind'],
  ]);
  // Drawn later, it stands on the drawing.
  expect(stands(0)).toEqual([
    [20, 'behind'],
    [22, 'line'],
  ]);
});

test('pictures say in which order the page draws them, wherever they stand in the text', () => {
  const panel = {
    ...{ picture: 0, box: [0, 280, 300, 420] as Box },
    ...{ stands: 'behind' as const, picturesBefore: 0 },
  };
  // The lower one is drawn first.
  const photos = [340, 290].map((top) => ({
    picture: 0,
    box: [20, top, 80, top + 40] as Box,
  }));
  const blocks = blocksOf(read(page(body(200), [], { pictures: photos, drawings: [panel] })));
  const layers = only(blocks, 'picture').map(({ box, layer }) => [box[1], layer] as const);
  expect(layers.toSorted(([one], [other]) => one - other)).toEqual([
    [280, 0],
    [290, 2],
    [340, 1],
  ]);
});

// The text of a brochure ran over the edge of a pale picture. The picture was taken for a part of its column, so
// that the columns were cut in three, and Word had the text run around it.
test('a picture that lines run over the side of is behind the text, and takes no room in its column', () => {
  const column = (from: number, count: number) =>
    Array.from({ length: count }, (_, at) => wide(200 + at * 14, from)).flat();
  const letters = [...column(150, 12), ...column(560, 14)];
  const width = Math.max(...letters.map(({ right }) => right)) + 20;
  const sections = (box: Box) => {
    const [own] = read(page(letters, [], { width, pictures: [{ picture: 0, box }] })).pages;
    const pictures = only(own?.sections.flatMap(({ blocks }) => [...blocks]) ?? [], 'picture');
    return [own?.sections.map(({ columns }) => columns), pictures.map(({ stands }) => stands)];
  };
  expect(sections([20, 230, 200, 340])).toEqual([[2], ['behind']]);
  // Beside the text it is no such picture.
  expect(sections([20, 230, 140, 340])[1]).toEqual(['beside']);
});

test('a line stands before the text below it, whatever is drawn along the side of the page', () => {
  const side: Shape = { ...stroke(0, 0, 0), box: [-1, 190, 1, 760] };
  const letters = [...body(200), ...body(300), ...body(500)];
  const blocks = blocksOf(read(page(letters, [side, stroke(0, 380, 450)])));
  const across = blocks.findIndex((one) => one.kind === 'rule' && one.box[2] > 300);
  expect(blocks.slice(across + 1).filter(({ kind }) => kind === 'paragraph')).toHaveLength(1);
});

test('a line of dots stays one', () => {
  const dots: Shape = { ...stroke(0, 200, 260), style: 'dotted' };
  const blocks = blocksOf(read(page([...body(200), ...body(270)], [dots])));
  expect(only(blocks, 'rule')).toEqual([expect.objectContaining({ style: 'dotted' })]);
});

describe('a paragraph', () => {
  test('says where it stands, how high its lines are and how far it is from the one before', () => {
    const [first, second] = only(
      blocksOf(read(page([...body(200), ...line('kkkk llll', 270, 20)]))),
      'paragraph',
    );
    expect(first?.layout).toMatchObject({ lineHeight: 14, lines: 4, indentStart: 0, firstLine: 0 });
    // The first baseline is at 208, and stands at four fifths of the line.
    expect(first?.layout?.box[1]).toBeCloseTo(208 - 0.8 * 14, 1);
    expect(first?.layout?.box[3]).toBeCloseTo(250 + 0.2 * 14, 1);
    expect(second?.layout?.lines).toBe(1);
    const [above, below] = [first?.layout, second?.layout];
    expect(below?.before).toBeCloseTo((below?.box[1] ?? 0) - (above?.box[3] ?? 0), 1);
  });

  // In a scan of tables one such text made every row higher, and the pages came out longer.
  test('one text set wide does not say how high the single lines of its size are', () => {
    const wideSet = [...wide(200), ...wide(215), ...line('iiii.', 230)];
    const own = only(blocksOf(read(page([...wideSet, ...line('kkkk llll', 300)]))), 'paragraph');
    expect(own[0]?.layout?.lineHeight).toBeCloseTo(15);
    expect(own.at(-1)?.layout?.lineHeight).toBeCloseTo(11.5);
  });

  test('says after how many letters each of its lines ended', () => {
    const letters = [...wide(200), ...line('iiii jjjj kkkk llll mmmm nnnn oooo pp-', 214)];
    const [own] = only(blocksOf(read(page([...letters, ...line('qqqq rrrr.', 228)]))), 'paragraph');
    const text = own === undefined ? '' : textOfBlock(own);
    const ends = own?.layout?.lineEnds ?? [];
    expect(ends).toHaveLength(2);
    expect([0, ...ends].map((from, at) => text.slice(from, ends[at]).trim())).toEqual([
      WIDE,
      'iiii jjjj kkkk llll mmmm nnnn oooo pp\u00AD',
      'qqqq rrrr.',
    ]);
  });

  test('has its lines under words as a look, and no line of its own for them', () => {
    const blocks = blocksOf(
      read(page([...body(200), ...line('kkkk llll mmmm', 270)], [stroke(50, 90, 279.5, 0.5)])),
    );
    expect(only(blocks, 'rule')).toEqual([]);
    const runs = only(blocks, 'paragraph').at(-1)?.runs ?? [];
    expect(runs.filter((run) => run.isUnderlined).map(({ text }) => text.trim())).toEqual(['llll']);
  });

  test('says how far a small letter stands above its line, or below it', () => {
    const small = (text: string, from: number, up: number) =>
      line(text, 212, from, false, { size: 6, baseline: 222 - up });
    // A baseline at 222: letters of ten points begin at 214.
    const letters = [
      ...line('aaaa', 214),
      ...small('1', 40, 4),
      ...line('bbbb', 214, 60),
      ...small('2', 100, -2),
      ...line('cccc', 214, 120),
    ];
    const [own] = only(blocksOf(read(page(letters))), 'paragraph');
    const runs = own?.runs.map(({ text, rise }) => [text.trim(), rise]) ?? [];
    expect(runs).toContainEqual(['1', 4]);
    expect(runs).toContainEqual(['2', -2]);
    expect(runs.filter(([, rise]) => rise !== undefined)).toHaveLength(2);
  });

  test('the number before a note is raised, also with some room after it', () => {
    const number = line('12', 214, 0, false, { size: 5, baseline: 219 });
    const [own] = only(
      blocksOf(read(page([...number, ...line('aaaa bbbb', 214, 25)]))),
      'paragraph',
    );
    expect(own?.runs[0]).toMatchObject({ text: expect.stringMatching(/^12/) as string, rise: 3 });
  });

  test('a small label away from the letters of its line is not raised', () => {
    const label = line('May', 215, 60, false, { size: 6, baseline: 219 });
    const all = blocksOf(read(page([...line('aaaa', 214), ...label])));
    const runs = all.flatMap((block) => ('runs' in block ? block.runs : []));
    expect(runs.some(({ text }) => text.includes('May'))).toBe(true);
    expect(runs.filter(({ rise }) => rise !== undefined)).toEqual([]);
  });

  test('small words under a large one are a line of their own, though it reaches down to them', () => {
    // "Form W-9" with "(Rev. March 2024)" under it: the baselines are at 253 and 262.4.
    const letters = [
      ...line('aaaa', 252, 0, false, { size: 7, baseline: 253 }),
      ...line('W-9', 233, 28, false, { size: 24, baseline: 253 }),
      ...line('(bbb. cccc dddd)', 257, 0, false, { size: 7, baseline: 262.4 }),
    ];
    const said = blocksOf(read(page([...letters, ...body(300)]))).map(textOfBlock);
    expect(said.join('\n')).toContain('(bbb. cccc dddd)');
    expect(said.join('\n')).toMatch(/^aaaaW-9|^aaaa W-9/);
  });

  test('the lowered numbers of a formula stay with their letters, though the page names them in one go', () => {
    const large = { size: 12, baseline: 250 };
    const small = { size: 7, baseline: 254.5 };
    const letter = (left: number) => line('W', 240, left, false, large);
    const numbers = [0, 40, 80, 120].flatMap((left, at) =>
      line(`t${String(at + 1)}`, 247, left + 9, false, small),
    );
    const letters = [...letter(40), ...letter(0), ...numbers, ...letter(120), ...letter(80)];
    // As text alone, where nothing puts it on its row again.
    const [first] = blocksOf(readBlocks([page([...letters, ...body(300)])], new Map()));
    expect(first === undefined ? '' : textOfBlock(first).replace(/\s/g, '')).toBe('Wt1Wt2Wt3Wt4');
  });

  test('dots that lead to a number are a tab with a leader', () => {
    const blocks = blocksOf(read(page([...body(200), ...line('kkkk..............12', 270)])));
    const last = only(blocks, 'paragraph').at(-1);
    expect(last === undefined ? '' : textOfBlock(last)).toBe('kkkk\t12');
    expect(last?.layout?.tabs).toEqual([expect.objectContaining({ leader: '.' })]);
  });

  test('strokes to write on that begin after a gap are a tab, and one more with a leader', () => {
    const letters = [...body(200), ...line('kkkk', 270), ...line('______ llll', 270, 120)];
    const last = only(blocksOf(read(page(letters))), 'paragraph').at(-1);
    expect(last === undefined ? '' : textOfBlock(last)).toMatch(/^kkkk\t\t ?llll$/);
    expect(last?.layout?.tabs.map(({ at, leader }) => [at, leader])).toEqual([
      [120, undefined],
      [180, '_'],
    ]);
  });

  test('the colour of the whole page is no shade of a text that is darker', () => {
    const paper = shade([0, 0, 500, 800], 'eeeecc');
    const letters = [...body(200), ...line('kkkk llll', 300, 0, false, { colour: 'ffffff' })];
    const all = blocksOf(read(page(letters, [paper])));
    expect(only(all, 'paragraph')[0]?.layout?.fill).toBeUndefined();
    const last = all.at(-1);
    expect(last !== undefined && 'layout' in last ? last.layout : {}).toMatchObject({
      fill: 'eeeecc',
    });
  });

  test('a bar behind the first words of a line is drawn there, and is no shade of the line', () => {
    const letters = [
      ...line('kkkk 1', 300, 4, false, { colour: 'ffffff' }),
      ...line('llll mmmm nnnn oooo pppp', 300, 90),
    ];
    const bar = shade([0, 298, 70, 312], '000000');
    const blocks = blocksOf(read(page([...body(200), ...letters, ...body(330)], [bar])));
    expect(only(blocks, 'rule')).toEqual([
      expect.objectContaining({ box: [0, 305, 70, 305], width: 14, colour: '000000' }),
    ]);
    const own = only(blocks, 'paragraph').find((one) => textOfBlock(one).includes('llll'));
    expect(own?.layout?.fill).toBeUndefined();
    // A bar behind all of its words is its shade.
    const whole = blocksOf(
      read(page([...body(200), ...letters, ...body(330)], [shade([0, 298, 400, 312], '000000')])),
    );
    expect(only(whole, 'rule')).toEqual([]);
  });

  // A form with nearly as many lines as a map lost all of its boxes to one bar.
  test('such a bar does not count among the lines that make a page a map', () => {
    const letters = [...line('kkkk 1', 300), ...line('llll mmmm nnnn', 300, 90)];
    const bar = shade([0, 298, 70, 312], '000000');
    const boxes = Array.from({ length: 150 }, (_, at) => stroke(at % 2, 200, 320 + at * 3));
    const own = [...body(200), ...letters];
    const count = (...more: Shape[]) =>
      only(blocksOf(read(page(own, [...boxes, ...more]))), 'rule').length;
    expect(count()).toBe(150);
    expect(count(bar)).toBe(151);
  });

  test('a line between two of them is a rule, with its width and colour', () => {
    const blocks = blocksOf(read(page([...body(200), ...body(300)], [stroke(0, 390, 270, 1)])));
    expect(blocks.map(({ kind }) => kind)).toEqual(['paragraph', 'rule', 'paragraph']);
    expect(only(blocks, 'rule')[0]).toMatchObject({ width: 1, colour: '224466' });
  });

  test('a frame around a text has its four sides, also where no text stands below them', () => {
    const frame: Shape = {
      // Taller than it is far to the right, so that its last line comes last.
      box: [40, 280, 480, 600],
      colour: '224466',
      isLine: true,
      isRectangle: true,
      picturesBefore: 0,
    };
    const inside = [310, 324].flatMap((top) => line('kkkk llll mmmm nnnn', top, 60));
    const all = blocksOf(read(page([...body(200), ...inside, ...body(620)], [frame])));
    const sides = only(all, 'rule').map(({ box: [left, top, right, bottom] }) =>
      right - left > bottom - top ? 'across' : 'upright',
    );
    expect(sides.toSorted()).toEqual(['across', 'across', 'upright', 'upright']);
  });

  test('a thick bar beside a text, in a piece for each line, is one upright rule before it', () => {
    const note = body(300, 40);
    const pieces = [0, 1, 2, 3].map((at) =>
      shade([20, 300 + at * 14, 23, 314 + at * 14], '000000'),
    );
    const blocks = blocksOf(read(page([...body(200), ...note, ...body(400)], pieces)));
    expect(blocks.map(({ kind }) => kind)).toEqual(['paragraph', 'rule', 'paragraph', 'paragraph']);
    expect(only(blocks, 'rule')).toHaveLength(1);
    expect(only(blocks, 'rule')[0]).toMatchObject({ width: 3, colour: '000000' });
    expect(only(blocks, 'rule')[0]?.box).toEqual([21.5, 300, 21.5, 356]);
  });

  test('a frame in the colour of its shade is no line by itself', () => {
    const box = (isLine: boolean): Shape => ({
      box: [40, 268, 100, 282],
      colour: 'ffcc99',
      isLine,
      isRectangle: true,
      picturesBefore: 0,
    });
    const letters = [...body(200), ...line('kkkk llll mmmm', 270)];
    expect(only(blocksOf(read(page(letters, [box(false), box(true)]))), 'rule')).toEqual([]);
  });

  test('a shade below a photo is none of the text on the photo', () => {
    const letters = [...body(200), ...line('kkkk llll', 300, 0, false, { colour: 'ffffff' })];
    const box: Box = [0, 290, 400, 320];
    const photo = { picture: 0, box };
    const below = page(letters, [shade(box, '224466')], { pictures: [photo] });
    const above = page(letters, [{ ...shade(box, '224466'), picturesBefore: 1 }], {
      pictures: [photo],
    });
    const fills = [below, above].map((own) => {
      const last = blocksOf(read(own)).findLast(({ kind }) => kind !== 'picture');
      return last !== undefined && 'layout' in last ? last.layout : {};
    });
    expect(fills[0]).not.toHaveProperty('fill');
    expect(fills[1]).toMatchObject({ fill: '224466' });
  });

  test('the shade behind it is its own', () => {
    const letters = [...body(200), ...line('kkkk llll', 300, 0, false, { colour: 'ffffff' })];
    const last = blocksOf(read(page(letters, [shade([0, 290, 400, 320], '224466')]))).at(-1);
    expect(last?.kind === 'paragraph' || last?.kind === 'heading' ? last.layout?.fill : '').toBe(
      '224466',
    );
  });
});

describe('headers and footers', () => {
  const NUMBERS = ['3', '4', '5', '6'];
  const sheet = (at: number, more: readonly StyledLetter[] = [], shapes: Shape[] = []) =>
    page(
      [
        ...line('Yearly report', 30),
        ...body(200),
        ...more,
        ...line(`Page ${NUMBERS[at] ?? ''} of the book`, 760, 100),
      ],
      [stroke(0, 390, 45), ...shapes],
    );

  test('stand once for all pages, with the number of the page as a field', () => {
    const document = read(sheet(0), sheet(1), sheet(2));
    expect(document.furniture?.size).toBe(2);
    const [first, second] = document.pages;
    expect([second?.layout?.header, second?.layout?.footer]).toEqual([
      first?.layout?.header,
      first?.layout?.footer,
    ]);
    expect(document.pages.map(({ layout }) => layout?.number?.value)).toEqual([3, 4, 5]);
    const header = document.furniture?.get(first?.layout?.header ?? -1);
    expect(header?.blocks.map(({ kind }) => kind)).toEqual(['paragraph', 'rule']);
    expect(
      document.pages.map((own) => textOfFurniture(own, document).map(({ text }) => text.trim())),
    ).toEqual(['3', '4', '5'].map((number) => ['Yearly report', `Page ${number} of the book`]));
    expect(document.pages.flatMap(({ leftOut }) => leftOut)).toEqual([]);
  });

  test('pages with "i" and with "1" have one footer, and each keeps its own way to write', () => {
    const pages = ['i', 'ii', 'iii', '1', '2', '3'].map((number) =>
      page([...body(200), ...line(number, 760, 200)]),
    );
    const document = read(...pages);
    expect(document.pages.map(({ layout }) => layout?.number)).toEqual([
      { value: 1, style: 'i' },
      { value: 2, style: 'i' },
      { value: 3, style: 'i' },
      { value: 1, style: 'decimal' },
      { value: 2, style: 'decimal' },
      { value: 3, style: 'decimal' },
    ]);
    expect(
      document.pages.flatMap((own) => textOfFurniture(own, document).map(({ text }) => text)),
    ).toEqual(['i', 'ii', 'iii', '1', '2', '3']);
  });

  test('a line above the notes at the foot of one page stays in the text', () => {
    const notes = line('1 aaaa bbbb', 700);
    const document = read(sheet(0, notes, [stroke(0, 100, 690)]), sheet(1), sheet(2));
    expect(document.furniture?.size).toBe(2);
    expect(only(blocksOf(document), 'rule')).toHaveLength(1);
  });

  test('a line at the foot that only comes again below the text belongs there, and above it not', () => {
    // It is at the same place on two pages, over their notes.
    const notes = line('1 aaaa bbbb', 700);
    const at = [stroke(0, 100, 690)];
    const document = read(sheet(0, notes, at), sheet(1, notes, at), sheet(2));
    expect(only(blocksOf(document, 0), 'rule')).toHaveLength(1);
    expect(only(blocksOf(document, 1), 'rule')).toHaveLength(1);
  });

  test('a logo at the height of the header belongs to it, also if one page alone has it', () => {
    const own = sheet(0);
    const logo = { picture: 0, box: [420, 28, 480, 42] as Box };
    const document = read({ ...own, pictures: [logo] }, sheet(1), sheet(2));
    expect(only(blocksOf(document), 'picture')).toEqual([]);
    const [first, second] = document.pages;
    expect(first?.layout?.header).not.toBe(second?.layout?.header);
    const header = document.furniture?.get(first?.layout?.header ?? -1);
    expect(only(header?.blocks ?? [], 'picture')).toHaveLength(1);
    expect(first?.layout?.isFirstOfItsKind).toBe(true);
  });

  test('the scan that a page was read from is nowhere, or every word would show twice', () => {
    const scan = { picture: 0, box: [0, 0, 500, 800] as Box };
    const pictures = (hasUnseenText: boolean) => {
      const document = read(
        ...[0, 1, 2].map((at) => ({ ...sheet(at), pictures: [scan], hasUnseenText })),
      );
      const edges = [...(document.furniture?.values() ?? [])].flatMap(({ blocks }) => blocks);
      return only([...blocksOf(document), ...edges], 'picture').length;
    };
    expect(pictures(true)).toBe(0);
    // Any other picture under a page stays, in its header, since Word sets the text over that.
    expect(pictures(false)).toBeGreaterThan(0);
  });

  test('a title that two pages share is none, and is not lost', () => {
    const own = () => page([...line('Same title', 60), ...body(84)]);
    const document = read(own(), own());
    for (const at of [0, 1])
      expect(blocksOf(document, at).map(textOfBlock).join(' ')).toContain('Same title');
  });
});

describe('a table', () => {
  const X = [100, 200, 300] as const;
  const cells = [
    ...line('head', 104, 110, false, { colour: 'ffffff' }),
    ...line('more', 104, 210, false, { colour: 'ffffff' }),
    ...line('aa', 128, 110),
    ...line('12', 128, 210),
    ...line('bb', 152, 110),
    ...line('34', 152, 210),
  ];
  const net = [100, 124, 148, 172].map((at) => stroke(X[0], X[2], at));
  const upright = X.map((at): Shape => ({
    box: [at - 1, 99, at + 1, 173],
    colour: '224466',
    isLine: true,
    isRectangle: true,
    picturesBefore: 0,
  }));
  const rules = [...net, ...upright].map(({ box }): Box => box);

  test('has the shades of its cells, their lines and the heights of its rows', () => {
    const shapes = [shade([100, 100, 300, 124], '224466'), ...net, ...upright];
    const [table] = only(blocksOf(read(page(cells, shapes, { rules }))), 'table');
    expect(table?.rows[0]?.map(({ look }) => look?.fill)).toEqual(['224466', '224466']);
    expect(table?.rows[1]?.map(({ look }) => look?.fill)).toEqual([undefined, undefined]);
    expect(table?.rows[1]?.[0]?.look?.borders.top).toMatchObject({ colour: '224466', width: 1 });
    expect(table?.layout?.rowHeights).toEqual([24, 24, 24]);
    const [, top = 0, , bottom = 0] = table?.layout?.box ?? [];
    expect(bottom - top).toBeCloseTo(72, 1);
  });
});

describe('a table with lines between its rows only', () => {
  const rules = [200, 240, 280, 320].map((y): Box => [0, y, 400, y + 1]);
  const letters = [200, 240, 280].flatMap((y, at) => [
    ...line(`name${String(at)}`, y + 5),
    ...line('aaaa bbbb cccc dddd', y + 5, 150),
    ...line('eeee ffff', y + 20, 150),
  ]);

  test('is a table, since the page shows its rows and its columns', () => {
    const drawn = [200, 240, 280, 320].map((y) => stroke(0, 400, y + 0.5));
    const document = read(page(letters, drawn, { rules }));
    const [table] = only(blocksOf(document), 'table');
    expect(table?.rows.map((cells) => cells.map(({ blocks }) => blocks.map(textOfBlock)))).toEqual(
      [0, 1, 2].map((at) => [[`name${String(at)}`], ['aaaa bbbb cccc dddd eeee ffff']]),
    );
    expect(table?.layout?.rowHeights.map(Math.round)).toEqual([40, 40, 40]);
    expect(document.pages[0]?.notes).toEqual([]);
  });

  // Each of them made two lines, and the room in it a row that was given half the height of its neighbour.
  test('has no row in a line that is drawn as a thick stroke', () => {
    const thick = [200, 240, 280, 320].flatMap((y): Box[] => [
      [0, y - 3, 400, y - 3],
      [0, y + 3, 400, y + 3],
    ]);
    const drawn = [200, 240, 280, 320].map((y) => ({ ...stroke(0, 400, y, 3), colour: 'ffffff' }));
    const [table] = only(blocksOf(read(page(letters, drawn, { rules: thick }))), 'table');
    expect(table?.rows).toHaveLength(3);
    expect(table?.layout?.rowHeights.map(Math.round)).toEqual([40, 40, 40]);
  });

  test('is none where a title would be cut by its columns, as over the lines of a chart', () => {
    const title = line('aaaa bbbb cccc dddd eeee ffff gggg', 205, 20);
    const lines = [240, 280, 320].flatMap((y, at) => [
      ...line(`name${String(at)}`, y + 5),
      ...line('aaaa bbbb cccc dddd', y + 5, 150),
      ...line('eeee ffff', y + 20, 150),
    ]);
    const four = [200, 240, 280, 320, 360].map((y): Box => [0, y, 400, y + 1]);
    expect(only(blocksOf(read(page([...title, ...lines], [], { rules: four }))), 'table')).toEqual(
      [],
    );
  });
});

describe('tags', () => {
  const place = (letters: readonly StyledLetter[]): Box => [
    Math.min(...letters.map(({ left }) => left)),
    Math.min(...letters.map(({ top }) => top)),
    Math.max(...letters.map(({ right }) => right)),
    Math.max(...letters.map(({ bottom }) => bottom)),
  ];
  const tag = (name: string, ...children: Tag['children']): Tag => ({ name, children });

  test('several raised numbers after a word all stand on its line', () => {
    // As in "142,143,144,145": only the first is right beside the word. Raised by more than a third of the size.
    const raised = line('142,143,144,145', 212, 40, false, { size: 6, baseline: 218 });
    const own = [...line('aaaa', 214), ...raised, ...line('bbbb cccc dddd eeee', 214, 130)];
    const tags = tag('Document', tag('P', place(own)));
    const [first, ...others] = only(blocksOf(read(page(own, [], { tags }))), 'paragraph');
    expect(others).toEqual([]);
    expect(first?.layout?.lines).toBe(1);
    expect(first?.runs.filter(({ rise }) => rise === 4).map(({ text }) => text.trim())).toEqual([
      '142,143,144,145',
    ]);
  });

  describe('a text that stands upright in a cell', () => {
    const upright = (text: string, x: number, bottom: number) =>
      // Turned back by 270 degrees, what is at (x, y) on the page is at (-y, x).
      line(text, x, -bottom, false, { turn: 270 });
    const rows = [185, 205].map((top) => [
      line('2025', top, 5),
      line('12', top, 180),
      line('14', top, 320),
    ]);
    const heads = [upright('North', 185, 170), upright('South', 325, 170)];
    const boxes: Box[] = [
      [185, 120, 195, 170],
      [325, 120, 335, 170],
    ];

    test('has its place on the page, and says how it is turned', () => {
      const tags = tag(
        'Document',
        tag(
          'Table',
          tag('TR', tag('TD', place(line('Year', 145, 5))), ...boxes.map((box) => tag('TD', box))),
          ...rows.map((cells) => tag('TR', ...cells.map((one) => tag('TD', place(one))))),
        ),
      );
      const letters = [...line('Year', 145, 5), ...heads.flat(), ...rows.flat(2)];
      const [table] = only(blocksOf(read(page(letters, [], { tags }))), 'table');
      const [left, top, right, bottom] = table?.layout?.box ?? [];
      expect([left, top].every((side) => (side ?? -1) >= 0)).toBe(true);
      expect([right, bottom].every((side) => (side ?? 999) <= 400)).toBe(true);
      const [year, north] = table?.rows[0] ?? [];
      expect(year?.look?.turn).toBeUndefined();
      expect(north?.look?.turn).toBe(270);
      const [block] = north?.blocks ?? [];
      const box = block?.kind === 'paragraph' ? block.layout?.box : undefined;
      expect(box?.[1]).toBeCloseTo(120, 0);
      expect(box?.[3]).toBeCloseTo(170, 0);
    });
  });

  test.each([14, 9.5])('lines whose boxes reach %s points into each other stay lines', (by) => {
    const lines = ['aaaa', 'bbbb cccc', 'dddd'].map((text, at) => line(text, 200 + at * 14));
    // Each box is so high that it takes in the next line, as far as it is not wider.
    const high = lines.map((letters): Box => {
      const [left, top, right, bottom] = place(letters);
      return [left, top - by, right, bottom + by];
    });
    const [own] = only(
      blocksOf(read(page(lines.flat(), [], { tags: tag('Document', tag('H1', ...high)) }))),
      'heading',
    );
    expect(textOfBlock(own as Block)).toBe('aaaa bbbb cccc dddd');
    expect(own?.layout).toMatchObject({ lines: 3, lineEnds: [5, 15] });
    expect(own?.layout?.lineHeight).toBeCloseTo(14);
  });

  test('a raised number that the tags give before its line is on that line', () => {
    const [above, own] = [line('aaaa bbbb', 200), line('cccc', 214)];
    const number = line('97', 211.5, 40, false, { size: 6, baseline: 217 });
    // The boxes of the tags are higher than the letters, and that of the number is lower than its line.
    const high = (letters: readonly StyledLetter[], by: number): Box => {
      const [left, top, right, bottom] = place(letters);
      return [left, top - by, right, bottom + by];
    };
    const tags = tag(
      'Document',
      tag('P', high(above, 2.5), tag('Span', high(number, 1)), high(own, 2.5)),
    );
    const [first, ...others] = only(
      blocksOf(read(page([...above, ...number, ...own], [], { tags }))),
      'paragraph',
    );
    expect(others).toEqual([]);
    expect(first?.layout?.lines).toBe(2);
    expect(textOfBlock(first as Block)).toBe('aaaa bbbb cccc97');
  });

  // The names at the left of a chart: read as a justified text they got the room of the shortest one.
  test('lines that begin apart and all end at one place stand at that place', () => {
    const names = [line('kkkk', 300, 60), line('llllll', 314, 40), line('mm', 328, 80)];
    const tags = tag('Document', tag('P', place(body(200))), tag('P', ...names.map(place)));
    const letters = [...body(200), ...names.flat()];
    const own = only(blocksOf(read(page(letters, [], { tags }))), 'paragraph')[1];
    expect(own).toMatchObject({ align: 'end', layout: { lines: 3, firstLine: 0, indentStart: 0 } });
    const column = place(body(200));
    expect(own?.layout?.indentEnd).toBeCloseTo(column[2] - place(names.flat())[2], 0);
  });

  describe('what one tag has at one height is one line', () => {
    const read1 = (
      first: readonly StyledLetter[],
      second: readonly StyledLetter[],
      box: Box = place(second),
    ) => {
      const after = wide(400);
      const text = tag('P', tag('Span', place(first)), tag('Span', box));
      const tags = tag('Document', text, tag('P', place(after)));
      const letters = [...first, ...second, ...after];
      return only(blocksOf(read(page(letters, [], { tags }))), 'paragraph')[0];
    };

    // The box of a tag can be much higher than the letters in it.
    test('with room between its parts, whose tags are not equally high', () => {
      const step = line('10:', 302, 20, false, { size: 8, baseline: 308 });
      const own = line('kkkk llll', 300, 60, false, { baseline: 308 });
      const [left, top, right, bottom] = place(own);
      const text = read1(step, own, [left, top - 5, right, bottom + 5]);
      expect(text?.layout).toMatchObject({ lines: 1, firstLine: 0, indentStart: 20 });
      expect(text?.layout?.tabs).toEqual([{ at: 60, align: 'start' }]);
      expect(textOfBlock(text as Block)).toBe('10:\tkkkk llll');
    });

    test('with a small number above another one', () => {
      const small = { size: 5, baseline: 304 };
      const [above, own] = [line('(0)', 299, 24, false, small), line('H 3   = aaaa', 300)];
      const text = read1(above, own);
      expect(text?.layout?.lines).toBe(1);
      expect(text?.layout?.lineEnds ?? []).toEqual([]);
      expect(textOfBlock(text as Block)).toMatch(/^H 3\(0\)\s= aaaa$/);
    });
  });

  test('a table of one column without lines and shade is only the texts in it', () => {
    const [above, own, more] = [line('kkkk llll', 300), line('mmmm nnnn', 320), line('oooo', 340)];
    const row = (...texts: (readonly StyledLetter[])[]) =>
      tag('TR', tag('TD', ...texts.map((letters) => tag('P', place(letters)))));
    const tags = tag(
      'Document',
      ...[wide(200), wide(214)].map((letters) => tag('P', place(letters))),
      tag('Table', row(above), row(own, more)),
    );
    const letters = [...wide(200), ...wide(214), ...above, ...own, ...more];
    const kinds = (shapes: Shape[]) => blocksOf(read(page(letters, shapes, { tags })));
    const plain = kinds([]);
    expect(only(plain, 'table')).toEqual([]);
    expect(plain.map(textOfBlock).slice(-2)).toEqual(['kkkk llll', 'mmmm nnnn oooo']);
    expect(only(kinds([shade([0, 295, 300, 355], '224466')]), 'table')).toHaveLength(1);
  });

  /** The texts of each cell of a table, and whether they stand in it. */
  function outsideOf(table: Extract<Block, { kind: 'table' }>): string[] {
    const { box, rowHeights } = table.layout ?? { box: [0, 0, 0, 0], rowHeights: [] };
    const width = box[2] - box[0];
    let y = box[1];
    return table.rows.flatMap((cells, row) => {
      const [top, bottom] = [y, (y += rowHeights[row] ?? 0)];
      let nth = 0;
      return cells.flatMap(({ blocks, columnSpan }) => {
        const share = (to: number) =>
          table.columns.slice(0, to).reduce((sum, own) => sum + own, 0) * width;
        const [from, to] = [share(nth), share((nth += columnSpan))];
        const [left, right] =
          table.direction === 'rtl' ? [box[2] - to, box[2] - from] : [box[0] + from, box[0] + to];
        return blocks.flatMap((block) => {
          const own = 'runs' in block ? block.layout?.box : undefined;
          const isIn =
            own !== undefined &&
            own[0] > left - 4 &&
            own[2] < right + 4 &&
            own[1] > top - 4 &&
            own[3] < bottom + 4;
          return isIn ? [] : [textOfBlock(block)];
        });
      });
    });
  }
  const tableOf = (rows: readonly StyledLetter[][][][], shapes: Shape[] = []) => {
    const tags = tag(
      'Document',
      tag(
        'Table',
        ...rows.map((cells) => tag('TR', ...cells.map((one) => tag('TD', ...one.map(place))))),
      ),
    );
    const letters = rows.flat(3);
    const [table] = only(blocksOf(read(page(letters, shapes, { tags }))), 'table');
    if (table === undefined) throw new Error('No table');
    return table;
  };

  test('a table whose cells are tagged from the right is one that is read from there', () => {
    const rows = Array.from({ length: 6 }, (_, at) =>
      [300, 150, 0].map((left, nth) => [
        line(`${'abc'[nth] ?? ''}${String(at)}`, 200 + at * 20, left),
      ]),
    );
    const table = tableOf(rows);
    expect(table.direction).toBe('rtl');
    expect(outsideOf(table)).toEqual([]);
  });

  // Everything after it stood below it in Word, and the table went on to another page.
  test('a row that the tags name before the ones above it stands where the page has it', () => {
    const cells = [300, 330, 360].map((top) => [line('kkkk', top), line('llll mmmm', top, 200)]);
    const row = (own: (readonly StyledLetter[])[] = []) =>
      tag('TR', ...own.map((letters) => tag('TD', place(letters))));
    const tags = tag(
      'Document',
      tag('Table', ...[cells[2], cells[0], cells[1]].map((own) => row(own))),
    );
    const [table] = only(blocksOf(read(page(cells.flat(2), [], { tags }))), 'table');
    const tops = table?.rows.map(([cell]) => {
      const [text] = cell?.blocks ?? [];
      return text?.kind === 'paragraph' ? Math.round(text.layout?.box[1] ?? 0) : undefined;
    });
    expect(tops).toEqual(tops?.toSorted((one = 0, other = 0) => one - other));
    expect(tops).toHaveLength(3);
  });

  test('a row whose cells are tagged in no order has them where they stand', () => {
    const row = (at: number) =>
      [0, 150, 300].map((left) => [line(`${String(left)}x`, 200 + at * 20, left)]);
    const rows = Array.from({ length: 6 }, (_, at) => row(at));
    const [name = [], one = [], other = []] = row(6);
    const table = tableOf([...rows, [one, other, name]]);
    expect(outsideOf(table)).toEqual([]);
    expect(table.rows.at(-1)?.map(({ blocks }) => blocks.map(textOfBlock).join())).toEqual([
      '0x',
      '150x',
      '300x',
    ]);
  });

  test('an empty first column takes no room from the next, whose texts stay in it', () => {
    const rows = Array.from({ length: 6 }, (_, at) => [
      [],
      [line(`name${String(at)}`, 200 + at * 20, 20)],
      // A short head in the middle of its column.
      [at === 0 ? line('hhhh', 200, 220) : line('kkkk llll mmmm nnnn', 200 + at * 20, 90)],
    ]);
    // Alone, and in a frame whose side could pass for that of the empty column.
    const frame = [14, 290].map((left) => shade([left, 195, left + 1, 315], '224466'));
    for (const table of [tableOf(rows), tableOf(rows, frame)]) {
      expect(table.rows.map((cells) => cells.map(({ columnSpan }) => columnSpan))).toEqual(
        rows.map(() => [1, 1, 1]),
      );
      expect(outsideOf(table)).toEqual([]);
    }
  });

  test('a head with fewer cells than columns has each above the columns where it stands', () => {
    const rows = [
      // Tagged as if it stood in the first two columns.
      [[line('over two of them', 200, 150)], [line('d', 200, 450)]],
      ...Array.from({ length: 6 }, (_, at) =>
        [0, 150, 300, 450].map((left) => [line(`x${String(at)}`, 220 + at * 20, left)]),
      ),
    ];
    const table = tableOf(rows);
    expect(outsideOf(table)).toEqual([]);
    expect(table.rows[0]?.map(({ columnSpan }) => columnSpan)).toEqual([1, 2, 1]);
  });

  test('one cell with a text from elsewhere does not move the sides of all others', () => {
    // Without lines, so that only the texts say where the columns are.
    const rows = Array.from({ length: 8 }, (_, at) => [
      line(`name${String(at)}`, 200 + at * 30),
      line(`x${String(at)}`, 200 + at * 30, 150),
      line(`y${String(at)}`, 200 + at * 30, 300),
    ]);
    // The tags put the words of a note below into a cell of the third row.
    const stray = line('note far below', 460);
    const tags = tag(
      'Document',
      tag(
        'Table',
        ...rows.map((cells, at) =>
          tag(
            'TR',
            ...cells.map((letters, nth) =>
              tag('TD', place(letters), ...(at === 2 && nth === 1 ? [place(stray)] : [])),
            ),
          ),
        ),
      ),
    );
    const letters = [...rows.flat(2), ...stray];
    const [table] = only(blocksOf(read(page(letters, [], { tags }))), 'table');
    const [left, top, right] = table?.layout?.box ?? [0, 0, 0];
    let x = left;
    const sides = table?.columns.map((share) => (x += share * (right - left))) ?? [];
    expect(sides[0]).toBeGreaterThan(50);
    expect(sides[0]).toBeLessThan(150);
    expect(sides[1]).toBeGreaterThan(170);
    expect(sides[1]).toBeLessThan(300);
    let y = top;
    const ends = table?.layout?.rowHeights.map((height) => (y += height)) ?? [];
    for (const [at, end] of ends.slice(0, -1).entries()) {
      expect(end).toBeGreaterThan(200 + at * 30 + 6);
      expect(end).toBeLessThan(200 + (at + 1) * 30 + 4);
    }
  });

  test('a raised sign in a tag of a table stays in its word', () => {
    // Too large for a small number of the page, as the notes in the tables of some files are.
    const raised = { size: 8.1, baseline: 304 };
    const own = [...line('(', 300), ...line('4', 296, 10, false, raised), ...line(')', 300, 18.1)];
    const other = [...line('kkkk', 300, 200), ...line('e', 296, 240, false, raised)];
    const rows = [0, 1].map((at) =>
      tag('TR', ...[0, 200].map((left) => tag('TD', place(line('mmmm', 320 + at * 20, left))))),
    );
    const letters = [0, 1].flatMap((at) =>
      [0, 200].flatMap((left) => line('mmmm', 320 + at * 20, left)),
    );
    const tags = tag(
      'Document',
      tag('Table', tag('TR', tag('TD', place(own)), tag('TD', place(other))), ...rows),
    );
    const [table] = only(
      blocksOf(read(page([...own, ...other, ...letters], [], { tags }))),
      'table',
    );
    const cells = table?.rows[0]?.map(({ blocks }) => blocks);
    expect(cells?.map((blocks) => blocks.map(textOfBlock))).toEqual([['(4)'], ['kkkke']]);
    const [first] = only(cells?.[0] ?? [], 'paragraph');
    expect(first?.runs.map(({ rise }) => rise)).toEqual([undefined, 4, undefined]);
  });

  test('a sign much smaller than its item is the label, and no line of its own', () => {
    // It stands higher than the line of the text, and its tag is one of its own.
    const items = [300, 330].map((top) => [
      line('●', top - 1, 0, false, { size: 5, bottom: top + 4, baseline: top + 3 }),
      line('kkkk llll', top, 30),
      line('mmmm', top + 14, 30),
    ]);
    const tags = tag(
      'Document',
      tag('L', ...items.map((own) => tag('LI', tag('LBody', ...own.map(place))))),
    );
    const [list] = only(blocksOf(read(page(items.flat(2), [], { tags }))), 'list');
    expect(list?.items.map(({ label }) => label)).toEqual(['●', '●']);
    expect(list?.items.map(({ runs }) => runs.map(({ text }) => text).join(''))).toEqual([
      'kkkk llll mmmm',
      'kkkk llll mmmm',
    ]);
    expect(list?.items.map(({ layout }) => layout?.lines)).toEqual([2, 2]);
  });

  test('a small "o" of another font is the sign of an item, and does not stand in its text', () => {
    const item = (top: number, sign: Partial<StyledLetter>) => [
      ...line('o', top, 0, false, sign),
      ...line('kkkk llll', top, 30),
    ];
    const listOf = (sign: Partial<StyledLetter>) => {
      const own = [item(300, sign), item(320, sign)];
      const tags = tag(
        'Document',
        tag('L', ...own.map((letters) => tag('LI', tag('LBody', place(letters))))),
      );
      return only(blocksOf(read(page(own.flat(), [], { tags }))), 'list')[0]?.items;
    };
    const signs = listOf({ look: { font: 1 } });
    expect(signs?.map(({ label }) => label)).toEqual(['o', 'o']);
    expect(signs?.map(({ runs }) => runs.map(({ text }) => text).join(''))).toEqual([
      'kkkk llll',
      'kkkk llll',
    ]);
    // In the font of the text it can be a word.
    expect(listOf({})?.map(({ label }) => label)).toEqual(['•', '•']);
  });

  test('whose texts lie over each other are not used, since nobody could write them in their places', () => {
    const rows = Array.from({ length: 6 }, (_, at) => [
      line('kkkk llll', 200 + at * 20),
      line(String(at + 1), 200 + at * 20, 300),
    ]);
    // Each number is in the paragraph of the line below it.
    const tags = tag(
      'Document',
      ...rows.map(([name = []], at) =>
        tag('P', ...(at === 0 ? [] : [place(rows[at - 1]?.[1] ?? [])]), place(name)),
      ),
      tag('P', place(rows[5]?.[1] ?? [])),
    );
    const document = read(page(rows.flat(2), [], { tags }));
    expect(document.pages[0]?.source).toBe('places');
    expect(blocksOf(document).map(textOfBlock).join('\n').split('\n')).toEqual(
      rows.map((_, at) => `kkkk llll\t${String(at + 1)}`),
    );
  });

  test('one paragraph with the words of a whole chart is as bad as many', () => {
    const rows = Array.from({ length: 6 }, (_, at) => [
      line(`${String(at)}0`, 200 + at * 20),
      line(`a${String(at)}`, 200 + at * 20, 300),
    ]);
    const words = [5, 3, 4, 1, 2, 0].flatMap((at) => (rows[at] ?? []).map(place));
    const tags = tag('Document', tag('P', ...words));
    const document = read(page(rows.flat(2), [], { tags }));
    expect(document.pages[0]?.source).toBe('places');
  });

  test('a foot of the page that the tags name first comes last, and costs no table its rows', () => {
    const foot = line('kkkk llll', 700);
    const texts = [wide(200), wide(240), wide(280)];
    // Close together, so that the places alone would not part them.
    const rows = [320, 332, 344].map((top) => [line('name', top), line('value', top, 200)]);
    const tags = tag(
      'Document',
      ...[foot, ...texts].map((letters) => tag('P', place(letters))),
      tag('Table', ...rows.map((cells) => tag('TR', ...cells.map((one) => tag('TD', place(one)))))),
    );
    const document = read(page([...foot, ...texts.flat(), ...rows.flat(2)], [], { tags }));
    expect(document.pages[0]?.source).toBe('tags');
    expect(blocksOf(document).map(({ kind }) => kind)).toEqual([
      ...['paragraph', 'paragraph', 'paragraph'],
      ...['table', 'paragraph'],
    ]);
    expect(textOfBlock(blocksOf(document).at(-1) as Block)).toBe('kkkk llll');
  });

  test('a text at the foot that stands before most others counts for each of them', () => {
    const rows = Array.from({ length: 8 }, (_, at) => line('kkkk llll mmmm', 200 + at * 30));
    const foot = line('nnnn oooo', 460);
    const tags = tag(
      'Document',
      ...[...rows.slice(0, 1), foot, ...rows.slice(1)].map((letters) => tag('P', place(letters))),
    );
    const document = read(page([...foot, ...rows.flat()], [], { tags }));
    expect(document.pages[0]?.source).toBe('places');
    expect(blocksOf(document).map(textOfBlock).at(-1)).toBe('nnnn oooo');
  });

  test('one table that goes down the page three times side by side is three, in columns', () => {
    const parts = [0, 170, 340].map((left) =>
      Array.from({ length: 6 }, (_, at) => [
        line(`a${String(at)}`, 200 + at * 20, left),
        line(`b${String(at)}`, 200 + at * 20, left + 60),
      ]),
    );
    const tags = tag(
      'Document',
      tag(
        'Table',
        ...parts
          .flat()
          .map((cells) => tag('TR', ...cells.map((letters) => tag('TD', place(letters))))),
      ),
    );
    const document = read(page(parts.flat(3), [], { tags }));
    const sections = document.pages[0]?.sections ?? [];
    expect(sections.map(({ columns }) => columns)).toEqual([3]);
    const tables = only(blocksOf(document), 'table');
    expect(tables.map(({ rows }) => rows.length)).toEqual([6, 6, 6]);
    expect(tables.flatMap(outsideOf)).toEqual([]);
  });

  test('a table over the whole page above three side by side is no part of the first', () => {
    const wideRows = [200, 220].map((top) => [line('top left', top, 0), line('right', top, 440)]);
    const parts = [0, 170, 340].map((left) =>
      Array.from({ length: 6 }, (_, at) =>
        [0, 60].map((more) => line(`a${String(at)}`, 260 + at * 20, left + more)),
      ),
    );
    const tableTag = (rows: StyledLetter[][][]) =>
      tag('Table', ...rows.map((cells) => tag('TR', ...cells.map((one) => tag('TD', place(one))))));
    const tags = tag('Document', tableTag(wideRows), tableTag(parts.flat()));
    const document = read(page([...wideRows, ...parts.flat()].flat(2), [], { tags }));
    expect(document.pages[0]?.sections.map(({ columns }) => columns)).toEqual([1, 3]);
  });

  test('the head of the next table in the last cell of one stands above the next one', () => {
    const head = [line('hhhh', 200, 170)];
    const parts = [0, 170].map((left) =>
      Array.from({ length: 6 }, (_, at) =>
        [0, 60].map((more) => line(`a${String(at)}`, 220 + at * 20, left + more)),
      ),
    );
    const above = [line('hhhh', 200, 0), line('iiii', 200, 60)];
    const rows = [above, ...parts.flat()].map((cells) => cells.map((one) => [place(one)]));
    rows[6]?.[1]?.push(...head.map(place));
    const tags = tag(
      'Document',
      tag('Table', ...rows.map((cells) => tag('TR', ...cells.map((own) => tag('TD', ...own))))),
    );
    const document = read(page([...above, ...head, ...parts.flat(2)].flat(), [], { tags }));
    const tables = only(blocksOf(document), 'table');
    expect(tables.map(({ rows: own }) => own.length)).toEqual([7, 7]);
    expect(tables[1]?.rows[0]?.map(({ blocks }) => blocks.map(textOfBlock))).toEqual([
      ['hhhh'],
      [],
    ]);
    expect(tables.flatMap(outsideOf)).toEqual([]);
  });

  test('that go down the page three times side by side are columns, as in an index', () => {
    // Its entries reach so far that no room is left all the way down, which is what the places go by.
    const column = (from: number) =>
      Array.from({ length: 9 }, (_, at) =>
        line(at % 3 === 1 ? 'aaaa bbbb cccc' : 'aaaa 12', 230 + at * 12, from),
      );
    const title = line('dddd eeee ffff gggg hhhh iiii jjjj kkkk llll', 200);
    const wide = line('mmmm nnnn oooo pppp qqqq rrrr ssss tttt uuuu', 360);
    const columns = [0, 142, 284].map(column);
    const tags = tag(
      'Document',
      ...[title, ...columns.flat(), wide].map((letters) => tag('P', place(letters))),
    );
    const letters = [...title, ...columns.flat(2), ...wide];
    const [own] = read(page(letters, [], { tags })).pages;
    expect(own?.source).toBe('tags');
    expect(own?.sections.map((section) => section.columns)).toEqual([1, 3, 1]);
    expect(own?.sections[1]?.places?.map(([left]) => left)).toEqual([0, 142, 284]);
    expect(own?.sections.map(({ blocks }) => blocks.length)).toEqual([1, 27, 1]);
  });

  test('a text whose tags put the foot of the page to its end is parted there', () => {
    const own = [wide(200), wide(214), line('iiii.', 228)];
    const foot = line('kkkk llll', 700);
    const tags = tag('Document', tag('P', ...[...own, foot].map(place)));
    const document = read(page([...own, foot].flat(), [], { tags }));
    const last = blocksOf(document).at(-1);
    expect(last === undefined ? '' : textOfBlock(last)).toBe('kkkk llll');
    // It is another text, and does not go on from the one above.
    expect(last).not.toHaveProperty('continues');
  });

  test('a text of the second column with the foot of the page is parted there too', () => {
    const column = (from: number, count: number) =>
      Array.from({ length: count }, (_, at) => line('aaaa bbbb cccc', 200 + at * 14, from));
    const [left, right] = [column(0, 8), column(250, 7)];
    const foot = line('kkkk llll', 200 + 9 * 14, 0);
    const tags = tag(
      'Document',
      tag('P', ...left.map(place)),
      tag('P', ...[...right, foot].map(place)),
    );
    const document = read(page([...left, ...right, foot].flat(), [], { tags }));
    const last = blocksOf(document).at(-1);
    expect(last === undefined ? '' : textOfBlock(last)).toBe('kkkk llll');
  });

  test('are used where they stand below each other', () => {
    const [one, other] = [body(200), body(300)];
    const tags = tag('Document', tag('P', place(one)), tag('H2', place(other)));
    expect(read(page([...one, ...other], [], { tags })).pages[0]?.source).toBe('tags');
  });
});

describe('columns', () => {
  test('are as wide on every page as where their lines are longest', () => {
    const column = (text: string, from: number) =>
      Array.from({ length: 8 }, (_, at) => line(text, 200 + at * 14, from)).flat();
    const [long, short] = ['aaaa bbbb cccc dddd', 'aaaa bbbb cccc ddd'];
    const pages = [long, long, short].map((text) =>
      page([...column(text, 0), ...column(text, 250)]),
    );
    const places = read(...pages).pages.map(({ sections }) =>
      sections[0]?.places?.map(([left, , right]) => [left, right]),
    );
    expect(places).toEqual(
      pages.map(() => [
        [0, 190],
        [250, 440],
      ]),
    );
  });

  test('a large heading in one does not draw two lines of the next into one', () => {
    const column = (from: number, sign: string) =>
      Array.from({ length: 12 }, (_, at) =>
        line(`${sign}${String(at % 10)}aa bbbb cccc dddd`, 200 + at * 10, from),
      );
    const left = column(0, 'l').filter((_, at) => at < 4 || at > 6);
    const heading = line('gggg hhhh', 241, 0, false, { size: 15 });
    const letters = [...left.flat(), ...heading, ...column(250, 'r').flat()];
    const text = blocksOf(read(page(letters)))
      .map(textOfBlock)
      .join(' ');
    for (let at = 0; at < 10; at++) expect(text).toContain(`r${String(at)}aa bbbb cccc dddd`);
  });

  test('say where they stand, and a text that goes on in the next one is parted', () => {
    const short = 'aaaa bbbb cccc dddd';
    const column = (from: number, count: number) =>
      Array.from({ length: count }, (_, at) => line(short, 200 + at * 14, from)).flat();
    const [section] = read(page([...column(0, 8), ...column(250, 7)])).pages[0]?.sections ?? [];
    expect(section?.columns).toBe(2);
    expect(section?.places?.map(([left]) => left)).toEqual([0, 250]);
    const own = only(section?.blocks ?? [], 'paragraph');
    expect(own.map(({ continues }) => continues)).toEqual([undefined, true]);
  });
});
