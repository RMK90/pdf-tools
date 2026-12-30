import { describe, expect, test } from 'vitest';
import type { Tag } from '../src/index.ts';
import { blocksOf, line, page, read, said, texts, type Box } from './pages.ts';

const WIDE = 'aaaa bbbb cccc dddd eeee ffff gggg hhhh';

describe('paragraphs', () => {
  test('lines are joined, and end where the next word had room', () => {
    const letters = [
      ...line(WIDE, 200),
      ...line('iiii jjjj.', 214),
      ...line('kkkk llll mmmm nnnn oooo pppp qqqq rrrr', 228),
      ...line('ssss.', 242),
    ];
    expect(texts(page(letters))).toEqual([
      `paragraph: ${WIDE} iiii jjjj.`,
      'paragraph: kkkk llll mmmm nnnn oooo pppp qqqq rrrr ssss.',
    ]);
  });

  test('from the right a short last line ends at the left', () => {
    const full = 'اااا بببب جججج دددد هههه وووو زززز حححح';
    const letters = [
      ...line(full, 200, 0, true),
      ...line('طططط يييي.', 214, 0, true),
      ...line(full, 228, 0, true),
      ...line('كككك.', 242, 0, true),
    ];
    const blocks = blocksOf(page(letters));
    expect(blocks.map(said)).toEqual([`paragraph: ${full} طططط يييي.`, `paragraph: ${full} كككك.`]);
    expect(blocks.map((block) => 'direction' in block && block.direction)).toEqual(['rtl', 'rtl']);
  });

  test('each entry of a list of contents is one, and a sentence with an ellipsis goes on', () => {
    const entries = [
      ...line('aaaa bbbb . . . . . . . . . . . . . . 7', 200),
      ...line('cccc dddd eeee...................... 12', 214),
      ...line('ffff gggg. . . . . . . . . . . . . . .3', 228),
    ];
    expect(texts(page(entries))).toHaveLength(3);
    const arabic = [
      ...line('اااا بببب . . . . . . . . . . . . . . ٧', 200, 0, true),
      ...line('جججج دددد . . . . . . . . . . . . . ١٢', 214, 0, true),
    ];
    expect(texts(page(arabic))).toHaveLength(2);
    const sentence = [
      ...line('aaaa bbbb cccc dddd eeee ffff ggg ... 7', 200),
      ...line('iiii jjjj.', 214),
    ];
    expect(texts(page(sentence))).toHaveLength(1);
  });

  test('one that runs around a picture stays whole', () => {
    const letters = [
      ...line(WIDE, 200),
      ...line('iiii jjjj kkkk', 214),
      ...line('llll mmmm nnnn', 228),
      ...line('oooo pppp qqqq', 242),
      ...line(WIDE, 256),
    ];
    expect(texts(page(letters))).toHaveLength(1);
  });

  test('a small number above the line stays in its word', () => {
    const raised = line('2', 200, 40, false, { size: 6, baseline: 204, right: 45, bottom: 206 });
    const letters = [...line('aaaa', 200), ...raised, ...line('bbbb cccc', 200, 60)];
    expect(texts(page(letters))).toEqual(['paragraph: aaaa2 bbbb cccc']);
  });

  test('a power above an index keeps both, though they are alike', () => {
    const small = (top: number) =>
      line('0', top, 40, false, { size: 6, baseline: top + 6, right: 46, bottom: top + 7 });
    const letters = [...line('aaaa', 200), ...small(198), ...small(205), ...line('bbbb', 200, 60)];
    expect(texts(page(letters))).toEqual(['paragraph: aaaa00 bbbb']);
  });

  test('a large first letter begins the first line, and draws no other into it', () => {
    const initial = line('P', 200, 0, false, { size: 30 });
    const letters = [
      ...initial,
      ...line('aaa bbbb cccc dddd eeee ffff gggg hh', 200, 30),
      ...line('iiii jjjj kkkk llll mmmm nnnn oooo p', 211, 30),
      ...line('qqqq rrrr ssss tttt uuuu vvvv wwww x', 222, 30),
      ...line('yyyy zzzz aaaa bbbb cccc dddd eeee ffff', 233),
    ];
    expect(texts(page(letters))).toEqual([
      'paragraph: Paaa bbbb cccc dddd eeee ffff gggg hh iiii jjjj kkkk llll mmmm nnnn oooo p qqqq rrrr ssss tttt uuuu vvvv wwww x yyyy zzzz aaaa bbbb cccc dddd eeee ffff',
    ]);
  });

  test('a narrow space that the file has parts two words, unless all letters stand as far apart', () => {
    /** Letters nine points wide with this room between them, and spaces with that. */
    const narrow = (text: string, apart: number, blank: number) => {
      let left = 0;
      return line(text, 200).map((letter) => {
        const isBlank = letter.text === ' ';
        const own = { ...letter, left, right: left + (isBlank ? blank : 9) };
        left = own.right + (isBlank ? 0 : apart);
        return own;
      });
    };
    expect(texts(page(narrow('aaaa bbbb cccc', 0, 1)))).toEqual(['paragraph: aaaa bbbb cccc']);
    // Some files write a space inside of words. There the room says more than the file.
    expect(texts(page(narrow('aaaa bbbb cccc', 0.8, 0.3)))).toEqual(['paragraph: aaaabbbbcccc']);
    // No Arabic word begins with this letter, so the space stands for one that the font lost.
    expect(texts(page(narrow('ة بيتك دار', 0, 1)))).toEqual(['paragraph: راد كتيبة']);
  });

  test('one that goes on over the page says so, and stays on its page', () => {
    const second = page([...line('iiii jjjj.', 200)]);
    const [, block] = blocksOf(page(line(WIDE, 500)), second);
    expect(block).toMatchObject({ kind: 'paragraph', continues: true });
  });

  test('the sign that stretches an Arabic word parts no run', () => {
    const [block] = blocksOf(page(line('تربيـة الحيوانـات', 200, 0, true)));
    expect(block).toMatchObject({ runs: [{ text: 'تربيـة الحيوانـات', direction: 'rtl' }] });
  });
});

