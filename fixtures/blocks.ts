import { visualGlyphs, type Run } from './arabic.ts';
import { PdfBuilder } from './builder.ts';

/**
 * Two pages with what a Word file has: a heading, paragraphs, both kinds of lists, a table with lines, a
 * picture, two columns, and a header and a number on every page. In both directions, and with or without
 * tags. For docs/tools/pdf-to-blocks.md.
 */
export interface BlocksOptions {
  readonly isArabic: boolean;
  readonly isTagged: boolean;
}

interface Words {
  readonly header: string;
  readonly footer: string;
  readonly title: string;
  readonly text: readonly string[];
  readonly items: readonly (readonly [label: string, text: string])[];
  readonly cells: readonly (readonly string[])[];
  readonly after: string;
  readonly columns: readonly (readonly string[])[];
}

const english: Words = {
  header: 'The library of the city',
  footer: 'Page',
  title: 'What the library did',
  text: [
    'The library opened its new rooms in the first week of March, and more people came',
    'than in any month before. Most of them stayed for longer than an hour.',
  ],
  items: [
    ['•', 'A room for children'],
    ['•', 'A room for quiet work'],
    ['1.', 'Bring a card'],
    ['2.', 'Choose a book'],
  ],
  cells: [
    ['Month', 'Visitors'],
    ['March', '4210'],
    ['April', '3975'],
  ],
  after: 'The numbers are those of the first two months.',
  columns: [
    [
      'The oldest book of the library',
      'was printed in the year 1602 and',
      'came from a house at the harbour',
      'that no longer stands.',
    ],
    [
      'It can be seen on the last Friday',
      'of every month, when the rooms in',
      'the cellar are open to all people',
      'who ask for it at the desk.',
    ],
  ],
};
const arabic: Words = {
  header: 'مكتبة المدينة',
  footer: 'صفحة',
  title: 'أعمال المكتبة',
  text: [
    'افتتحت المكتبة قاعاتها الجديدة في الأسبوع الأول من شهر مارس وزارها عدد من الناس',
    'أكبر من أي شهر سابق. وبقي معظمهم أكثر من ساعة.',
  ],
  items: [
    ['•', 'قاعة للأطفال'],
    ['•', 'قاعة للعمل الهادئ'],
    ['1.', 'أحضر بطاقتك'],
    ['2.', 'اختر كتابا'],
  ],
  cells: [
    ['الشهر', 'الزوار'],
    ['مارس', '4210'],
    ['أبريل', '3975'],
  ],
  after: 'هذه أرقام الشهرين الأولين فقط.',
  columns: [
    [
      'طبع أقدم كتاب في المكتبة سنة 1602',
      'وجاء من بيت قريب من الميناء لم يعد',
      'قائما اليوم وقد أهداه صاحبه إلى أهل',
      'المدينة قبل وفاته.',
    ],
    [
      'يمكن للجميع رؤية هذا الكتاب في يوم',
      'الجمعة الأخير من كل شهر حين تفتح',
      'القاعات القديمة لكل من يطلب ذلك من',
      'موظف الاستقبال.',
    ],
  ],
};

const [LEFT, RIGHT, HEIGHT] = [60, 535, 842];
const SIZE = 11;

/** Numbers run from left to right in both languages. */
const runsOf = (text: string, isArabic: boolean): Run[] =>
  isArabic
    ? (text.match(/\d+|\D+/g) ?? []).map((part) => ({
        text: part,
        dir: /\d/.test(part) ? 'ltr' : 'rtl',
      }))
    : [{ text, dir: 'ltr' }];

export const hex4 = (value: number) => value.toString(16).toUpperCase().padStart(4, '0');

