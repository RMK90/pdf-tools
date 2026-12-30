import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it, test } from 'vitest';
import { blocksProblems, textOfBlock, type DocumentBlocks } from '@pdf-tools/reading';
import {
  arabicDocument,
  documentOf,
  englishDocument,
  makerOf,
  mixedDocument,
  pageOf,
} from './made.ts';
import { checkDocx, checkDocxFile, writeDocx, writeDocxFile, type PageToCheck } from './index.ts';
import { Counter } from './read/counting.ts';
import { readPagesOf } from './read/pages.ts';
import { sumOf } from './write/zip.ts';

const ar = makerOf('rtl');
const en = makerOf('ltr');
const partOf = (document: DocumentBlocks, name = 'word/document.xml') =>
  strFromU8(unzipSync(writeDocx(document))[name] ?? new Uint8Array());
const bodyOf = (...blocks: Parameters<typeof ar.section>[1][]) =>
  partOf(documentOf([pageOf(0, [ar.section(1, ...blocks)])]));
const runsIn = (xml: string) => [...xml.matchAll(/<w:r>.*?<\/w:r>/g)].map(([run]) => run);

/** The page as its own reader gives it: the labels of the items are in its text. */
const pagesOf = ({ pages }: DocumentBlocks): PageToCheck[] =>
  pages.map(({ sections, leftOut }) => ({
    text: [
      ...leftOut.map(({ text }) => text),
      ...sections.flatMap(({ blocks }) => blocks.map(textOfBlock)),
    ].join('\n'),
    leftOut,
  }));
const labelsOf = (document: DocumentBlocks) =>
  [...readPagesOf(writeDocx(document)).values()]
    .flat()
    .flatMap(({ label }) => (label === undefined ? [] : [label.text]));
const labelsIn = ({ pages }: DocumentBlocks) =>
  pages.flatMap(({ sections }) =>
    sections.flatMap(({ blocks }) =>
      blocks.flatMap((block) =>
        block.kind === 'list' ? block.items.map(({ label }) => label) : [],
      ),
    ),
  );

describe.each([
  ['arabic', arabicDocument],
  ['english', englishDocument],
  ['mixed', mixedDocument],
])('the %s document', (_, document) => {
  it('keeps the contract', () => {
    expect(blocksProblems(document)).toEqual([]);
  });

  it('has every letter on its page', () => {
    expect(checkDocx(writeDocx(document), pagesOf(document))).toEqual([]);
  });
});