describe('headings and lists', () => {
  test('an entry of a list of contents is no heading, though it is bold', () => {
    const bold = { isBold: true };
    const letters = [
      ...line('Contents', 170, 0, false, bold),
      ...line('aaaa bbbb . . . . . . . . . . . . . . 7', 200, 0, false, bold),
      ...line('cccc dddd . . . . . . . . . . . . . .12', 220, 0, false, bold),
      ...line(WIDE, 260),
      ...line(WIDE, 274),
      ...line(WIDE, 288),
    ];
    const kinds = blocksOf(page(letters)).map(({ kind }) => kind);
    expect(kinds).toEqual(['heading', 'paragraph', 'paragraph', 'paragraph']);
  });

  test('larger than the text is a heading, and larger still a higher one', () => {
    const letters = [
      ...line('Title', 200, 0, false, { size: 20 }),
      ...line('Part', 240, 0, false, { size: 14 }),
      ...line(WIDE, 270),
    ];
    const blocks = blocksOf(page(letters));
    expect(blocks.map(({ kind }) => kind)).toEqual(['heading', 'heading', 'paragraph']);
    expect(blocks[0]).toMatchObject({ level: 1 });
    expect(blocks[1]).toMatchObject({ level: 2 });
  });

  test('an item begins with its label, and its second line belongs to it', () => {
    const letters = [
      ...line('• aaaa bbbb cccc dddd eeee ffff gggg hhhh', 200),
      ...line('iiii jjjj', 214, 20),
      ...line('• kkkk', 228),
    ];
    expect(texts(page(letters))).toEqual([
      'item • aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj\nitem • kkkk',
    ]);
  });

  test('a dot that is drawn is a label too', () => {
    const letters = [...line('aaaa', 200, 20), ...line('bbbb', 214, 20)];
    const dots = [204, 218].map((top): Box => [5, top, 9, top + 4]);
    expect(texts(page(letters, { dots }))).toEqual(['item • aaaa\nitem • bbbb']);
  });
});

