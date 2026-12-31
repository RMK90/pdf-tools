import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it, test } from 'vitest';
import {
  blocksProblems,
  textOfBlock,
  type Block,
  type Box,
  type DocumentBlocks,
  type FontFacts,
  type Furniture,
  type ListItem,
  type PageBlocks,
  type PageLayout,
  type Paragraph,
  type PictureBlock,
  type Rule,
  type Run,
  type Table,
  type TextLayout,
} from '@pdf-tools/reading';
import { arabicDocument, englishDocument, madePicture, makerOf, mixedDocument } from '../made.ts';
import { checkDocx } from '../read/check.ts';
import { arabicWidths } from './font-widths.ts';
import { byScript, Fonts, knownFont } from './fonts.ts';
import { fitOf, linesOf } from './fit.ts';
import { writeLayoutDocx } from './write.ts';

const en = makerOf('ltr');
const ar = makerOf('rtl');
const COLUMN: Box = [72, 90, 523, 700];

const filesOf = (document: DocumentBlocks) => {
  const files = unzipSync(writeLayoutDocx(document));
  return (name: string) => strFromU8(files[name] ?? new Uint8Array());
};
const bodyOf = (document: DocumentBlocks) => filesOf(document)('word/document.xml');
const paragraphs = (xml: string) => [...xml.matchAll(/<w:p>.*?<\/w:p>/g)].map(([own]) => own);

function at<Own extends Paragraph>(own: Own, top: number, more: Partial<TextLayout> = {}): Own {
  const [lineHeight, lines] = [more.lineHeight ?? 14, more.lines ?? 1];
  const box: Box = [COLUMN[0], top, COLUMN[2], top + lineHeight * lines];
  const plain = { indentStart: 0, indentEnd: 0, firstLine: 0, before: 0, after: 0, tabs: [] };
  return { ...own, layout: { box, ...plain, lineHeight, lines, ...more } };
}
const page = (
  number: number,
  blocks: readonly Block[],
  layout: Partial<PageLayout> = {},
  more: Partial<PageBlocks> = {},
): PageBlocks => ({
  ...{ page: number, width: 595, height: 842, source: 'places', leftOut: [], notes: [] },
  sections: [{ columns: 1, direction: 'ltr', blocks, places: [COLUMN] }],
  layout: { content: COLUMN, ...layout },
  ...more,
});
const documentOf = (
  pages: readonly PageBlocks[],
  more: Partial<DocumentBlocks> = {},
): DocumentBlocks => ({ pages, pictures: new Map(), ...more });