describe('direction', () => {
  it('marks an Arabic paragraph and its runs, and not the Latin word in it', () => {
    const xml = bodyOf(ar.says('افتح ملف PDF الآن'));
    expect(xml).toContain('<w:bidi/>');
    expect(runsIn(xml).map((run) => run.includes('<w:rtl/>'))).toEqual([true, false, true]);
    expect(runsIn(xml)[1]).toContain('>PDF<');
  });

  it('marks nothing in an English paragraph but its Arabic word', () => {
    const xml = partOf(
      documentOf([pageOf(0, [en.section(1, en.says('The word مرحبا means hello'))])]),
    );
    expect(xml).not.toContain('<w:bidi/>');
    expect(xml.match(/<w:rtl\/>/g)).toHaveLength(1);
  });

  it('gives a space the direction of the words on both sides of it', () => {
    const xml = bodyOf(
      ar.says(
        'نظام ',
        { text: 'Windows', isBold: true },
        { text: ' ', direction: 'rtl' },
        { text: 'Server', isItalic: true },
        ' جديد',
      ),
    );
    expect(runsIn(xml).map((run) => run.includes('<w:rtl/>'))).toEqual([
      true,
      false,
      false,
      false,
      true,
    ]);
  });

  it('keeps the parts of a number from the left together, whoever orders them', () => {
    // Between digits, an ordinary space and the low quotation mark of some fonts take the direction of an
    // Arabic paragraph, and "1 625,1" would read as "625,1 1".
    const number = (text: string) =>
      runsIn(bodyOf(ar.says('المجموع ', { text, direction: 'ltr' })))[1];
    expect(number('1 625,1')).toContain('>1\u00A0625,1<');
    expect(number('1326\u201A6')).toContain('>1326,6<');
    expect(runsIn(bodyOf(ar.says('عام 12 345')))[0]).toContain('12 345');
  });

  it('turns tables and columns round, and leaves English ones', () => {
    const [arabic, english] = [partOf(arabicDocument), partOf(englishDocument)];
    expect(arabic).toContain('<w:bidiVisual/>');
    expect(arabic).toMatch(/<w:cols w:num="2"[^>]*\/><w:bidi\/><\/w:sectPr>/);
    expect(english).not.toContain('<w:bidiVisual/>');
    expect(english).not.toContain('<w:bidi/>');
  });

  it('names the end of a line "right" in both directions, since Word turns it round', () => {
    const end = { align: 'end' } as const;
    expect(bodyOf({ ...ar.says('نص'), ...end })).toContain('<w:jc w:val="right"/>');
    expect(bodyOf({ ...en.says('text'), ...end })).toContain('<w:jc w:val="right"/>');
    expect(bodyOf(ar.says('نص'))).not.toContain('<w:jc ');
  });

  it('gives bold, italic and size twice, since Arabic letters have marks of their own', () => {
    const xml = bodyOf(
      ar.says('عادي وطويل جدا', { text: 'مهم', isBold: true, isItalic: true, size: 14 }),
    );
    expect(runsIn(xml)[1]).toContain(
      '<w:b/><w:bCs/><w:i/><w:iCs/><w:sz w:val="28"/><w:szCs w:val="28"/><w:rtl/>',
    );
  });

  // Word turns the parts of a number round at a slash when its run is marked right to left: 15/06/2026
  // showed as 2026/06/15 and 3/4 as 4/3 (seen in Word, S41). Unicode, and so the page, does not.
  it.each([
    ['في 15/06/2026 نحو', '15/06/2026'],
    ['في ١٥/٠٦/٢٠٢٦ نحو', '١٥/٠٦/٢٠٢٦'],
    ['وزنه 3/4 كيلو', '3/4'],
    ['الوثيقة ج٤/٧٦ من', '٤/٧٦'],
  ])('keeps the parts of a number with a slash in their order: %s', (text, number) => {
    const own = runsIn(bodyOf(ar.says(text))).filter(
      (run) => run.includes('/0') || run.includes(number),
    );
    expect(own).toEqual([expect.stringContaining(`>${number}<`)]);
    expect(own[0]).not.toContain('<w:rtl/>');
  });

  it('leaves the signs and spaces around such a number to the paragraph', () => {
    const [xml] = [bodyOf(ar.says('من 15/06/2026 - 20/06/2026، 3/4 COVID ثم'))];
    const fromRight = runsIn(xml).filter((run) => run.includes('<w:rtl/>'));
    expect(fromRight.map((run) => /<w:t[^>]*>([^<]*)/.exec(run)?.[1])).toEqual([
      'من ',
      ' - ',
      '، ',
      ' ',
      ' ثم',
    ]);
  });

  it('leaves other numbers in the run of the text', () => {
    expect(runsIn(bodyOf(ar.says('نحو 1,250.75 و12.5% و2024-2025 و1:30')))).toHaveLength(1);
  });
});