describe('columns', () => {
  const left = ['aaaa bbbb cccc dddd', 'eeee ffff gggg hhhh', 'iiii jjjj kkkk llll', 'mmmm.'];
  const right = ['nnnn oooo pppp qqqq', 'rrrr ssss tttt uuuu', 'vvvv wwww xxxx yyyy', 'zzzz.'];

  test('two columns below a title are a section of their own', () => {
    const letters = [
      ...line('aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii.', 200),
      ...left.flatMap((text, at) => line(text, 240 + at * 14)),
      ...right.flatMap((text, at) => line(text, 240 + at * 14, 240)),
    ];
    const [own] = read(page(letters)).pages;
    expect(own?.sections.map(({ columns }) => columns)).toEqual([1, 2]);
    expect(own?.sections[1]?.blocks.map(said)).toEqual([
      `paragraph: ${left.join(' ')}`,
      `paragraph: ${right.join(' ')}`,
    ]);
  });
});

describe('tables', () => {
  const across = (y: number): Box => [100, y, 500, y + 1];
  const down = (x: number): Box => [x, 200, x + 1, 260];

  test('one with lines around its cells is read from the right in Arabic', () => {
    const letters = [
      ...line('اب', 210, 10, true),
      ...line('جد', 210, 210, true),
      ...line('هو', 240, 10, true),
      ...line('12', 240, 120),
    ];
    const rules = [across(200), across(230), across(259), down(100), down(300), down(499)];
    const [table] = blocksOf(page(letters, { rules }));
    expect(table).toMatchObject({ kind: 'table', direction: 'rtl' });
    expect(table && said(table)).toBe('table اب | جد\nهو | 12');
  });

  test('a number in an Arabic cell is read as it is seen, with its sign and its parts', () => {
    const cell = (seen: string, y: number) =>
      line(seen, y, 200 - seen.length * 10).map((one, at) => ({ ...one, isFirst: at === 0 }));
    const rules = [200, 230, 260, 290, 320, 350, 380, 410, 440].map((y): Box => [
      100,
      y,
      500,
      y + 1,
    ]);
    const sides = [100, 300, 499].map((x): Box => [x, 200, x + 1, 441]);
    const seen = ['8%', '%9', '1 625.1', '-2.8', '5-', '8% - 10%', '310.20', '3 518\u201A7'];
    const letters = seen.flatMap((text, at) => [
      ...line('اب', 210 + at * 30, 10, true),
      ...cell(text, 210 + at * 30),
    ]);
    const [table] = blocksOf(page(letters, { rules: [...rules, ...sides] }));
    if (table?.kind !== 'table') throw new Error('No table');
    const cells = table.rows.map((row) => row[1]?.blocks[0]);
    const runs = cells.map((block) => (block?.kind === 'paragraph' ? block.runs : []));
    expect(runs.map((own) => own.map(({ text }) => text).join(''))).toEqual([
      '8%',
      '9%',
      '1 625.1',
      '-2.8',
      '-5',
      '10% - 8%',
      '310.20',
      '3 518,7',
    ]);
    // What runs from the left says so, or Word would turn it around again.
    expect(runs.map((own) => own.map(({ direction }) => direction).join(' '))).toEqual([
      'ltr',
      'rtl',
      'ltr',
      'ltr',
      'rtl',
      'ltr rtl ltr',
      'rtl',
      'ltr',
    ]);
  });

  test('one with lines between its rows only is text with tabs, and the page says so', () => {
    const rules = [200, 240, 280, 320].map((y): Box => [0, y, 400, y + 1]);
    const letters = [200, 240, 280].flatMap((y) => [
      ...line('name', y + 5),
      ...line('aaaa bbbb cccc dddd', y + 5, 150),
      ...line('eeee ffff', y + 20, 150),
    ]);
    const document = read(page(letters, { rules }));
    const row = 'paragraph: name\taaaa bbbb cccc dddd eeee ffff';
    expect(document.pages[0]?.sections.flatMap(({ blocks }) => blocks.map(said))).toEqual([
      row,
      row,
      row,
    ]);
    expect(document.pages[0]?.notes).toEqual(['table-as-text']);
  });

  test('the fine net of a map or a chart is no table', () => {
    const at = Array.from({ length: 70 }, (_, nth) => 100 + nth * 5);
    const rules = at.flatMap((place): Box[] => [
      [100, place, 446, place + 1],
      [place, 100, place + 1, 446],
    ]);
    const letters = [
      ...line('a', 101, 101, false, { size: 3 }),
      ...line('b', 101, 301, false, { size: 3 }),
      ...line('c', 301, 101, false, { size: 3 }),
      ...line('d', 301, 301, false, { size: 3 }),
    ];
    expect(blocksOf(page(letters, { rules })).every(({ kind }) => kind !== 'table')).toBe(true);
  });

  test('lines across a page of text make no table', () => {
    const rules = [200, 300, 400, 500].map((y): Box => [0, y, 500, y + 1]);
    const long = 'aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj';
    const letters = [200, 300, 400].flatMap((y) => [
      ...line('head', y + 10),
      ...line('date', y + 10, 300),
      ...[24, 38, 52, 66].flatMap((more) => line(long, y + more)),
    ]);
    expect(read(page(letters, { rules })).pages[0]?.notes).toEqual([]);
  });
});