describe('places', () => {
  test('the room above a block is what lies between it and the one before', () => {
    const [first = '', second = ''] = paragraphs(
      bodyOf(documentOf([page(0, [at(en.says('One'), 90), at(en.says('Two'), 125)])])),
    );
    expect(first).toContain('<w:spacing w:line="280" w:lineRule="exact"/>');
    // It ends at 104, and the next begins at 125.
    expect(second).toContain('<w:spacing w:before="420" w:line="280" w:lineRule="exact"/>');
  });

  test('a block that came out too high moves the next one no further than it has to', () => {
    const xml = paragraphs(
      bodyOf(
        documentOf([
          page(0, [
            at(en.says('One'), 90, { lines: 3 }),
            at(en.says('Two'), 129),
            at(en.says('Three'), 160),
          ]),
        ]),
      ),
    );
    expect(xml[1]).not.toContain('w:before');
    // 90 and four lines are 146.
    expect(xml[2]).toContain('w:before="280"');
  });

  test('of two texts beside each other the larger one runs, and the other has its own place', () => {
    const beside: Box = [400, 92, 460, 106];
    const xml = bodyOf(
      documentOf([
        page(0, [
          at(en.says('Note'), 92, { box: beside }),
          at(en.says('Long'), 90, { lines: 4 }),
          at(en.says('After'), 160),
        ]),
      ]),
    );
    const [box = ''] = /<w:txbxContent>.*?<\/w:txbxContent>/.exec(xml) ?? [];
    expect(box).toContain('Note');
    expect(xml).toContain(`<wp:posOffset>${String(92 * 12_700)}</wp:posOffset>`);
    const running = xml.replace(/<mc:AlternateContent.*?<\/mc:AlternateContent>/g, '');
    expect(running).not.toContain('Note');
    expect(running.indexOf('Long')).toBeLessThan(running.indexOf('After'));
    // It belongs to its page, and is in the text that is checked.
    expect(xml.indexOf('Page_1')).toBeLessThan(xml.indexOf('txbxContent'));
    expect(xml).toMatch(/w:before="280"[^>]*>.*After/);
  });

  test('the words of a drawing stand where they are drawn, since they lie across each other', () => {
    const drawing = { kind: 'picture', picture: 1, box: [80, 80, 300, 200], stands: 'behind' };
    const word = (text: string, left: number, top: number) =>
      at(en.says(text), top, { box: [left, top, left + 40, top + 8], lineHeight: 8 });
    const words = [word('East', 90, 100), word('West', 200, 102), word('North', 90, 104.5)];
    const says = (...blocks: Block[]) =>
      bodyOf(
        documentOf([page(0, [...blocks, word('Below', 90, 150), at(en.says('After'), 220)])], {
          pictures: new Map([[1, madePicture(4, 2)]]),
        }),
      ).replace(/<mc:AlternateContent.*?<\/mc:AlternateContent>/g, '');
    const running = says(drawing as unknown as Block, ...words);
    for (const own of ['East', 'West', 'North']) expect(running).not.toContain(own);
    expect(running).toContain('Below');
    // Without a drawing only those that lie far across each other have to.
    const near = [word('East', 90, 100), word('West', 200, 106.5)];
    expect(says(...near)).toContain('West');
    expect(says(drawing as unknown as Block, ...near)).not.toContain('West');
  });

  // The lines of a chart look like a table. Its rows grew with the words in them, and pushed the page over.
  test('a table over a drawing whose words lie across each other is words and lines', () => {
    const drawing = { kind: 'picture', picture: 1, box: [80, 80, 300, 300], stands: 'behind' };
    const word = (text: string, left: number, top: number) =>
      at(en.says(text), top, {
        ...{ box: [left, top, left + 30, top + 8], lineHeight: 8, indentStart: left - 100 },
      });
    const line = { width: 1, colour: '1f4f78', style: 'solid' as const };
    const look = {
      borders: { top: line, bottom: line, start: line, end: line },
      padding: { top: 0, bottom: 0, start: 0, end: 0 },
      vertical: 'top' as const,
    };
    const row = (top: number, name: string) => [
      {
        ...{ columnSpan: 1, rowSpan: 1, look },
        blocks: [word(`${name} one`, 110, top), word(`${name} two`, 150, top + 4)],
      },
    ];
    const chart = (rows: Table['rows']): Table => ({
      ...{ kind: 'table', direction: 'ltr', columns: [1], headRows: 0, rows },
      layout: { box: [100, 100, 250, 100 + rows.length * 20], rowHeights: rows.map(() => 20) },
    });
    const written = (...blocks: Block[]) =>
      bodyOf(documentOf([page(0, blocks)], { pictures: new Map([[1, madePicture(4, 2)]]) }));
    const behind = drawing as unknown as Block;
    const xml = written(behind, chart([row(100, 'East'), row(120, 'West')]));
    expect(xml).not.toContain('<w:tbl>');
    // Each stands where the page has it, and the lines are drawn: three across, and two sides of two rows.
    const boxes = [
      ...xml.matchAll(/<wp:posOffset>(\d+)<.{1,900}?<w:txbxContent>.*?w:left="(\d+)"/g),
    ].map(([, box, indent]) => Math.round(Number(box) / 12_700 + Number(indent) / 20));
    expect(boxes).toEqual([110, 150, 110, 150]);
    expect(xml.match(/prst="line"|<w:pBdr>/g)).toHaveLength(7);
    // One such cell is a table with a note in it, and without a drawing it is no chart.
    expect(written(behind, chart([row(100, 'East')]))).toContain('<w:tbl>');
    expect(written(chart([row(100, 'East'), row(120, 'West')]))).toContain('<w:tbl>');
  });

  // The strokes at the points of a chart made rows of four points, which grew with the figures in them.
  test('a table whose rows are lower than its letters keeps its shade, and its words their places', () => {
    const look = {
      borders: { top: undefined, bottom: undefined, start: undefined, end: undefined },
      padding: { top: 0, bottom: 0, start: 0, end: 0 },
      ...{ vertical: 'top' as const, fill: 'ebebec' },
    };
    const chart = (height: number): Table => ({
      ...{ kind: 'table', direction: 'ltr', columns: [0.5, 0.5], headRows: 0 },
      rows: [0, 1, 2, 3].map((row) => {
        const top = 100 + row * height;
        const box: Box = [110 + row * 30, top, 130 + row * 30, top + 10];
        const word = at(en.says(String(40 + row)), top, { box, lineHeight: 10 });
        return [
          { columnSpan: 1, rowSpan: 1, look, blocks: [word] },
          { columnSpan: 1, rowSpan: 1, look, blocks: [] },
        ];
      }),
      layout: {
        box: [100, 100, 300, 100 + 4 * height],
        rowHeights: [height, height, height, height],
      },
    });
    const written = (height: number) => bodyOf(documentOf([page(0, [chart(height)])]));
    const inTable = (xml: string) => /<w:tbl>.*<\/w:tbl>/s.exec(xml)?.[0] ?? '';
    const net = written(4);
    expect(inTable(net).match(/w:fill="ebebec"/gi)).toHaveLength(8);
    expect(inTable(net)).not.toMatch(/<w:t[ >]/);
    expect(net.match(/<w:txbxContent>/g)).toHaveLength(4);
    expect(inTable(written(12)).match(/<w:t[ >]/g)).toHaveLength(4);
  });

  // In a scan the scraps of a table stand close: one below the other they are higher than the page.
  test('what would push a page over its end gets its place, and all else stays in the text', () => {
    const scraps = (count: number, step: number): Block[] =>
      Array.from({ length: count }, (_, nth) =>
        at(en.says(`Scrap ${String(nth)}`), 100 + nth * step, { lineHeight: 10 }),
      );
    const list: Block = {
      ...{ kind: 'list', direction: 'ltr' },
      items: Array.from({ length: 100 }, (_, nth): ListItem => {
        const { layout, runs } = at(en.says('Item'), 100 + nth * 7, { lineHeight: 10 });
        return {
          ...{ depth: 0, label: '-', direction: 'ltr', align: 'start', runs },
          ...(layout === undefined ? {} : { layout }),
        };
      }),
    };
    const inText = (...blocks: Block[]) => {
      const xml = bodyOf(documentOf([page(0, blocks)]));
      const own = xml.replace(/<w:txbxContent>.*?<\/w:txbxContent>/gs, '');
      return own.match(/Scrap|Item/g)?.length ?? 0;
    };
    // 100 lines of 10 points on a page of 842.
    expect(inText(list)).toBeLessThan(76);
    expect(inText(list)).toBeGreaterThan(40);
    expect(inText(...scraps(100, 7))).toBeLessThan(76);
    // Laps this small are no fault.
    expect(inText(...scraps(50, 9.9))).toBe(50);
  });

  test('of two pictures behind the text the one drawn first is written first', () => {
    const behind = (box: Box) => ({ kind: 'picture', picture: 1, box, stands: 'behind' }) as const;
    const xml = bodyOf(
      documentOf(
        [page(0, [behind([90, 200, 140, 220]), behind([80, 100, 300, 300]), at(en.says(), 90)])],
        { pictures: new Map([[1, madePicture(4, 2)]]) },
      ),
    );
    const wide = [...xml.matchAll(/<wp:extent cx="(\d+)"/g)].map(([, cx]) => Number(cx) / 12_700);
    expect(wide).toEqual([50, 220]);
  });

  test('pictures lie over each other as the page draws them, in whatever order they are written', () => {
    const own = (box: Box, layer: number) =>
      ({ kind: 'picture', picture: 1, box, stands: 'behind', layer }) as const;
    const rule = { kind: 'rule', box: [90, 150, 90, 300], width: 1, colour: '1f4f78' } as const;
    const blocks = [own([90, 200, 140, 220], 1), own([80, 100, 300, 300], 0), rule];
    const xml = bodyOf(
      documentOf([page(0, [...blocks, at(en.says(), 90)])], {
        pictures: new Map([[1, madePicture(4, 2)]]),
      }),
    );
    const heights = [...xml.matchAll(/relativeHeight="(\d+)".*?<wp:extent cx="(\d+)"/g)].map(
      ([, height, cx]) => [Number(cx) / 12_700, Number(height)] as const,
    );
    const from = (wide: number) => heights.find(([own]) => own === wide)?.[1] ?? 0;
    expect(from(50)).toBeGreaterThan(from(220));
    expect(from(0)).toBeGreaterThan(from(50));
    // Word does not keep the order of small numbers.
    expect(Math.min(...heights.map(([, height]) => height))).toBeGreaterThan(251_000_000);
  });

  test('items of one list that stand beside each other are two lists', () => {
    const item = (label: string, left: number, top: number) => ({
      ...{ ...en.says(`Item ${label}`), label: '•', depth: 0 },
      layout: at(en.says(), top, { box: [left, top, left + 90, top + 14] }).layout,
    });
    const list = {
      ...{ kind: 'list', direction: 'ltr' },
      items: [item('a', 90, 100), item('b', 90, 114), item('c', 290, 100), item('d', 290, 114)],
    } as unknown as Block;
    const xml = bodyOf(documentOf([page(0, [list, at(en.says('After'), 140)])]));
    const running = xml.replace(/<mc:AlternateContent.*?<\/mc:AlternateContent>/g, '');
    expect(running.match(/Item ./g)).toEqual(['Item a', 'Item b']);
    expect(xml).toContain('Item d');
  });

  test('a text that reaches over the edge of the page hangs there', () => {
    const giant = at(en.says('Giant'), 760, { box: [72, 760, 500, 844], lineHeight: 84 });
    const xml = bodyOf(documentOf([page(0, [at(en.says('Text'), 90), giant])]));
    const running = xml.replace(/<mc:AlternateContent.*?<\/mc:AlternateContent>/g, '');
    expect(running).not.toContain('Giant');
    expect(xml).toContain('Giant');
  });

  // A heading larger than its page: Word gave it two lines, and what is below went to the next page.
  test('one line that reaches over the side of the page hangs there', () => {
    const isRunning = (box: Box, more: Partial<TextLayout> = {}) => {
      const own = at(en.says('Giant'), box[1], { box, lineHeight: 84, ...more });
      const xml = bodyOf(documentOf([page(0, [at(en.says('Text'), 90), own])]));
      expect(xml).toContain('Giant');
      return xml.replace(/<mc:AlternateContent.*?<\/mc:AlternateContent>/g, '').includes('Giant');
    };
    expect(isRunning([20, 400, 612, 484])).toBe(false);
    expect(isRunning([-9, 400, 500, 484])).toBe(false);
    expect(isRunning([20, 400, 590, 484])).toBe(true);
    expect(isRunning([20, 400, 612, 568], { lines: 2 })).toBe(true);
  });

  test('two shaded texts far from each other are two shades, and near ones are one', () => {
    const shaded = (text: string, top: number) => at(en.says(text), top, { fill: 'cccccc' });
    const between = (top: number) => {
      const xml = bodyOf(documentOf([page(0, [shaded('One', 90), shaded('Two', top)])]));
      // Word shades the room above a text, too, if the text before it has the same shade.
      return paragraphs(xml).map((own) => own.includes('w:fill="cccccc"'));
    };
    expect(between(110)).toEqual([true, true]);
    expect(between(200)).toEqual([true, false, true]);
  });

  test('columns stay columns where nothing but such a text comes after them', () => {
    const giant = at(en.says('Giant'), 760, { box: [72, 760, 500, 844], lineHeight: 84 });
    const places: Box[] = [
      [72, 90, 290, 700],
      [310, 90, 523, 700],
    ];
    const sections = [
      {
        ...{ columns: 2, direction: 'ltr' as const, places },
        blocks: places.map((box) => at(en.says('Text'), 90, { box: [box[0], 90, box[2], 104] })),
      },
      {
        ...{ columns: 1, direction: 'ltr' as const, places: [[72, 700, 523, 844] as Box] },
        blocks: [giant],
      },
    ];
    const other = page(1, [at(en.says('Next'), 90)], {}, { width: 900 });
    const xml = bodyOf(documentOf([page(0, [], {}, { sections }), other]));
    expect(xml.match(/<w:sectPr>/g)).toHaveLength(3);
    expect(xml.indexOf('w:num="2"')).toBeGreaterThan(0);
  });

  test('a page without room below its text keeps it to its end', () => {
    const picture: PictureBlock = {
      ...{ kind: 'picture', picture: 1, box: [72, 400, 523, 842], stands: 'line' },
    };
    const xml = bodyOf(
      documentOf([page(0, [at(en.says('Text'), 90), picture]), page(1, [])], {
        pictures: new Map([[1, madePicture(4, 4)]]),
      }),
    );
    // Of 0, Word would make as much as the footer needs.
    expect(Number(/w:bottom="(-?\d+)"/.exec(xml)?.[1])).toBeLessThan(0);
  });

  test('a picture that text stands on is behind it', () => {
    const picture: PictureBlock = {
      ...{ kind: 'picture', picture: 1, box: [72, 80, 523, 400], stands: 'line' },
    };
    const xml = bodyOf(
      documentOf([page(0, [picture, at(en.says('On it'), 100)])], {
        pictures: new Map([[1, madePicture(8, 8)]]),
      }),
    );
    expect(xml).toContain('behindDoc="1"');
    expect(xml).not.toContain('<wp:inline');
  });

  test('light letters on a bar stay light, and those beside it are as dark as they were', () => {
    const bar: Rule = {
      ...{ kind: 'rule', box: [72, 97, 110, 97], width: 16, colour: '000000' },
    };
    const words = en.says('Part');
    const runs = words.runs.flatMap((run) => [
      { ...run, text: 'Part I ', colour: 'ffffff' },
      { ...run, text: 'Certification' },
    ]);
    const colours = (...before: Block[]) =>
      [
        ...bodyOf(documentOf([page(0, [...before, at({ ...words, runs }, 90)])])).matchAll(
          /<w:color w:val="(\w+)"/g,
        ),
      ].map(([, colour]) => colour);
    expect(colours(bar)).toEqual(['ffffff']);
    expect(colours()).toEqual([]);
    // One that stands elsewhere on the page changes nothing.
    expect(colours({ ...bar, box: [72, 297, 110, 297] })).toEqual([]);
  });

  test('a line belongs to its column, and what comes after it may stand further left', () => {
    const columns: Box[] = [
      [72, 90, 280, 700],
      [310, 90, 523, 700],
    ];
    const line: Rule = {
      ...{ kind: 'rule', box: [400, 80, 400, 85], width: 1, colour: '000000', before: 0 },
    };
    const own = { box: [72, 90, 270, 104] as Box };
    const xml = bodyOf(
      documentOf([
        page(
          0,
          [],
          {},
          {
            sections: [
              {
                ...{ columns: 2, direction: 'ltr', places: columns },
                blocks: [line, at(en.says('Left'), 90, own)],
              },
            ],
          },
        ),
      ]),
    );
    expect(xml.indexOf('Left')).toBeLessThan(xml.indexOf('w:type="column"'));
  });

  test('every page begins one, also one that begins further down or holds nothing', () => {
    const xml = paragraphs(
      bodyOf(
        documentOf([
          page(0, [at(en.says('One'), 90)]),
          page(1, [at(en.says('Two'), 90)]),
          page(2, []),
          page(3, [at(en.says('Four'), 290)]),
        ]),
      ),
    );
    expect(xml.map((own) => own.includes('<w:pageBreakBefore'))).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
    // Word would leave out the room above the first paragraph of a page.
    expect(xml[3]).toContain('w:line="4000" w:lineRule="exact"');
    expect(xml[4]).toContain('Four');
  });

  test('a paragraph that goes on is one, with the end of the page inside', () => {
    const xml = paragraphs(
      bodyOf(
        documentOf([
          page(0, [at(en.says('One goes '), 686)]),
          page(1, [at({ ...en.says('on here.'), continues: true }, 90), at(en.says('Two'), 104)]),
        ]),
      ),
    );
    expect(xml).toHaveLength(2);
    expect(xml[0]).toMatch(/One goes.*<w:br w:type="page"\/>.*Page_2.*on here\./);
  });

  test('it is two where it goes on further in, since one paragraph has one side', () => {
    const further: Box = [172, 90, 523, 104];
    const xml = paragraphs(
      bodyOf(
        documentOf([
          page(0, [at(en.says('One goes '), 686)]),
          page(1, [
            at({ ...en.says('on here.'), continues: true }, 90, { box: further, indentStart: 100 }),
          ]),
        ]),
      ),
    );
    expect(xml).toHaveLength(2);
    expect(xml[1]).toContain('<w:ind w:left="2000"/>');
  });

  test('and two where the last one was another text, with other lines', () => {
    const xml = paragraphs(
      bodyOf(
        documentOf([
          page(0, [at(en.says('A note.'), 686, { lineHeight: 8 })]),
          page(1, [at({ ...en.says('on here.'), continues: true }, 90)]),
        ]),
      ),
    );
    expect(xml).toHaveLength(2);
  });

  test('a page has all the room below its text that nothing else needs', () => {
    const lower = (more: Partial<DocumentBlocks>, layout: Partial<PageLayout> = {}) =>
      Number(
        /w:bottom="(-?\d+)"/.exec(
          bodyOf(documentOf([page(0, [at(en.says('One'), 90)], layout)], more)),
        )?.[1],
      ) / 20;
    expect(lower({})).toBeLessThan(10);
    // Below 0: whatever the footer needs. It begins at 800, on a page of 842.
    const furniture = new Map([[0, says('footer', 800, 'Foot')]]);
    expect(Math.abs(lower({ furniture }, { footer: 0 }))).toBeCloseTo(44, 0);
  });
});