describe('text that people edit', () => {
  it('has no line breaks, and no empty paragraphs as space', () => {
    for (const document of [arabicDocument, mixedDocument]) {
      const xml = partOf(document);
      expect(xml).not.toContain('<w:br/>');
      const outside = xml.replace(/<w:tc>.*?<\/w:tc>/g, '');
      const empty = [...outside.matchAll(/<w:p>(?:(?!<\/w:p>).)*<\/w:p>/g)].filter(
        ([paragraph]) =>
          !/<w:t[ >]|<w:drawing>/.test(paragraph) && !paragraph.includes('w:line="120"'),
      );
      expect(empty).toEqual([]);
    }
  });

  it('says in the style what most of the text looks like, and in a run only what differs', () => {
    const document = documentOf([
      pageOf(0, [
        en.section(
          1,
          en.title(1, 'Title', { size: 20, colour: '1f4e79' }),
          en.says({ text: 'Most of the text', size: 9.5, colour: '333333' }),
          en.says({ text: 'Small', size: 7, colour: '333333' }),
        ),
      ]),
    ]);
    expect(runsIn(partOf(document))).toEqual([
      '<w:r><w:t xml:space="preserve">Title</w:t></w:r>',
      '<w:r><w:t xml:space="preserve">Most of the text</w:t></w:r>',
      '<w:r><w:rPr><w:sz w:val="14"/><w:szCs w:val="14"/></w:rPr><w:t xml:space="preserve">Small</w:t></w:r>',
    ]);
    const styles = partOf(document, 'word/styles.xml');
    expect(styles).toContain('<w:sz w:val="19"/>');
    expect(styles).toMatch(/Heading1.*?<w:sz w:val="40"\/>/);
  });

  it('shows letters that stood white on a dark ground', () => {
    expect(partOf(englishDocument)).not.toContain('ffffff');
  });

  it('goes on with a paragraph over the end of a page, with a space and the mark between', () => {
    const xml = partOf(
      documentOf([
        pageOf(0, [en.section(1, en.says('It goes on'))]),
        pageOf(1, [en.section(1, { ...en.says('over the page.'), continues: true })]),
      ]),
    );
    expect(xml.match(/<w:p>/g)).toHaveLength(1);
    expect(xml).toMatch(/goes on<.*w:name="Page_2".*> over the page\./);
  });

  it('puts two halves of a word together at the end of a page', () => {
    const xml = partOf(
      documentOf([
        pageOf(0, [en.section(1, en.says('well-'))]),
        pageOf(1, [en.section(1, { ...en.says('known'), continues: true })]),
      ]),
    );
    expect(xml).toContain('>well-<');
    expect(xml).toContain('>known<');
  });

  it('writes text that XML does not allow without what it does not allow', () => {
    const document = documentOf([
      pageOf(0, [en.section(1, en.says('a < b & "c"\u0001\uD800 ]]> \u{1F600}'))]),
    ]);
    expect(readPagesOf(writeDocx(document)).get(0)?.[0]?.text).toBe('a < b & "c" ]]> \u{1F600}');
  });

  it('packs the file west of Greenwich too', () => {
    const before = process.env['TZ'];
    process.env['TZ'] = 'America/New_York';
    try {
      expect(new Date('1980-01-01T00:00:00Z').getFullYear()).toBe(1979);
      expect(writeDocx(mixedDocument).length).toBeGreaterThan(0);
    } finally {
      if (before === undefined) delete process.env['TZ'];
      else process.env['TZ'] = before;
    }
  });
});

describe('pages', () => {
  const page = (at: number, ...said: string[]) =>
    pageOf(at, said.length === 0 ? [] : [en.section(1, ...said.map((one) => en.says(one)))]);

  it('names every page, also those that hold nothing', () => {
    const xml = partOf(documentOf([page(0), page(1, 'one'), page(2), page(3)]));
    expect([...xml.matchAll(/w:name="(Page_\d+)"/g)].map(([, name]) => name)).toEqual([
      'Page_1',
      'Page_2',
      'Page_3',
      'Page_4',
    ]);
    expect(xml.match(/<w:p>/g)).toHaveLength(1);
    expect(partOf(documentOf([page(0)]))).toContain('<w:p>');
  });

  it('begins a new one after a page that was not full, and otherwise lets the text run on', () => {
    const full = Array.from({ length: 40 }, () => 'A line of text.');
    expect(partOf(documentOf([page(0, ...full), page(1, 'next')]))).not.toContain(
      'pageBreakBefore',
    );
    expect(partOf(documentOf([page(0, 'short'), page(1, 'next')]))).toContain('pageBreakBefore');
  });

  it('takes the size of the page, and no larger one than Word opens', () => {
    const wide = documentOf([
      pageOf(0, [en.section(1, en.says('x'))], { width: 842, height: 595 }),
    ]);
    expect(partOf(wide)).toContain('<w:pgSz w:w="16840" w:h="11900" w:orient="landscape"/>');
    const poster = pageOf(0, [en.section(1, en.says('x'))], { width: 2384, height: 3370 });
    const height = Number(/w:h="(\d+)"/.exec(partOf(documentOf([poster])))?.[1]);
    expect(height).toBeLessThanOrEqual(31_680);
  });
});