describe('what stands beside the text', () => {
  test('a header and the number of a page are left out by name, from the first page on', () => {
    const pages = [1, 2, 3].map((number) =>
      page([
        ...line('The name of it', 20),
        ...line(`text ${'abc'[number - 1] ?? ''}`, 300),
        ...line(`Page ${String(number)}`, 770),
      ]),
    );
    const document = read(...pages);
    expect(document.pages.map(({ leftOut }) => leftOut)).toEqual(
      [1, 2, 3].map((number) => [
        { text: 'The name of it', why: 'header' },
        { text: `Page ${String(number)}`, why: 'footer' },
      ]),
    );
    expect(document.pages.flatMap(({ sections }) => sections)).toHaveLength(3);
  });

  test('a page that has nothing but such a line keeps it as its text', () => {
    const pages = [1, 2].map((number) => page(line(`Photo ${String(number)}`, 20)));
    expect(texts(...pages)).toEqual(['paragraph: Photo 1', 'paragraph: Photo 2']);
  });

  test('text that runs up the page is left out by name', () => {
    const letters = [...line(WIDE, 200), ...line('printed', 300, 480, false, { turn: 270 })];
    expect(read(page(letters)).pages[0]?.leftOut).toEqual([{ text: 'printed', why: 'margin' }]);
  });

  test('a page without text says that it is a picture', () => {
    const pictures = [{ picture: 0, box: [0, 0, 500, 800] as Box }];
    const [own] = read(page([], { pictures })).pages;
    expect(own?.notes).toEqual(['picture-only']);
    expect(own?.sections.flatMap(({ blocks }) => blocks.map(said))).toEqual(['picture']);
  });

  test('a scan with a stamp over it stays, and one below its own text goes', () => {
    const pictures = [{ picture: 0, box: [0, 0, 500, 800] as Box }];
    const stamp = line('received on the ninth of May 2019', 100);
    expect(texts(page(stamp, { pictures }))).toContain('picture');
    const text = [0, 1, 2, 3].flatMap((at) =>
      line('words that were read from the scan', 100 + at * 12),
    );
    expect(texts(page(text, { pictures }))).not.toContain('picture');
  });

  test('a picture stands between the paragraphs that it stands between', () => {
    const pictures = [{ picture: 0, box: [0, 250, 300, 400] as Box }];
    const letters = [...line('aaaa bbbb.', 200), ...line('cccc dddd.', 420)];
    expect(texts(page(letters, { pictures }))).toEqual([
      'paragraph: aaaa bbbb.',
      'picture',
      'paragraph: cccc dddd.',
    ]);
  });
});