describe('sections', () => {
  test('the same page over and over is one section, another size a new one', () => {
    const wide = { width: 842, height: 595 };
    const xml = bodyOf(
      documentOf([
        page(0, [at(en.says('One'), 90)]),
        page(1, [at(en.says('Two'), 90)]),
        page(2, [at(en.says('Three'), 90)], {}, wide),
      ]),
    );
    const sizes = [...xml.matchAll(/<w:pgSz [^>]*>/g)].map(([own]) => own);
    expect(sizes).toEqual([
      '<w:pgSz w:w="11900" w:h="16840"/>',
      '<w:pgSz w:w="16840" w:h="11900" w:orient="landscape"/>',
    ]);
    expect(xml).toContain('w:top="1800" w:right="1440"');
  });

  test('a page without a footer has room for a line too many down to its edge', () => {
    const xml = bodyOf(documentOf([page(0, [at(en.says('Last'), 765)])]));
    const bottom = Math.abs(Number(/w:bottom="(-?\d+)"/.exec(xml)?.[1]));
    expect(bottom).toBeLessThanOrEqual(40);
  });

  test('a page whose text begins a little further down or up needs none of its own', () => {
    const own = (number: number, top: number) =>
      page(number, [at(en.says(`Text ${String(number)}`), top)], {
        content: [COLUMN[0], top, COLUMN[2], 700],
      });
    const written = (...tops: number[]) =>
      bodyOf(documentOf(tops.map((top, number) => own(number, top))));
    const tops = (xml: string) => xml.match(/w:top="\d+"/g);
    expect(tops(written(90, 96, 90))).toEqual(['w:top="1800"']);
    // An empty paragraph holds the room that Word leaves out at the top of a page.
    expect(written(90, 96)).toContain('w:line="120"');
    expect(tops(written(96, 90))).toEqual(['w:top="1800"']);
    // With more pages before it, their text would need such a paragraph on every page.
    expect(tops(written(96, 96, 96, 90))).toHaveLength(2);
    expect(tops(written(90, 300))).toHaveLength(2);
  });

  test('a line further down than the columns below it takes no room above them', () => {
    const [left, right]: [Box, Box] = [
      [72, 120, 280, 400],
      [310, 120, 523, 400],
    ];
    const rule: Rule = { kind: 'rule', box: [72, 420, 523, 420], width: 1, colour: '000000' };
    const xml = bodyOf(
      documentOf([
        page(
          0,
          [],
          {},
          {
            sections: [
              { columns: 1, direction: 'ltr', blocks: [at(en.says('Above'), 90), rule] },
              {
                ...{ columns: 2, direction: 'ltr', places: [left, right] },
                blocks: [
                  at(en.says('Left'), 120, { box: [72, 120, 280, 134] }),
                  at(en.says('Right'), 120, { box: [310, 120, 523, 134] }),
                ],
              },
            ],
          },
        ),
      ]),
    );
    expect(xml).not.toContain('<w:pBdr>');
    expect(xml).toContain('prst="line"');
  });

  test('columns stand where they stood, the right one first in Arabic', () => {
    const [left, right]: [Box, Box] = [
      [72, 90, 280, 700],
      [310, 90, 523, 700],
    ];
    const own = ar.says('واحد');
    const xml = bodyOf(
      documentOf([
        page(
          0,
          [],
          {},
          {
            sections: [
              {
                ...{ columns: 2, direction: 'rtl', places: [right, left] },
                blocks: [
                  at(own, 90, { box: [310, 90, 523, 104] }),
                  at(ar.says('اثنان'), 95, { box: [72, 95, 280, 109] }),
                ],
              },
            ],
          },
        ),
      ]),
    );
    expect(xml).toContain(
      '<w:cols w:num="2" w:equalWidth="0"><w:col w:w="4260" w:space="600"/><w:col w:w="4160" w:space="0"/></w:cols>',
    );
    expect(xml.match(/<w:br w:type="column"\/>/g)).toHaveLength(1);
  });
});

const says = (
  kind: Furniture['why'],
  top: number,
  ...said: Parameters<typeof en.says>
): Furniture => ({
  why: kind,
  box: [COLUMN[0], top, COLUMN[2], top + 10],
  blocks: [at(en.says(...said), top, { lineHeight: 10 })],
});
const PAGE = { text: '2', field: 'page' } as const;

describe('what reaches over several columns', () => {
  const places: Box[] = [
    [72, 90, 290, 700],
    [310, 90, 523, 700],
  ];
  const wide = (text: string, top: number) => at(en.says(text), top);
  const inColumn = (text: string, nth: 0 | 1, top: number, lines = 2) =>
    at(en.says(text), top, {
      box: [places[nth]?.[0] ?? 0, top, places[nth]?.[2] ?? 0, top + lines * 14],
      lines,
    });
  const xmlOf = (...blocks: Block[]) =>
    bodyOf(
      documentOf([
        page(0, [], {}, { sections: [{ columns: 2, direction: 'ltr', places, blocks }] }),
      ]),
    );
  const order = (xml: string) => xml.match(/Above|Left|Right|Below|w:num="2"|type="column"/g);

  test('stands above the columns or below them, whatever the tags say first', () => {
    const blocks = [inColumn('Left', 0, 130), inColumn('Right', 1, 130), wide('Below', 200)];
    // The columns of a section are said in its last paragraph, before the text of that.
    const columns = ['Left', 'type="column"', 'w:num="2"', 'Right'];
    expect(order(xmlOf(...blocks, wide('Above', 90)))).toEqual(['Above', ...columns, 'Below']);
  });

  test('stays in its column where the text of the columns stands beside it', () => {
    const blocks = [inColumn('Left', 0, 90, 20), inColumn('Right', 1, 90), wide('Below', 200)];
    expect(xmlOf(...blocks).match(/<w:sectPr>/g)).toHaveLength(1);
    // A line of a small table is not as high as two stretches may overlap.
    const small = at(en.says('Below'), 200, { box: [72, 200, 523, 207.5], lineHeight: 7.5 });
    expect(xmlOf(...blocks.slice(0, 2), small).match(/<w:sectPr>/g)).toHaveLength(1);
  });
});