export function blocksPdf({ isArabic, isTagged }: BlocksOptions): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const words = isArabic ? arabic : english;
  const glyphs: string[] = [];
  const codeOf = (glyph: string) => {
    if (!glyphs.includes(glyph)) glyphs.push(glyph);
    return hex4(glyphs.indexOf(glyph) + 1);
  };
  /** From the side that the language begins at, "from" points away from the edge of its column. */
  const say = (
    text: string,
    y: number,
    { from = 0, size = SIZE, font = 'F', left = LEFT, right = RIGHT } = {},
  ) => {
    const line = visualGlyphs({
      base: isArabic ? 'rtl' : 'ltr',
      runs: runsOf(text, isArabic),
    });
    const x = isArabic ? right - from - (line.length * size) / 2 : left + from;
    return `BT /${font} ${String(size)} Tf 1 0 0 1 ${String(x)} ${String(HEIGHT - y)} Tm <${line.map(codeOf).join('')}> Tj ET`;
  };

  const root = isTagged ? pdf.add('') : '';
  const contentOf: string[] = [];
  const pageRefs = [pdf.add(''), pdf.add('')];
  const elements: string[] = [];
  const marked: string[][] = [[], []];
  let page = 0;
  /** What is drawn, inside a tag of its own if the file has tags. Gives the element of the tag. */
  const draw = (name: string, content: string, parent = root, more = ''): string => {
    if (!isTagged || name === '') {
      contentOf.push(isTagged ? `/Artifact BMC ${content} EMC` : content);
      return '';
    }
    const own = marked[page] ?? [];
    const number = own.length;
    contentOf.push(`/${name} << /MCID ${String(number)} >> BDC ${content} EMC`);
    const element = pdf.add(
      `<< /Type /StructElem /S /${name} /P ${parent} /Pg ${pageRefs[page] ?? ''} /K ${String(number)} ${more} >>`,
    );
    own.push(element);
    return element;
  };
  /** An element that holds others. */
  const hold = (name: string, make: (own: string) => string[], parent = root): string => {
    if (!isTagged) {
      make('');
      return '';
    }
    const own = pdf.add('');
    pdf.set(own, `<< /Type /StructElem /S /${name} /P ${parent} /K [${make(own).join(' ')}] >>`);
    return own;
  };
  const both = () => {
    draw('', say(words.header, 40, { size: 9 }));
    draw('', say(`${words.footer} ${String(page + 1)}`, 810, { size: 9 }));
  };

  // The first page.
  both();
  elements.push(draw('H1', say(words.title, 130, { size: 20, font: 'B' })));
  elements.push(draw('P', words.text.map((line, at) => say(line, 165 + at * 16)).join('\n')));
  // Two items with dots, then two with numbers.
  for (const from of [0, 2]) {
    elements.push(
      hold('L', (list) =>
        words.items.slice(from, from + 2).map(([label, text], at) => {
          const y = 215 + (from + at) * 16;
          return hold(
            'LI',
            (item) => [
              draw('Lbl', say(label, y, { from: 10 }), item),
              draw('LBody', say(text, y, { from: 28 }), item),
            ],
            list,
          );
        }),
      ),
    );
  }
  const [top, row, half] = [300, 24, (LEFT + RIGHT) / 2];
  const bottom = top + row * words.cells.length;
  const lines = [...words.cells.map((_, at) => top + at * row), bottom].map(
    (y) => `${String(LEFT)} ${String(HEIGHT - y)} m ${String(RIGHT)} ${String(HEIGHT - y)} l S`,
  );
  const sides = [LEFT, half, RIGHT].map(
    (x) => `${String(x)} ${String(HEIGHT - top)} m ${String(x)} ${String(HEIGHT - bottom)} l S`,
  );
  draw('', [...lines, ...sides].join('\n'));
  elements.push(
    hold('Table', (table) =>
      words.cells.map((cells, at) =>
        hold(
          'TR',
          (own) =>
            cells.map((cell, column) =>
              draw(
                at === 0 ? 'TH' : 'TD',
                say(cell, top + at * row + 16, { from: column === 0 ? 6 : half - LEFT + 6 }),
                own,
              ),
            ),
          table,
        ),
      ),
    ),
  );
  const image = pdf.add(...pictureObject());
  elements.push(
    draw(
      'Figure',
      `q 120 0 0 90 240 ${String(HEIGHT - 490)} cm /Im Do Q`,
      root,
      '/Alt (A small picture)',
    ),
  );
  elements.push(draw('P', say(words.after, 520)));
  const contents = [contentOf.splice(0).join('\n')];

  // The second page, in two columns.
  page = 1;
  both();
  for (const [at, column] of words.columns.entries()) {
    const isLeft = at === 0 ? !isArabic : isArabic;
    const place = isLeft ? { left: LEFT, right: 275 } : { left: 320, right: RIGHT };
    elements.push(
      draw('P', column.map((line, nth) => say(line, 140 + nth * 16, place)).join('\n')),
    );
  }
  contents.push(contentOf.join('\n'));

  const fonts = `/F ${fontObject(pdf, glyphs, 'Synthetic')} /B ${fontObject(pdf, glyphs, 'Synthetic-Bold')}`;
  for (const [at, ref] of pageRefs.entries()) {
    const stream = pdf.add('', Buffer.from(contents[at] ?? '', 'latin1'));
    pdf.set(
      ref,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${stream} /StructParents ${String(at)} ` +
        `/Resources << /Font << ${fonts} >> /XObject << /Im ${image} >> >> >>`,
    );
  }
  pdf.setPages(pageRefs);
  if (isTagged) {
    const parents = marked.map((own, at) => `${String(at)} [${own.join(' ')}]`).join(' ');
    pdf.set(
      root,
      `<< /Type /StructTreeRoot /K [${elements.join(' ')}] /ParentTree << /Nums [${parents}] >> >>`,
    );
    pdf.catalogue.push(`/StructTreeRoot ${root} /MarkInfo << /Marked true >>`);
  }
  return pdf.build();
}

/** Two colours side by side. */
function pictureObject(): [body: string, data: Uint8Array] {
  const row = [255, 200, 0, 0, 90, 160];
  return [
    '/Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceRGB /BitsPerComponent 8',
    Uint8Array.from([...row, ...row]),
  ];
}

/** Every sign is half as wide as it is high. The font is not embedded, as in "generateArabicPdf". */
export function fontObject(pdf: PdfBuilder, glyphs: readonly string[], name: string): string {
  const entries = glyphs.map((glyph, at) => {
    const letters = Array.from(glyph.normalize('NFKC'), (letter) => hex4(letter.charCodeAt(0)));
    return `<${hex4(at + 1)}> <${letters.join('')}>`;
  });
  const blocks = Array.from({ length: Math.ceil(entries.length / 100) }, (_, at) =>
    entries.slice(at * 100, (at + 1) * 100),
  ).map((some) => `${String(some.length)} beginbfchar\n${some.join('\n')}\nendbfchar`);
  const table = `/CIDInit /ProcSet findresource begin 12 dict begin begincmap
/CMapName /Adobe-Identity-UCS def /CMapType 2 def
1 begincodespacerange <0000> <FFFF> endcodespacerange
${blocks.join('\n')}
endcmap end end`;
  const descriptor = pdf.add(
    `<< /Type /FontDescriptor /FontName /${name} /Flags 4 /FontBBox [0 -200 1000 800] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 700 /StemV 80 >>`,
  );
  const descendant = pdf.add(
    `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /FontDescriptor ${descriptor} /DW 500 ` +
      `/CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> >>`,
  );
  const unicode = pdf.add('', Buffer.from(table));
  return pdf.add(
    `<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${descendant}] /ToUnicode ${unicode} >>`,
  );
}