describe('tags', () => {
  const at = (top: number, letters: number): Box => [0, top, letters * 10, top + 10];
  const letters = [...line('Name', 200), ...line('aaaa', 220), ...line('bbbb', 240)];
  const tags = (...children: Tag['children']): Tag => ({ name: 'Page', children });

  test('are used when they hold every letter', () => {
    const own = tags(
      { name: 'H2', children: [at(200, 4)] },
      { name: 'P', children: [at(240, 4)] },
      { name: 'P', children: [at(220, 4)] },
    );
    const document = read(page(letters, { tags: own }));
    expect(document.pages[0]?.source).toBe('tags');
    expect(document.pages[0]?.sections.flatMap(({ blocks }) => blocks.map(said))).toEqual([
      'heading: Name',
      'paragraph: bbbb',
      'paragraph: aaaa',
    ]);
  });

  test('are not used when one letter is in none of them', () => {
    const own = tags({ name: 'H2', children: [at(200, 4)] }, { name: 'P', children: [at(220, 4)] });
    const document = read(page(letters, { tags: own }));
    expect(document.pages[0]?.source).toBe('places');
    expect(document.pages[0]?.sections.flatMap(({ blocks }) => blocks.map(said)).join()).toContain(
      'bbbb',
    );
  });

  test('two tags that share a line are one paragraph, whichever of them comes first', () => {
    // Ten points for each letter: the second tag begins where the first one ends, in its line.
    const text = [...line('aaaa bbbb cccc dddd', 200), ...line('eeee ffff.', 214)];
    const first = { name: 'P', children: [[0, 200, 100, 210]] as Box[] };
    const second = {
      name: 'P',
      children: [
        { name: 'Link', children: [[100, 200, 190, 210]] as Box[] },
        [0, 214, 100, 224] as Box,
      ],
    };
    const whole = ['paragraph: aaaa bbbb cccc dddd eeee ffff.'];
    for (const own of [
      [first, second],
      [second, first],
    ])
      expect(blocksOf(page(text, { tags: tags(...own) })).map(said)).toEqual(whole);
    // In one tag, a link in the second line can come before the end of the first.
    const mixed = {
      name: 'P',
      children: [
        [0, 200, 100, 210],
        { name: 'Link', children: [[0, 214, 50, 224]] as Box[] },
        [100, 200, 190, 210],
        [50, 214, 100, 224],
      ] as (Box | Tag)[],
    };
    expect(blocksOf(page(text, { tags: tags(mixed) })).map(said)).toEqual(whole);
    // With room between them they are two, as in a form.
    const apart = [...line('aaaa bbbb', 200), ...line('cccc dddd', 200, 120)];
    const beside = { name: 'P', children: [[120, 200, 210, 210]] as Box[] };
    expect(blocksOf(page(apart, { tags: tags(first, beside) }))).toHaveLength(2);
  });

  /** A list of contents, where each tag has the first word of one line and the end of the next. */
  const latin = ['aaaa bbbb cc', 'cccc dddd ee', 'eeee ffff gg', 'gggg hhhh ii', 'iiii jjjj kk'];
  const arabic = ['اااا بببب تت', 'جججج دددد رر', 'هههه وووو سس', 'زززز حححح عع', 'طططط يييي فف'];
  const cut = (contents: readonly string[], isRtl = false, room = 0) => {
    const from = 5;
    const place = (row: number, first: number, last: number): Box => {
      const [top, shift] = [220 + row * 20, first >= from ? room : 0];
      const [left, right] = [first * 10 + shift, last * 10 + shift];
      return isRtl ? [500 - right, top, 500 - left, top + 10] : [left, top, right, top + 10];
    };
    const own = contents.map((text, row): Tag => ({
      name: 'P',
      children: [
        place(row, 0, 4),
        ...(row === 0 ? [place(0, from, text.length)] : []),
        ...(row + 1 < contents.length ? [place(row + 1, from, text.length)] : []),
      ],
    }));
    const words = contents.flatMap((text, row) => [
      ...line(text.slice(0, from), 220 + row * 20, 0, isRtl),
      ...line(text.slice(from), 220 + row * 20, from * 10 + room, isRtl),
    ]);
    return page(words, { tags: tags(...own) });
  };

  test.each([
    { contents: latin, isRtl: false },
    { contents: arabic, isRtl: true },
  ])('that cut the lines of a page give way to the places: $contents.0', ({ contents, isRtl }) => {
    const parts = cut(contents, isRtl);
    expect(read(parts).pages[0]?.source).toBe('places');
    const all = texts(parts).join(' ');
    for (const text of contents) expect(all).toContain(text);
  });

  test('that name the labels of a chart from its other side cut no line', () => {
    const labels = ['اااا', 'بببب', 'جججج', 'دددد', 'هههه'];
    const places = labels.map((_, at): Box => [at * 50, 220, at * 50 + 40, 230]);
    const words = labels.flatMap((text, at) => line(text, 220, 460 - at * 50, true));
    const own = tags(...places.map((box): Tag => ({ name: 'P', children: [box] })));
    expect(read(page(words, { tags: own })).pages[0]?.source).toBe('tags');
  });

  test('that hold texts far apart in one line cut no line', () => {
    expect(read(cut(latin, false, 100)).pages[0]?.source).toBe('tags');
  });

  test('a heading that holds the whole page is no heading', () => {
    const own = tags({
      name: 'H1',
      children: [200, 220, 240].map((top) => ({ name: 'P', children: [at(top, 4)] })),
    });
    expect(blocksOf(page(letters, { tags: own })).every(({ kind }) => kind !== 'table')).toBe(true);
    expect(blocksOf(page(letters, { tags: own }))).toHaveLength(3);
  });

  /** An item whose first sign is so small that it stands on a line of its own. */
  const itemWith = (sign: string) => {
    const small = line(sign, 199, 0, false, { size: 5, bottom: 204, baseline: 203 });
    const text = line('kkkk llll', 200, 30);
    const own = tags({
      name: 'L',
      children: [{ name: 'LI', children: [[0, 199, 5, 204], [30, 200, 120, 210] as Box] }],
    });
    return blocksOf(page([...small, ...text], { tags: own })).map(said);
  };

  test('a sign much smaller than its item is the label, and does not come twice', () => {
    expect(itemWith('●')).toEqual(['item ● kkkk llll']);
    expect(itemWith('•')).toEqual(['item • kkkk llll']);
    expect(itemWith('▶')).toEqual(['item ▶ kkkk llll']);
  });

  test('a small dash or letter before an item can be of its text, and stays there', () => {
    expect(itemWith('–')).toEqual(['item • – kkkk llll']);
    expect(itemWith('o')).toEqual(['item • o kkkk llll']);
  });

  /** An item with its first sign in the line, and so much room after it. */
  const itemAfter = (sign: string, room: number) => {
    const letters = [...line(sign, 200), ...line('kkkk llll', 200, 10 + room)];
    const own = tags({
      name: 'L',
      children: [{ name: 'LI', children: [[0, 200, 110 + room, 210] as Box] }],
    });
    return blocksOf(page(letters, { tags: own })).map(said);
  };

  test('the "o" of a list in a list is its label where it stands apart, and else a word', () => {
    expect(itemAfter('o', 12)).toEqual(['item o kkkk llll']);
    expect(itemAfter('o', 3)).toEqual(['item • o kkkk llll']);
    expect(itemAfter('a', 12).join()).toContain('item • a');
  });

  test('an arrow before an item is its label, and no dot stands before it', () => {
    expect(itemAfter('▶', 4)).toEqual(['item ▶ kkkk llll']);
    expect(itemAfter('►', 12)).toEqual(['item ► kkkk llll']);
  });

  test('a cell can take two columns', () => {
    const cell = (box: Box, columnSpan?: number): Tag => ({
      name: 'TD',
      children: [box],
      ...(columnSpan === undefined ? {} : { columnSpan }),
    });
    const own = tags({
      name: 'Table',
      children: [
        { name: 'TR', children: [cell([0, 200, 40, 210], 2)] },
        { name: 'TR', children: [cell([0, 220, 40, 230]), cell([200, 220, 240, 230])] },
        { name: 'TR', children: [cell([0, 240, 40, 250]), cell([200, 240, 240, 250])] },
      ],
    });
    const more = [...letters, ...line('cccc', 220, 200), ...line('dddd', 240, 200)];
    const [table] = blocksOf(page(more, { tags: own }));
    expect(table && said(table)).toBe('table Name\naaaa | cccc\nbbbb | dddd');
    expect(table).toMatchObject({ rows: [[{ columnSpan: 2 }], [{}, {}], [{}, {}]] });
  });
});