describe('headers and footers', () => {
  const furniture = new Map([
    [0, says('header', 40, 'Harbour Joinery')],
    [1, says('footer', 800, 'Page ', PAGE, ' of ', { text: '4', field: 'pages' })],
    [2, says('header', 40, 'Part two')],
  ]);
  const both = { header: 0, footer: 1 };
  const document = documentOf(
    [
      page(0, [at(en.says('Title'), 90)], { isFirstOfItsKind: true }),
      page(1, [at(en.says('One'), 90)], { ...both, number: { value: 2, style: 'decimal' } }),
      page(2, [at(en.says('Two'), 90)], { ...both, number: { value: 3, style: 'decimal' } }),
      page(3, [at(en.says('Three'), 90)], { header: 2 }),
    ],
    { furniture },
  );
  const files = filesOf(document);
  const text = (number: number, own: string) => ({
    leftOut: [],
    text: `${own} ${number === 0 ? '' : number === 3 ? 'Part two' : `Harbour Joinery Page ${String(number + 1)} of 4`}`,
  });
  const pages = ['Title', 'One', 'Two', 'Three'].map((own, number) => text(number, own));

  it('are parts of the file, with a first page of its own and a new section where they change', () => {
    const xml = files('word/document.xml');
    const [first = '', second = ''] = [...xml.matchAll(/<w:sectPr>.*?<\/w:sectPr>/g)].map(
      ([own]) => own,
    );
    expect(first).toContain('<w:titlePg/>');
    expect(first.match(/<w:(header|footer)Reference/g)).toHaveLength(4);
    expect(second).not.toContain('<w:titlePg/>');
    const all = ['1', '2', '3', '4', '5', '6'].flatMap((number) =>
      ['header', 'footer'].map((kind) => files(`word/${kind}${number}.xml`)),
    );
    expect(all.filter((own) => own.includes('Harbour Joinery'))).toHaveLength(1);
    expect(all.join('')).toContain('<w:fldSimple w:instr=" PAGE ">');
    expect(all.join('')).toContain('<w:fldSimple w:instr=" NUMPAGES ">');
  });

  it('begin each at its own height, though a section names one for all of its headers', () => {
    const own = new Map([
      [0, says('header', 60, 'Of odd pages')],
      [1, says('header', 40, 'Of even pages')],
    ]);
    const made = filesOf(
      documentOf(
        [0, 1, 2, 3].map((at0) =>
          page(at0, [at(en.says('Text'), 90)], {
            header: at0 % 2,
            number: { value: at0 + 1, style: 'decimal' },
          }),
        ),
        { furniture: own },
      ),
    );
    expect(made('word/document.xml')).toContain('w:header="800"');
    const headers = ['1', '2', '3', '4'].map((number) => made(`word/header${number}.xml`));
    const [odd, even] = ['odd', 'even'].map((which) =>
      headers.find((xml) => xml.includes(`Of ${which} pages`)),
    );
    expect(odd).toContain('w:before="400"');
    expect(even).not.toContain('w:before');
  });

  it('are in what the check compares', () => {
    const bytes = writeLayoutDocx(document);
    expect(checkDocx(bytes, pages)).toEqual([]);
    const other = pages.map((own, number) =>
      number === 2 ? { ...own, text: 'Two Harbour Joinery Page 7 of 4' } : own,
    );
    expect(checkDocx(bytes, other).map(({ page: own }) => own)).toEqual([2]);
    const without = pages.map((own, number) => (number === 3 ? { ...own, text: 'Three' } : own));
    expect(checkDocx(bytes, without)).toEqual([
      { page: 3, missing: 0, added: 7, wrongNumbers: 0, tables: 0 },
    ]);
  });

  describe('a number at the side has room for more digits than it has on its first page', () => {
    const footerOf = (
      box: Box,
      tabs: TextLayout['tabs'],
      ...runs: Parameters<typeof says>[2][]
    ) => {
      const [side] = says('footer', 800, ...runs).blocks;
      if (side?.kind !== 'paragraph') throw new Error('No paragraph');
      const blocks = [at(side, 800, { box, tabs })];
      return { why: 'footer', box: [COLUMN[0], 800, COLUMN[2], 830], blocks } as const;
    };
    const written = (own: Furniture) => {
      const document = documentOf([page(0, [at(en.says('One'), 90)], { footer: 0 })], {
        furniture: new Map([[0, own]]),
      });
      const made = filesOf(document);
      return ['1', '2', '3'].map((number) => made(`word/footer${number}.xml`)).join('');
    };

    // LibreOffice cuts off what stands out of a footer, and both programs what stands out of a box.
    test('towards the text, where it stands behind a tab', () => {
      const box: Box = [COLUMN[0], 800, COLUMN[2], 812];
      const xml = written(footerOf(box, [{ at: 445, align: 'start' }], 'Report\t', PAGE));
      expect(xml).toContain(`<w:tab w:val="right" w:pos="${String((523 - 72) * 20)}"/>`);
      expect(xml).not.toContain('w:right="-');
    });

    test('in its line, where that ends with it', () => {
      const own = footerOf([480, 800, COLUMN[2], 812], [], 'Page ', PAGE);
      const [line] = own.blocks as [Paragraph];
      expect(written({ ...own, blocks: [{ ...line, align: 'end' }] })).not.toMatch(/w:ind [^>]*"-/);
    });

    test('inside its box, where it stands beside other text', () => {
      const own = footerOf([490, 806, COLUMN[2], 818], [], 'Page ', PAGE);
      const lines = at(en.says('Two lines about the company and its bank'), 800, { lines: 2 });
      const box: Box = [COLUMN[0], 800, 300, 828];
      const xml = written({
        ...own,
        blocks: [{ ...lines, layout: { ...(lines.layout as TextLayout), box } }, ...own.blocks],
      });
      const [content = ''] = /<w:txbxContent>.*?<\/w:txbxContent>/.exec(xml) ?? [];
      expect(content).toContain('PAGE');
      expect(content).not.toMatch(/w:ind [^>]*"-/);
      // Three digits more than the text in the PDF, at each side.
      const wide = Number(/<wp:extent cx="(\d+)"/.exec(xml)?.[1]) / 12_700;
      expect(wide).toBeGreaterThan(33 + 2 * 15);
    });
  });

  test('pages with an even number can have their own', () => {
    const turns = documentOf(
      [0, 1, 2, 3].map((number) =>
        page(number, [at(en.says('Text'), 90)], { header: number % 2 === 0 ? 0 : 2 }),
      ),
      { furniture },
    );
    const own = filesOf(turns);
    expect(own('word/settings.xml')).toContain('<w:evenAndOddHeaders/>');
    expect(own('word/document.xml').match(/<w:sectPr>/g)).toHaveLength(1);
    expect(
      checkDocx(
        writeLayoutDocx(turns),
        [0, 1, 2, 3].map((number) => ({
          leftOut: [],
          text: `Text ${number % 2 === 0 ? 'Harbour Joinery' : 'Part two'}`,
        })),
      ),
    ).toEqual([]);
  });

  test('there are none of their own where the count begins with an even number after another', () => {
    const own = (number: number, value: number) =>
      page(number, [at(en.says('Text'), 90)], {
        header: value % 2 === 0 ? 0 : 2,
        number: { value, style: 'decimal' },
      });
    const usual = filesOf(documentOf([own(0, 1), own(1, 2), own(2, 1), own(3, 2)], { furniture }));
    expect(usual('word/settings.xml')).toContain('<w:evenAndOddHeaders/>');
    // Between two even pages Word would put an empty one.
    const files = filesOf(documentOf([own(0, 1), own(1, 2), own(2, 2), own(3, 3)], { furniture }));
    expect(files('word/settings.xml')).not.toContain('<w:evenAndOddHeaders/>');
    // The header changes on the second page and on the fourth, and the count on the third.
    expect(files('word/document.xml').match(/<w:sectPr>/g)).toHaveLength(4);
  });

  test('a count that begins anew is one of Word', () => {
    const roman = documentOf(
      [
        page(0, [at(en.says('One'), 90)], { footer: 1, number: { value: 1, style: 'i' } }),
        page(1, [at(en.says('Two'), 90)], { footer: 1, number: { value: 2, style: 'i' } }),
        page(2, [at(en.says('Three'), 90)], { footer: 1, number: { value: 1, style: 'decimal' } }),
      ],
      { furniture: new Map([[1, says('footer', 800, PAGE)]]) },
    );
    expect(bodyOf(roman).match(/<w:pgNumType[^>]*>/g)).toEqual([
      '<w:pgNumType w:fmt="lowerRoman"/>',
      '<w:pgNumType w:fmt="decimal" w:start="1"/>',
    ]);
    const seen = ['One i', 'Two ii', 'Three 1'].map((own) => ({ text: own, leftOut: [] }));
    expect(checkDocx(writeLayoutDocx(roman), seen)).toEqual([]);
  });
});

describe('tables', () => {
  const line = { width: 1, colour: '1f4f78', style: 'solid' } as const;
  const cell = (text: string, top: number, left: number, right: number) => ({
    ...{ columnSpan: 1, rowSpan: 1 },
    blocks: [
      at(en.says(text), top + 4, {
        box: [left + 6, top + 4, right - 30, top + 16],
        lineHeight: 12,
      }),
    ],
    look: {
      fill: 'e8f0f7',
      borders: { top: line, bottom: line, start: undefined, end: undefined },
      padding: { top: 4, bottom: 4, start: 6, end: 30 },
      vertical: 'top' as const,
    },
  });
  const tableAt = (top: number, count: number, more: Partial<Table['layout']> = {}): Table => ({
    ...{ kind: 'table', direction: 'ltr', columns: [0.75, 0.25], headRows: 0 },
    rows: Array.from({ length: count }, (_, row) => [
      cell('a', top + row * 20, 72, 372),
      cell('b', top + row * 20, 372, 472),
    ]),
    layout: {
      ...{
        box: [72, top, 472, top + count * 20],
        rowHeights: Array.from({ length: count }, () => 20),
      },
      ...more,
    },
  });

  it('has its places, heights, shades and lines', () => {
    const xml = bodyOf(documentOf([page(0, [at(en.says('One'), 90), tableAt(120, 2)])]));
    expect(xml).toContain('<w:gridCol w:w="6000"/><w:gridCol w:w="2000"/>');
    // From the middle of one line to that of the next are 20, and the line itself is not in the height.
    expect(xml.match(/<w:trHeight w:val="380" w:hRule="atLeast"\/>/g)).toHaveLength(2);
    expect(xml).toContain('w:fill="e8f0f7"');
    expect(xml).toContain(
      '<w:top w:val="single" w:sz="8" w:space="0" w:color="1f4f78"/><w:left w:val="nil"/>',
    );
    // The text stands 4 below the middle of the line.
    expect(xml).toContain('<w:spacing w:before="70" w:line="240" w:lineRule="exact"/>');
    // The room above it belongs to the paragraph before.
    expect(paragraphs(xml)[0]).toContain('w:after="320"');
  });

  // Its text hung at its own place, and the empty cell left behind pushed all columns of the table aside.
  it('has no margins that are wider than their cell', () => {
    const table = tableAt(90, 1);
    const [[first, other] = []] = table.rows;
    if (first === undefined || other === undefined) throw new Error('No cells');
    const marginsWith = (start: number) => {
      const look = { ...(other.look ?? first.look), padding: { top: 0, bottom: 0, start, end: 2 } };
      const rows = [[first, { ...other, look } as typeof other]];
      const xml = bodyOf(documentOf([page(0, [{ ...table, rows }])]));
      const all = [
        ...xml.matchAll(/<w:tcW w:w="(\d+)".*?<w:left w:w="(\d+)".*?<w:right w:w="(\d+)"/g),
      ];
      const [, width = 0, left = 0, right = 0] = (all.at(-1) ?? []).map(Number);
      return { width, margins: left + right };
    };
    const { width } = marginsWith(0);
    expect(marginsWith(6).margins).toBeGreaterThan(0);
    expect(marginsWith(width / 20 + 10).margins).toBeLessThanOrEqual(width);
  });

  // Word made a narrow column as wide as its margins, and took the room from the texts of the row.
  it('has no margins at the sides of an empty cell', () => {
    const table = tableAt(90, 1);
    const [[first, other] = []] = table.rows;
    if (first === undefined || other === undefined) throw new Error('No cells');
    const empty = { ...other, blocks: [] };
    const xml = bodyOf(documentOf([page(0, [{ ...table, rows: [[first, empty]] }])]));
    const margins = [...xml.matchAll(/<w:tcMar>.*?<w:left w:w="(\d+)".*?<w:right w:w="(\d+)"/g)];
    expect(margins.map(([, left, right]) => [left, right])).toEqual([
      ['120', '120'],
      ['0', '0'],
    ]);
  });

  it('has a text that stands upright do so in Word, as far as its row is high', () => {
    const upright = cell('Upright', 90, 72, 372);
    const table = tableAt(90, 1);
    const [[, other] = []] = table.rows;
    const text = { ...en.says('Upright'), align: 'center' as const };
    const blocks = [at(text, 92, { box: [80, 92, 90, 108], lineHeight: 10 })];
    const turned = { ...upright, blocks, look: { ...upright.look, turn: 270 as const } };
    const xml = bodyOf(
      documentOf([page(0, [{ ...table, rows: other === undefined ? [] : [[turned, other]] }])]),
    );
    const [first = '', second = ''] = xml.match(/<w:tc>.*?<\/w:tc>/g) ?? [];
    expect(first).toContain('<w:textDirection w:val="btLr"/><w:vAlign w:val="center"/>');
    expect(first).toContain('Upright');
    expect(first).toContain('<w:jc w:val="center"/>');
    expect(second).not.toContain('textDirection');
  });

  it('keeps every text inside its cell, since Word hides what stands over the side', () => {
    const table = tableAt(120, 1);
    const long = (box: Box, more: Partial<TextLayout> = {}) => ({
      ...cell('b', 120, 372, 472),
      blocks: [at(en.says('A text that needs much more than its cell has'), 124, { box, ...more })],
    });
    const rows = (own: ReturnType<typeof long>) => [[cell('a', 120, 72, 372), own]];
    const inCell = (own: ReturnType<typeof long>) =>
      paragraphs(
        bodyOf(
          documentOf([page(0, [at(en.says('One'), 90), { ...table, rows: rows(own) }])], {
            fonts: new Map([[0, facts('ArialMT')]]),
          }),
        ),
      )[2] ?? '';
    expect(inCell(long([378, 124, 600, 136]))).not.toContain('w:right="-');
    // An indent does not take the room that the text had on the page.
    const further = inCell(long([380, 124, 440, 148], { lines: 2, indentStart: 900 }));
    expect(Number(/w:left="(\d+)"/.exec(further)?.[1] ?? 0)).toBeLessThanOrEqual(20 * 40);
    const hanging = inCell(
      long([380, 124, 440, 148], { lines: 2, indentStart: 900, firstLine: -900 }),
    );
    expect(Number(/w:left="(\d+)"/.exec(hanging)?.[1] ?? 0)).toBeLessThanOrEqual(20 * 60);
  });

  it.each(['ltr', 'rtl'] as const)('has its edges between its texts (%s)', (direction) => {
    // Here the first column is said to be 4 wide, although its text is 200.
    const table = tableAt(120, 2);
    const [one, two] = [cell('a', 120, 72, 302), cell('b', 120, 272, 502)];
    const row = direction === 'ltr' ? [one, two] : [two, one];
    const wrong = { ...table, direction, columns: [0.01, 0.99], rows: [row, row] };
    const xml = bodyOf(documentOf([page(0, [wrong])]));
    // From 72 to 472, and the texts end at 272 and begin at 278.
    const first = direction === 'ltr' ? 203 : 197;
    expect(xml).toContain(
      `<w:gridCol w:w="${String(first * 20)}"/><w:gridCol w:w="${String((400 - first) * 20)}"/>`,
    );
  });

  it('has a line of text use the margin of its cell, which Word still shows', () => {
    const xml = paragraphs(bodyOf(documentOf([page(0, [tableAt(120, 1)])])));
    // The text begins 6 after the edge, and may end as near to the other.
    expect(xml[1]).toContain('w:right="-120"');
  });

  it('has its edges between most of its texts, whatever a single one does', () => {
    const table = tableAt(120, 4);
    const row = (top: number, end = 302) => [cell('a', top, 72, end), cell('b', top, 272, 502)];
    const rows = [row(120), row(140), row(160), row(180, 420)];
    const xml = bodyOf(documentOf([page(0, [{ ...table, columns: [0.01, 0.99], rows }])]));
    expect(xml).toContain('<w:gridCol w:w="4060"/><w:gridCol w:w="3940"/>');
  });

  it('leaves a text at its place on the page that does not stand in its cell there', () => {
    const table = tableAt(120, 1);
    const title = at(en.says('A title'), 60, { box: [200, 60, 320, 74], lineHeight: 14 });
    const own = cell('b', 120, 372, 472);
    const rows = [[cell('a', 120, 72, 372), { ...own, blocks: [title, ...own.blocks] }]];
    const xml = bodyOf(documentOf([page(0, [at(en.says('One'), 90), { ...table, rows }])]));
    const running = xml.replace(/<mc:AlternateContent.*?<\/mc:AlternateContent>/g, '');
    expect(running).not.toContain('A title');
    expect(xml).toContain('A title');
    expect(xml).toContain(`<wp:posOffset>${String(60 * 12_700)}</wp:posOffset>`);
  });

  it('leaves no room above a text that stands below its own row in the PDF', () => {
    const table = tableAt(120, 1);
    const wrong = { ...table, rows: [[cell('a', 300, 72, 372), cell('b', 120, 372, 472)]] };
    const xml = bodyOf(documentOf([page(0, [at(en.says('One'), 90), wrong])]));
    expect(paragraphs(xml)[1]).toContain('<w:spacing w:line="240" w:lineRule="exact"/>');
    expect(paragraphs(xml)[2]).toContain('w:before="70"');
  });

  // A text drawn over the edge of its row made the row higher in Word, and all of the page below it lower.
  it('takes from the rows below what a row became too high, and from what follows it', () => {
    const table = tableAt(90, 3);
    const [[, other] = []] = table.rows;
    if (other === undefined) throw new Error('No cells');
    const high = cell('a', 90, 72, 372);
    const blocks = [
      at(en.says('A name in two lines'), 94, {
        box: [78, 94, 342, 118],
        ...{ lineHeight: 12, lines: 2 },
      }),
    ];
    const own = { ...table, rows: [[{ ...high, blocks }, other], ...table.rows.slice(1)] };
    const xml = bodyOf(documentOf([page(0, [own, at(en.says('After'), 170)])]));
    const heights = [...xml.matchAll(/<w:trHeight w:val="(\d+)"/g)].map(([, height]) =>
      Number(height),
    );
    // The first one is 28.5 high in place of 20, the second as high as its text needs, and the third gives the rest.
    expect(heights[0]).toBe(380);
    expect(heights[1]).toBeLessThan(380);
    const second = xml.split('<w:tr>')[2] ?? '';
    expect(second).toContain('<w:spacing w:line="240" w:lineRule="exact"/>');
    // From 90 to 150 on the page, and in Word too.
    expect(paragraphs(xml).at(-1)).toContain('w:before="400"');
  });

  it('is one where it goes on over the end of a page', () => {
    const xml = bodyOf(
      documentOf([page(0, [tableAt(90, 2)]), page(1, [tableAt(90, 1, { continues: 'table' })])]),
    );
    expect(xml.match(/<w:tbl>/g)).toHaveLength(1);
    expect(xml.match(/<w:tr>/g)).toHaveLength(3);
    expect(xml.match(/<w:pageBreakBefore\/>/g)).toHaveLength(1);
  });

  it('is one of its own where the next page begins it further down', () => {
    const xml = bodyOf(
      documentOf([page(0, [tableAt(90, 2)]), page(1, [tableAt(120, 1, { continues: 'table' })])]),
    );
    expect(xml.match(/<w:tbl>/g)).toHaveLength(2);
  });
});

describe('pictures and lines', () => {
  const pictures = new Map([[0, madePicture(4, 2)]]);
  const picture = (stands: 'line' | 'beside' | 'behind') =>
    ({ kind: 'picture', picture: 0, box: [100, 200, 200, 250], stands }) as const;

  test('one stands in the line, beside text or behind it', () => {
    const written = (stands: 'line' | 'beside' | 'behind') =>
      bodyOf(
        documentOf(
          [
            page(0, [
              at(en.says('Text'), 90),
              picture(stands),
              ...(stands === 'line'
                ? []
                : [at(en.says('At its side'), 210, { box: [180, 210, 400, 238], lines: 2 })]),
            ]),
          ],
          { pictures },
        ),
      );
    expect(written('line')).toContain('<wp:inline');
    expect(written('beside')).toContain('<wp:wrapSquare');
    expect(written('beside')).toContain('<wp:posOffset>1270000</wp:posOffset>');
    expect(written('behind')).toContain('behindDoc="1"');
  });

  test('one as wide as its column runs with the text, whatever stands in the next column', () => {
    const wide = { ...picture('beside'), box: [74, 200, 520, 400] as Box };
    const text = at(en.says('Below'), 420);
    const written = (...blocks: Block[]) =>
      bodyOf(documentOf([page(0, [...blocks, wide])], { pictures }));
    // The tags name it last, and it stands above the text.
    expect(written(text)).toMatch(/<wp:inline.*Below/);
    const around = at(en.says('Around it'), 300, { lines: 3 });
    expect(written(around, text)).toContain('<wp:wrapSquare');
  });

  // Word gives them less room than they have on the page, and breaks them. A page of charts became two.
  test('the lines at the side of one have their places, and do not flow around it', () => {
    const line = at(en.says('One line'), 210, { box: [180, 210, 400, 224] });
    const aside = at(en.says('At its side'), 210, { box: [220, 210, 400, 238], lines: 2 });
    for (const own of [line, aside]) {
      const xml = bodyOf(documentOf([page(0, [picture('beside'), own])], { pictures }));
      expect(xml).toContain('behindDoc="1"');
      expect(xml).not.toContain('<wp:wrapSquare');
    }
  });

  // Below it is no room in Word, which would set it on the next page: the photo of a cover.
  test('one that reaches down to the edge of its page hangs there', () => {
    const photo = { ...picture('line'), box: [0, 435, 595, 842] as Box };
    const xml = bodyOf(documentOf([page(0, [at(en.says('Title'), 90), photo])], { pictures }));
    expect(xml).toContain('behindDoc="1"');
    expect(xml).not.toContain('<wp:inline');
  });

  // A photo in the text covers all that hangs behind it: the logo of a cover was gone.
  test('one that another is drawn on hangs with it', () => {
    const photo = (layer: number) => ({
      ...picture('line'),
      box: [72, 200, 400, 400] as Box,
      layer,
    });
    const logo = { ...picture('behind'), box: [90, 350, 150, 390] as Box, layer: 5 };
    const written = (one: Block) =>
      bodyOf(documentOf([page(0, [at(en.says('Title'), 90), one, logo])], { pictures }));
    expect(written(photo(3))).not.toContain('<wp:inline');
    expect(written(photo(6))).toContain('<wp:inline');
  });

  test('a small one with no text at its side has no text flow around it', () => {
    const xml = bodyOf(
      documentOf([page(0, [picture('beside'), at(en.says('Below'), 251)])], { pictures }),
    );
    // Word would break a line that touches it.
    expect(xml).toContain('<wp:posOffset>1270000</wp:posOffset>');
    expect(xml).not.toContain('<wp:wrapSquare');
  });

  test('light letters keep their colour only where something is behind them', () => {
    const light = en.says({ text: 'Light', colour: 'ffffff' });
    const box: Box = [110, 210, 190, 224];
    const on = documentOf([page(0, [picture('behind'), at(light, 210, { box })])], { pictures });
    expect(bodyOf(on)).toContain('w:val="ffffff"');
    expect(bodyOf(documentOf([page(0, [at(light, 210, { box })])]))).not.toContain('ffffff');
  });

  test('light letters keep their colour on what lies behind the page in its header', () => {
    const light = at(en.says({ text: 'Light', colour: 'ffffff' }), 210);
    const cover = { kind: 'picture', picture: 1, box: [0, 0, 595, 842], stands: 'behind' } as const;
    const header = (blocks: Furniture['blocks']) =>
      bodyOf(
        documentOf([page(0, [light], { header: 0 })], {
          pictures: new Map([[1, madePicture(4, 2)]]),
          furniture: new Map([[0, { why: 'header', box: [0, 0, 595, 842], blocks }]]),
        }),
      );
    expect(header([cover])).toContain('w:val="ffffff"');
    expect(header([])).not.toContain('ffffff');
  });

  test('a line across has a paragraph where there is room, and a place on the page where there is none', () => {
    const rule = (top: number) =>
      ({ kind: 'rule', box: [72, top, 523, top], width: 1, colour: '1f4f78' }) as const;
    const written = (top: number) =>
      bodyOf(documentOf([page(0, [at(en.says('One'), 90), rule(top), at(en.says('Two'), 120)])]));
    expect(written(112)).toContain(
      '<w:pBdr><w:top w:val="single" w:sz="8" w:space="0" w:color="1f4f78"/>',
    );
    expect(written(119.8)).toContain('prst="line"');
    const dots = { ...rule(112), style: 'dotted' } as const;
    const beside = { ...rule(95), style: 'dotted' } as const;
    const xml = bodyOf(documentOf([page(0, [at(en.says('One'), 90), beside, dots])]));
    expect(xml).toContain('<w:top w:val="dotted"');
    expect(xml).toContain('<a:prstDash val="sysDot"/>');
  });
});

const facts = (name: string, wide = 0.5, more: Partial<FontFacts> = {}): FontFacts => ({
  ...{ name, isSerif: false, isMono: false },
  widths: new Map(Array.from('abcdefghijklmnopqrstuvwxyz', (letter) => [letter, wide])),
  ...more,
});

describe('fonts', () => {
  test.each([
    ['ABCDEF+ArialMT', 'Arial'],
    ['Arial-BoldMT', 'Arial'],
    ['Helvetica-BoldOblique', 'Arial'],
    ['TimesNewRomanPS-BoldItalicMT', 'Times New Roman'],
    ['TimesNewRoman,Bold', 'Times New Roman'],
    ['Times-Roman', 'Times New Roman'],
    ['CourierNewPSMT', 'Courier New'],
    ['NimbusMonL-Regu', 'Courier New'],
    ['Calibri-Light', undefined],
    ['OpenSans', undefined],
  ])('%s is %s in Word', (name, wanted) => {
    expect(knownFont(name, false)).toBe(wanted);
  });

  test('another one becomes one that is nearly as wide, and is drawn to its width', () => {
    const own = (font: FontFacts) => {
      const runs = { ...en.run('several words of this font'), font: 0 };
      const document = documentOf([page(0, [{ ...en.says(), runs: [runs] }])], {
        fonts: new Map([[0, font]]),
      });
      return new Fonts(document).of(runs);
    };
    expect(own(facts('OpenSans', 0.44)).name).toBe('Arial');
    expect(own(facts('OpenSans', 0.44)).scale).toBeLessThan(100);
    expect(own(facts('Minion', 0.42, { isSerif: true })).name).toBe('Times New Roman');
    expect(own(facts('Fira', 0.6, { isMono: true }))).toEqual({ name: 'Courier New', scale: 100 });
  });

  test('an ordinary sign in a font of signs is written in one that has it', () => {
    const run = (text: string): Run => ({ ...en.run(text), font: 0 });
    const [sign, own] = [run('•'), run('\uF0B7')];
    const fonts = new Fonts(
      documentOf([page(0, [{ ...en.says(), runs: [sign, own] }])], {
        fonts: new Map([[0, facts('SymbolMT')]]),
      }),
    );
    expect([fonts.of(sign).name, fonts.of(own).name]).toEqual(['Arial', 'Symbol']);
  });

  test('raised letters stand above the line, in their own size', () => {
    const [word, number] = [en.run('Text'), { ...en.run('1'), size: 6.5, rise: 4.2 }];
    const lowered = { ...en.run('2'), size: 6.5, rise: -2 };
    const block = at({ ...en.says(), runs: [word, number, word, lowered] }, 90);
    const xml = bodyOf(documentOf([page(0, [block])]));
    expect(xml).toMatch(/<w:position w:val="8"\/><w:sz w:val="13"\/>.*?<w:t[^>]*>1</);
    expect(xml).toMatch(/<w:position w:val="-4"\/><w:sz w:val="13"\/>.*?<w:t[^>]*>2</);
    expect(xml.match(/<w:position /g)).toHaveLength(2);
  });

  // Word writes the digits 0 to 9 of an Arabic text in the font for Latin letters, and a line was longer than ours.
  test('the digits of an Arabic text name their font for both kinds of letters', () => {
    const own = { ...ar.run('في عام 2020 م'), font: 0 };
    const digits = new Map(Array.from('0123456789', (digit) => [digit, 0.5] as const));
    const written = (isSerif: boolean) =>
      bodyOf(
        documentOf([page(0, [at({ ...ar.says(), runs: [own] }, 90), at(en.says(), 120)])], {
          fonts: new Map([[0, { ...facts('Midan', 0.4, { isSerif }), widths: digits }]]),
        }),
      );
    for (const [isSerif, name] of [
      [true, 'Times New Roman'],
      [false, 'Calibri'],
    ] as const) {
      const [, fonts = ''] =
        /<w:rFonts([^>]*)\/>(?:(?!<w:t[ >]).)*<w:t[^>]*>2020</.exec(written(isSerif)) ?? [];
      for (const slot of ['ascii', 'hAnsi', 'cs']) expect(fonts).toContain(` w:${slot}="${name}"`);
    }
  });

  test('lam and alef are one letter, and as wide as that', () => {
    const fonts = new Fonts(documentOf([]));
    const [plain] = arabicWidths.Arial;
    const shape = (code: number) => Number(plain.split(' ')[code - 0xfe80]) / 100;
    const wide = (text: string) => fonts.widthOf({ ...ar.run(text), size: 10 });
    expect(wide('لا')).toBeCloseTo(shape(0xfefb));
    // After a letter that joins, and with marks between the two.
    expect(wide('بلا')).toBeCloseTo(shape(0xfe91) + shape(0xfefc));
    expect(wide('ل\u064Eأ')).toBeCloseTo(shape(0xfef7));
    // Three of them: the first lam is by itself.
    expect(wide('للا')).toBeCloseTo(shape(0xfedf) + shape(0xfefc));
  });

  test('the digits of an Arabic text are measured by themselves', () => {
    const run = ar.run('في 15/06/2026 م');
    expect(byScript(run).map(({ text }) => text)).toEqual(['في ', '15/06/2026', ' م']);
  });
});

describe('lines', () => {
  const run = (text: string): Run => ({ ...en.run(text), size: 10, font: 0 });
  const text = run('aaaa aaaa aaaa aaaa aaaa aaaa aaaa aaaa aaaa aaaa');
  const fonts = new Fonts(
    documentOf([page(0, [{ ...en.says(), runs: [text] }])], {
      fonts: new Map([[0, facts('ArialMT')]]),
    }),
  );
  const word = fonts.widthOf(text, 'aaaa');
  const space = fonts.widthOf(text, ' ');
  const wide = (count: number) => count * word + (count - 1) * space;
  const room = { firstLine: 0, tabs: [], isJustified: false };

  test('a text whose lines are all ended by hand has no side to wrap at', () => {
    const runs = [run('aa aaaa aaaa')];
    const box: Box = [COLUMN[0], 90, COLUMN[0] + wide(2), 118];
    const address = at({ ...en.says(), runs }, 90, { box, lines: 2, lineEnds: [3] });
    const places: Box[] = [[COLUMN[0], 90, COLUMN[0] + wide(2), 700]];
    const sections = [{ columns: 1, direction: 'ltr' as const, blocks: [address], places }];
    const [xml = ''] = paragraphs(
      bodyOf(
        documentOf([page(0, [], {}, { sections })], {
          fonts: new Map([[0, facts('ArialMT')]]),
        }),
      ),
    );
    expect(xml.match(/<w:br\/>/g)).toHaveLength(1);
    expect(Number(/w:right="(-?\d+)"/.exec(xml)?.[1])).toBeLessThan(0);
    // Nor where it is said to have one.
    const further = at({ ...en.says(), runs }, 90, {
      ...{ box, lines: 2, lineEnds: [3], indentEnd: wide(6) },
    });
    const wider: Box[] = [[COLUMN[0], 90, COLUMN[0] + wide(8), 700]];
    const [other = ''] = paragraphs(
      bodyOf(
        documentOf(
          [
            page(
              0,
              [],
              {},
              {
                sections: [
                  { columns: 1, direction: 'ltr' as const, blocks: [further], places: wider },
                ],
              },
            ),
          ],
          {
            fonts: new Map([[0, facts('ArialMT')]]),
          },
        ),
      ),
    );
    expect(other).toContain('<w:br/>');
    expect(Number(/w:right="(-?\d+)"/.exec(other)?.[1] ?? 0)).toBeLessThanOrEqual(0);
  });

  // Word takes whole hundredths. 95 of a font drawn at 82 are 78, and the longest line was a hair too long.
  test('letters set closer are as wide as Word draws them, not as wide as they should be', () => {
    const own = run('aaaa aaaa aaaa aaaa aaaa aaaa aaaa');
    const longestWith = (wide: number) => {
      const narrow = new Fonts(
        documentOf([page(0, [{ ...en.says(), runs: [own] }])], {
          fonts: new Map([[0, facts('OpenSans', wide)]]),
        }),
      );
      const longest = (scale: number) => narrow.widthOf(own, 'aaaa aaaa aaaa aaaa', scale);
      const width = longest(100) * 0.9206;
      // The second line was ended by hand.
      const { scale, breaks } = linesOf(
        [own],
        { ...room, width, lines: 3, ends: [20, 25] },
        narrow,
      );
      expect(breaks).toEqual([25]);
      return longest(scale) / width;
    };
    for (const wide of [0.4, 0.42, 0.44, 0.46, 0.48, 0.52, 0.54])
      expect(longestWith(wide)).toBeLessThanOrEqual(1);
  });

  test('the first line of an item begins after its number', () => {
    // Five words fit into a line, and four after a number that takes the room of one.
    const runs = [text];
    const item = at({ ...en.says(), runs }, 90, {
      ...{ lines: 3, lineEnds: [20, 45], firstLine: 0 },
      box: [COLUMN[0], 90, COLUMN[0] + wide(5) + 2, 132],
    });
    const list = {
      ...{ kind: 'list', direction: 'ltr' },
      items: [
        {
          ...{ direction: 'ltr', align: 'justify', label: '1.', depth: 0, runs },
          number: { style: 'decimal', value: 1 },
          textAt: wide(1) + space,
          layout: item.layout,
        },
      ],
    } as unknown as Block;
    const places: Box[] = [[COLUMN[0], 90, COLUMN[0] + wide(5) + 2, 700]];
    const sections = [{ columns: 1, direction: 'ltr' as const, blocks: [list], places }];
    const [xml = ''] = paragraphs(
      bodyOf(
        documentOf([page(0, [], {}, { sections })], {
          fonts: new Map([[0, facts('ArialMT')]]),
        }),
      ),
    );
    // Nothing has to change: the page breaks it as Word does.
    expect(xml).not.toMatch(/<w:w |<w:br/);
    expect(xml).toContain('w:right="0"');
  });

  describe('items', () => {
    const [fourWords, fiveWords] = [20, 25];
    const written = (own: Partial<ListItem>, layout: Partial<TextLayout>) => {
      const item = at({ ...en.says(), runs: [text] }, 90, {
        ...{ lines: 3, lineEnds: [fourWords, fourWords + fiveWords] },
        box: [COLUMN[0], 90, COLUMN[0] + wide(5) + 2, 132],
        ...layout,
      });
      const { runs, layout: place } = item;
      const list = {
        ...{ kind: 'list', direction: 'ltr' },
        items: [{ direction: 'ltr', align: 'start', depth: 0, runs, layout: place, ...own }],
      } as unknown as Block;
      const places: Box[] = [[COLUMN[0], 90, COLUMN[0] + wide(5) + 2, 700]];
      const sections = [{ columns: 1, direction: 'ltr' as const, blocks: [list], places }];
      const fonts = new Map([[0, facts('ArialMT')]]);
      const [xml = ''] = paragraphs(bodyOf(documentOf([page(0, [], {}, { sections })], { fonts })));
      return xml;
    };

    // A file can call something an item whose sign is no letter of the page. Its text begins the line then,
    // and Word would push it to the next tab, wherever that is.
    test('a sign that the page does not have stands where the first line has room for it', () => {
      const xml = written({ label: '•', textAt: 12 }, { firstLine: 12 });
      expect(xml).toContain('w:pos="240"');
      expect(xml).toMatch(/w:ind w:left="0" w:right="-?\d+" w:firstLine="0"/);
    });

    test('and before the text, where the first line has none', () => {
      const xml = written({ label: '•', textAt: 0 }, { firstLine: 0 });
      expect(xml).toMatch(/w:ind w:left="0" w:right="-?\d+" w:hanging="200"/);
    });

    test('also of a single line, whose text stays where it is', () => {
      const box: Box = [COLUMN[0] + 30, 90, COLUMN[0] + 80, 104];
      const own = { box, lines: 1, lineEnds: [], indentStart: 30, firstLine: 0 };
      const xml = written({ label: '•', textAt: 30, runs: [run('aaaa')] }, own);
      expect(xml).toMatch(/w:ind w:left="600" w:right="-?\d+" w:hanging="200"/);
    });

    test('one that has its room stays where it is', () => {
      const xml = written({ label: '•', textAt: 14 }, { indentStart: 14, firstLine: -14 });
      expect(xml).toMatch(/w:ind w:left="280" w:right="-?\d+" w:hanging="280"/);
    });

    test('the lines of one whose label is text end where they did', () => {
      const xml = written({ label: 'A-1b', textAt: 0 }, { firstLine: -30, lineEnds: [15, 40] });
      expect(xml).toContain('<w:tab/>');
      // Three words and then five: the page ended the first line by hand.
      expect(xml.match(/<w:br\/>/g)).toHaveLength(1);
    });
  });

  test('two numbers part at the end of a line, and nowhere else', () => {
    const numbers = run('1,450 1,750 1,300 1,900');
    const own = at({ ...en.says(), runs: [numbers] }, 90, { lines: 2, lineEnds: [12] });
    const xml = bodyOf(documentOf([page(0, [own])]));
    expect(xml).toContain('1,450\u00A01,750 1,300\u00A01,900');
  });

  test('text in a column that has no room comes out all the same', () => {
    const none = { ...room, width: -4, lines: 2, ends: [25] };
    expect(linesOf([text], none, fonts)).toEqual({ scale: 100, narrower: 0, breaks: [] });
  });

  // In a full column one line too many is a page more. Nobody sees whether letters stand 14 or 18 per cent closer.
  test('letters come closer than usual only where a line too many would be left', () => {
    const given = { ...room, lines: 2, ends: [25] };
    expect(fitOf([text], { ...given, width: wide(5) * 0.83 }, fonts)).toBe(82);
    // Three lines whatever is done: as few letters as possible look different.
    expect(fitOf([text], { ...given, width: wide(5) * 0.7 }, fonts)).toBeGreaterThanOrEqual(86);
    // Formulas one below the other: as many lines, and none of them as on the page.
    expect(
      fitOf([text], { ...given, ends: [10], width: wide(5) * 0.83 }, fonts),
    ).toBeGreaterThanOrEqual(86);
    // An end that is wrong moves nothing.
    expect(
      fitOf([text], { ...given, width: wide(5) * 0.83, lines: 3 }, fonts),
    ).toBeGreaterThanOrEqual(86);
  });

  // Word breaks a word that has no room, and the numbers at the side of a chart took two lines each.
  test('a column that is narrower than its longest word gets as much room as that needs', () => {
    const width = word * 0.7;
    const narrow = { ...room, width, lines: 3, ends: [5, 10] };
    const { scale, narrower } = linesOf([run('aaaa aaaa aa')], narrow, fonts);
    expect(width - narrower).toBeGreaterThanOrEqual((word * scale) / 100);
    expect(width - narrower).toBeLessThan((word * scale) / 100 + space);
    const own = at({ ...en.says(), runs: [run('aaaa aaaa aa')] }, 90, {
      ...{ lines: 3, lineEnds: [5, 10], box: [COLUMN[0], 90, COLUMN[0] + width, 132] },
      indentEnd: COLUMN[2] - COLUMN[0] - width,
    });
    const xml = bodyOf(documentOf([page(0, [own])], { fonts: new Map([[0, facts('ArialMT')]]) }));
    const end = Number(/w:right="(-?\d+)"/.exec(xml)?.[1]) / 20;
    expect(COLUMN[2] - COLUMN[0] - end).toBeGreaterThanOrEqual((word * scale) / 100);
  });

  // A twentieth of a point too far, and the dots before a number took a line of their own.
  test('a tab that leads to the side of its column does not lie past it', () => {
    const side = COLUMN[2] - COLUMN[0];
    const stopOf = (at0: number) => {
      const own = at(en.says('Several words\t'), 90, {
        ...{ lines: 2, lineEnds: [8], tabs: [{ at: at0, align: 'start', leader: '.' }] },
      });
      return Number(/w:pos="(\d+)"/.exec(bodyOf(documentOf([page(0, [own])])))?.[1]) / 20;
    };
    expect(stopOf(side + 0.04)).toBeLessThan(side);
    expect(stopOf(side + 0.04)).toBeGreaterThan(side - 1);
    expect(stopOf(side)).toBeLessThan(side);
    expect(stopOf(200)).toBe(200);
  });

  test('a tab that the text has passed already is a space', () => {
    const of = (text: string) => {
      const box: Box = [COLUMN[0], 90, COLUMN[0] + wide(6), 104];
      const row = at({ ...en.says(), runs: [run(text)] }, 90, {
        box,
        tabs: [{ at: wide(2), align: 'start' }],
      });
      const sections = [{ columns: 1, direction: 'ltr' as const, blocks: [row], places: [box] }];
      return bodyOf(
        documentOf([page(0, [], {}, { sections })], {
          fonts: new Map([[0, facts('ArialMT')]]),
        }),
      );
    };
    // Word would go on to a place of its own, and from there into a second line.
    expect(of(`${'aaaa '.repeat(4)}\taaaa`)).not.toContain('<w:tab/>');
    expect(of('aaaa\taaaa')).toContain('<w:tab/>');
  });

  test('the last text of a line with tabs may run on over the side', () => {
    const runs = [run(`aaaa\t${'aaaa '.repeat(8)}`)];
    const box: Box = [COLUMN[0], 90, COLUMN[0] + wide(6), 104];
    const row = at({ ...en.says(), runs }, 90, {
      box,
      tabs: [{ at: wide(2), align: 'start' }],
    });
    const sections = [{ columns: 1, direction: 'ltr' as const, blocks: [row], places: [box] }];
    const [xml = ''] = paragraphs(
      bodyOf(
        documentOf([page(0, [], {}, { sections })], {
          fonts: new Map([[0, facts('ArialMT')]]),
        }),
      ),
    );
    expect(Number(/w:right="(-?\d+)"/.exec(xml)?.[1])).toBeLessThan(0);
  });

  test('text that is far too long for its one line has more of them', () => {
    const long = { ...en.says('word '.repeat(90)) };
    const xml = paragraphs(
      bodyOf(documentOf([page(0, [at(long, 90), at(en.says('After'), 300)])])),
    );
    expect(xml[0]).not.toContain('w:right="-');
    // Six lines or so, and not one, are above what comes after it.
    const before = Number(/w:before="(\d+)"/.exec(xml[1] ?? '')?.[1]) / 20;
    expect(before).toBeLessThan(210 - 4 * 14);
  });

  test('nothing changes where Word breaks them as the page did', () => {
    expect(fitOf([text], { ...room, width: wide(5) + 2, lines: 2 }, fonts)).toBe(100);
  });

  test('the width of letters is counted as it is written: in whole hundredths', () => {
    // A font that is drawn at 62 hundredths of Arial: 99 of that are 61.38, and Word is told 61.
    const thin = new Fonts(
      documentOf([page(0, [{ ...en.says(), runs: [text] }])], {
        fonts: new Map([[0, facts('Thin', 0.345)]]),
      }),
    );
    const { scale } = thin.of(text);
    expect(scale).toBeLessThan(80);
    for (const fit of [99, 97, 93])
      expect(thin.widthOf(text, 'aaaa', fit)).toBeCloseTo(
        (thin.widthOf(text, 'aaaa') * Math.round((scale * fit) / 100)) / scale,
      );
  });

  test('Arabic lines that end right by the figures of the font stay as they are', () => {
    const lines = [
      'كتاب من كتاب كلمات مدرسة كلمة',
      'من كلمات بيت كلمات كلمات من',
      'مدرسة بيت من من من بيت من',
      'من بيت كلمة كتاب بيت',
    ];
    const arabic = { ...ar.run(lines.join(' ')), size: 10 };
    let end = 0;
    const ends = lines.slice(0, -1).map((line) => (end += line.length + 1));
    const own = { ...room, width: 110, lines: 4, ends, isJustified: false };
    expect(fitOf([arabic], own, fonts)).toBe(100);
  });

  // Measured in Word: its Arabic words are up to 1.3 hundredths wider than the figures of the font.
  test('Arabic words have a little more room than their figures say', () => {
    const arabic = { ...ar.run('كلمة '.repeat(9).trim()), size: 10 };
    const [one, gap] = [fonts.widthOf(arabic, 'كلمة'), fonts.widthOf(arabic, ' ')];
    const width = 5 * one + 4 * gap + 0.2;
    const fit = fitOf([arabic], { ...room, width, lines: 2, ends: [25] }, fonts);
    expect(fit).toBeLessThan(100);
    expect(((width - 0.2) * fit * 1.01) / 100).toBeLessThan(width);
    expect(fitOf([text], { ...room, width: wide(5) + 0.2, lines: 2 }, fonts)).toBe(100);
    // Not in a font that is only known from the file: there they come out narrower.
    const own = { ...arabic, font: 0 };
    const widths = new Map(Array.from('كلمة', (letter) => [letter, 0.4]));
    const simple = new Fonts(
      documentOf([page(0, [{ ...ar.says(), runs: [own] }])], {
        fonts: new Map([[0, facts('SimplifiedArabic', 0.4, { widths })]]),
      }),
    );
    expect(simple.of(own).name).toBe('Simplified Arabic');
    const most = 5 * simple.widthOf(own, 'كلمة') + 4 * simple.widthOf(own, ' ') + 0.2;
    expect(fitOf([own], { ...room, width: most, lines: 2, ends: [25] }, simple)).toBe(100);
  });

  test('letters stand closer where a line would get longer than its room', () => {
    const fit = fitOf([text], { ...room, width: wide(5) - 3, lines: 2 }, fonts);
    expect(fit).toBeLessThan(100);
    expect(fit).toBeGreaterThan(90);
  });

  test('and further apart where Word would take one more word into a justified line', () => {
    const width = wide(5) - space / 2;
    const given = { ...room, width, isJustified: true, lines: 3, ends: [20, 40] };
    expect(fitOf([text], given, fonts)).toBeGreaterThan(100);
  });

  test('a paragraph gets a side of its own where Word would take more into its lines', () => {
    const ragged = { ...room, width: wide(9), lines: 2, ends: [25] };
    const { scale, narrower, breaks } = linesOf([text], ragged, fonts);
    expect([scale, breaks]).toEqual([100, []]);
    expect(wide(9) - narrower).toBeGreaterThan(wide(5));
    expect(wide(9) - narrower).toBeLessThan(wide(6));
  });

  test('a word that nearly has room gets clearly none', () => {
    // Six words are a hair too wide: with the widths of Word they might fit.
    const nearly = { ...room, width: wide(6) - 0.5, lines: 2, ends: [25] };
    const { scale, narrower, breaks } = linesOf([text], nearly, fonts);
    expect([scale, breaks]).toEqual([100, []]);
    expect(nearly.width - narrower).toBeGreaterThan(wide(5));
    expect(narrower).toBeGreaterThan(space);
  });

  test('a line that ends although the next word had room ends there in Word too', () => {
    // Three words, then six, and one: only the first was ended by somebody.
    const address = { ...room, width: wide(6) + 2, lines: 3, ends: [15, 45] };
    expect(linesOf([text], address, fonts)).toEqual({ scale: 100, narrower: 0, breaks: [15] });
    const own = { ...en.says(), runs: [text] };
    const [xml = ''] = paragraphs(
      bodyOf(
        documentOf(
          [
            page(0, [
              at(own, 90, {
                ...{ lines: 3, lineEnds: [15, 45] },
                box: [COLUMN[0], 90, COLUMN[0] + wide(6), 132],
              }),
            ]),
          ],
          { fonts: new Map([[0, facts('ArialMT')]]) },
        ),
      ),
    );
    expect(xml).toMatch(/aaaa aaaa aaaa<\/w:t><w:br\/><w:t[^>]*>aaaa/);
  });
});

test.each([
  ['arabic', arabicDocument],
  ['english', englishDocument],
  ['mixed', mixedDocument],
])('the %s document without any layout has every letter on its page', (_, document) => {
  expect(blocksProblems(document)).toEqual([]);
  const pages = document.pages.map(({ sections, leftOut }) => ({
    text: [
      ...leftOut.map(({ text }) => text),
      ...sections.flatMap(({ blocks }) => blocks.map(textOfBlock)),
    ].join('\n'),
    leftOut,
  }));
  expect(checkDocx(writeLayoutDocx(document), pages)).toEqual([]);
});