describe('lists', () => {
  it.each([
    ['arabic', arabicDocument],
    ['english', englishDocument],
  ])('counts as the page does: %s', (_, document) => {
    const eastern = (text: string) =>
      text.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
    expect(labelsOf(document)).toEqual(labelsIn(document).map(eastern));
  });

  it('goes on with a list after a paragraph, and does not begin a second one', () => {
    const document = documentOf([
      pageOf(0, [
        en.section(
          1,
          en.list(['1.', 'a', 'decimal', 1], ['2.', 'b', 'decimal', 2]),
          en.says('between'),
          en.list(['3.', 'c', 'decimal', 3]),
        ),
      ]),
    ]);
    const ids = [...partOf(document).matchAll(/<w:numId w:val="(\d+)"\/>/g)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(1);
  });

  it('begins again where the page does, and where it leaves a number out', () => {
    const document = documentOf([
      pageOf(0, [
        en.section(
          1,
          en.list(['1.', 'a', 'decimal', 1], ['2.', 'b', 'decimal', 2]),
          en.list(['1.', 'c', 'decimal', 1], ['7.', 'd', 'decimal', 7], ['8.', 'e', 'decimal', 8]),
        ),
      ]),
    ]);
    expect(labelsOf(document)).toEqual(['1.', '2.', '1.', '7.', '8.']);
  });

  it('leaves a label that Word cannot count as text', () => {
    const document = documentOf([
      pageOf(0, [en.section(1, en.list(['Rule X', 'text'], ['5%', 'more', 'decimal', 5]))]),
    ]);
    expect(labelsOf(document)).toEqual([]);
    expect(
      readPagesOf(writeDocx(document))
        .get(0)
        ?.map(({ text }) => text),
    ).toEqual(['Rule X\ttext', '5%\tmore']);
  });

  it.each([
    [['14-2', '14-3', '14-4'], 2, ['14-2', '14-3', '14-4']],
    [['01.', '02.'], 1, ['01.', '02.']],
    [['Article 9', 'Article 10'], 9, ['Article 9', 'Article 10']],
  ])('counts within a label: %j', (labels, first, wanted) => {
    const items = labels.map((label, at) => [label, 'text', 'decimal', first + at] as const);
    const document = documentOf([pageOf(0, [en.section(1, en.list(...items))])]);
    expect(labelsOf(document)).toEqual(wanted);
    expect(partOf(document, 'word/numbering.xml').match(/<w:num /g)).toHaveLength(1);
  });
});

describe('tables', () => {
  it('writes cells that cover others, head rows and widths', () => {
    const xml = partOf(arabicDocument);
    expect(xml.match(/<w:gridSpan w:val="2"\/>/g)).toHaveLength(1);
    expect(xml.match(/<w:vMerge w:val="restart"\/>/g)).toHaveLength(3);
    expect(xml.match(/<w:vMerge\/>/g)).toHaveLength(3);
    expect(xml.match(/<w:tblHeader\/>/g)).toHaveLength(2);
    const widths = [...xml.matchAll(/<w:gridCol w:w="(\d+)"\/>/g)].map(([, width]) =>
      Number(width),
    );
    expect(widths[0]).toBeCloseTo(2 * (widths[1] ?? 0), -1);
    // Every row has the width of the table.
    for (const [row] of xml.matchAll(/<w:tr>.*?<\/w:tr>/g)) {
      const sum = [...row.matchAll(/<w:tcW w:w="(\d+)"/g)].reduce(
        (all, [, one]) => all + Number(one),
        0,
      );
      expect(sum).toBe(widths.reduce((all, one) => all + one, 0));
    }
  });

  it('gives what follows a table some room, without an empty paragraph', () => {
    const xml = partOf(
      documentOf([pageOf(0, [en.section(1, en.table([1], 0, ['cell']), en.says('after'))])]),
    );
    expect(xml).toMatch(/<\/w:tbl><w:p><w:pPr><w:spacing w:before="120"\/><\/w:pPr>.*after/);
  });

  it('keeps two tables that touch apart', () => {
    const xml = partOf(englishDocument);
    expect(xml).not.toContain('</w:tbl><w:tbl>');
    // The room below a table is not for the first cell of the next.
    expect(xml).not.toMatch(/<w:tc>(?:(?!<\/w:tc>).)*w:before="120"/);
  });
});

describe('pictures', () => {
  it('puts one that shows twice into the file once, and says what it shows', () => {
    const files = Object.keys(unzipSync(writeDocx(englishDocument)));
    expect(files.filter((name) => name.startsWith('word/media/'))).toEqual([
      'word/media/image1.png',
    ]);
    expect(partOf(englishDocument).match(/r:embed="picture1"/g)).toHaveLength(2);
    expect(partOf(arabicDocument)).toContain('descr="شعار &quot;الشركة&quot;"');
  });
});

describe('a file whose pictures were put aside', () => {
  const file = () => {
    const shelf = new Map(
      [...englishDocument.pictures].map(([number, { bytes }]) => [
        number,
        { file: new Blob([bytes.slice()]), sum: sumOf(bytes) },
      ]),
    );
    const pictures = new Map(
      [...englishDocument.pictures].map(([number, picture]) => [
        number,
        { ...picture, bytes: new Uint8Array() },
      ]),
    );
    return writeDocxFile({ ...englishDocument, pictures }, shelf);
  };

  it('is the same, byte by byte, as one that was made in memory', async () => {
    expect(new Uint8Array(await file().arrayBuffer())).toEqual(writeDocx(englishDocument));
    expect(file().type).toContain('wordprocessingml.document');
  });

  it('is checked without its pictures, and as well', async () => {
    const pages = pagesOf(englishDocument);
    expect(await checkDocxFile(file(), pages)).toEqual([]);
    const more = pages.map((page, at) => (at === 1 ? { ...page, text: `${page.text} xyz` } : page));
    expect(await checkDocxFile(file(), more)).toEqual([
      { page: 1, missing: 3, added: 0, wrongNumbers: 0, tables: 0 },
    ]);
  });

  it('is no Word file when its end is missing', async () => {
    const whole = file();
    await expect(checkDocxFile(whole.slice(0, whole.size - 9), [])).rejects.toThrow();
  });
});

describe('the check', () => {
  const one = (text: string, ...rest: string[]) =>
    writeDocx(
      documentOf([text, ...rest].map((own, at) => pageOf(at, [en.section(1, en.says(own))]))),
    );
  const page = (text: string, leftOut: PageToCheck['leftOut'] = []): PageToCheck => ({
    text,
    leftOut,
  });

  it('says how many letters are missing and how many are too many, and on which page', () => {
    expect(
      checkDocx(one('same', 'losing', 'twice twice'), [
        page('same'),
        page('losing all'),
        page('twice'),
      ]),
    ).toEqual([
      { page: 1, missing: 3, added: 0, wrongNumbers: 0, tables: 0 },
      { page: 2, missing: 0, added: 5, wrongNumbers: 0, tables: 0 },
    ]);
  });

  it('names a page that the file does not have at all', () => {
    expect(checkDocx(one('one'), [page('one'), page('two')])).toEqual([
      { page: 1, missing: 3, added: 0, wrongNumbers: 0, tables: 0 },
    ]);
  });

  it('says that Word will count another number than the page shows', () => {
    const file = writeDocx(
      documentOf([
        pageOf(0, [
          en.section(
            1,
            en.list(['1.', 'First thing', 'decimal', 1], ['2.', 'Next thing', 'decimal', 2]),
          ),
        ]),
      ]),
    );
    expect(checkDocx(file, [page('1. First thing\n3. Next thing')])).toEqual([
      { page: 0, missing: 0, added: 0, wrongNumbers: 1, tables: 0 },
    ]);
  });

  it('sees a digit of the text that changed its script', () => {
    expect(checkDocx(one('year 2026'), [page('year ٢٠٢٦')])).toEqual([
      { page: 0, missing: 4, added: 4, wrongNumbers: 0, tables: 0 },
    ]);
  });

  // The false alarms of S38, and a few that our own writer would raise.
  test.each([
    ['the numbers of a list, which are no text', en.list(['1.', 'one', 'decimal', 1]), '1. one'],
    ['a list with ١ ٢ ٣', ar.list(['١-', 'واحد', 'arabic-indic', 1]), '١- واحد'],
    ['a list with the letter o as its sign', en.list(['o', 'ring']), 'o ring'],
    ['the yeh of Persian in an Arabic text', ar.says('في علي'), 'فی علی'],
    ['the kaf and heh of Persian and Urdu', ar.says('كتابه'), 'کتابھ'],
    ['digits of Persian', ar.says('عام ٢٠٢٦'), 'عام ۲۰۲۶'],
    ['shapes and joined letters', ar.says('لا إله'), 'ﻻ إﻟﻪ'],
    ['joined Latin letters', en.says('office'), 'oﬃce'],
    ['vowel marks and stretched words', ar.says('محمد'), 'مُحـــمَّد'],
    ['a hyphen at the end of a line, and signs', en.says('wellknown • text'), 'well-\nknown text'],
  ])('raises no alarm for %s', (_, block, text) => {
    const file = writeDocx(documentOf([pageOf(0, [en.section(1, block)])]));
    expect(checkDocx(file, [page(text)])).toEqual([]);
  });

  it('raises none for headers, footers and what stands on its side in the margin', () => {
    expect(
      checkDocx(one('Text.'), [
        page('Report 2026\nText.\nPage 7\nPrinted by us', [
          { text: 'Report 2026', why: 'header' },
          { text: 'Page 7', why: 'footer' },
          { text: 'Printed by us', why: 'margin' },
        ]),
      ]),
    ).toEqual([]);
  });

  it('counts a list with shared levels on, and begins it again where the file says so', () => {
    const level = (at: number, format: string, text: string) =>
      `<w:lvl w:ilvl="${String(at)}"><w:start w:val="1"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${text}"/></w:lvl>`;
    const xml = `<w:numbering><w:abstractNum w:abstractNumId="4">${level(0, 'upperRoman', '%1.')}${level(1, 'lowerLetter', '%1%2)')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="4"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="4"/></w:num><w:num w:numId="3"><w:abstractNumId w:val="4"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="9"/></w:lvlOverride></w:num></w:numbering>`;
    const counter = new Counter(xml);
    const given = [
      ['1', 0],
      ['1', 1],
      ['1', 1],
      ['2', 0],
      ['2', 1],
      ['3', 0],
      ['3', 0],
      ['1', 1],
    ] as const;
    expect(given.map(([id, at]) => counter.next(id, at)?.text)).toEqual([
      'I.',
      'Ia)',
      'Ib)',
      'II.',
      'IIa)',
      'IX.',
      'X.',
      'Xa)',
    ]);
  });
});
