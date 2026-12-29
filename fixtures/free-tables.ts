import { visualGlyphs, type Run } from './arabic.ts';
import { fontObject, hex4 } from './blocks.ts';
import { PdfBuilder } from './builder.ts';

/**
 * A page with a table that no line and no tag shows, and with contents that look like one and are none. The
 * table has a head over two columns, a group, a name of two lines, an empty cell and a row of totals. For
 * docs/tools/pdf-to-blocks.md.
 */
interface Words {
  readonly title: string;
  readonly text: string;
  readonly over: string;
  /** Names first. Undefined where the cell is empty, and a second line of a name begins with a space. */
  readonly rows: readonly (readonly (string | undefined)[])[];
  readonly contents: readonly (readonly [text: string, page: string])[];
}

const english: Words = {
  title: 'Visitors of the library',
  text: 'The numbers are in thousands, and the change is that of one year.',
  over: 'Visitors',
  rows: [
    ['Branch', '2025', '2026', 'Change'],
    ['In the city'],
    ['Harbour', '1,204', '1,310', '8.8%'],
    ['Old town and the', '87', undefined, '-'],
    [' market hall'],
    ['University', '960', '912', '-5.0%'],
    ['Total', '2,251', '2,222', '-1.3%'],
  ],
  contents: [
    ['What the library did', '3'],
    ['Its rooms', '7'],
    ['Its books', '12'],
    ['Its people', '20'],
  ],
};
const arabic: Words = {
  title: 'زوار المكتبة',
  text: 'الأرقام بالآلاف، والتغير هو تغير سنة واحدة.',
  over: 'الزوار',
  rows: [
    ['الفرع', '2025', '2026', 'التغير'],
    ['في المدينة'],
    ['الميناء', '1,204', '1,310', '8.8%'],
    ['البلدة القديمة و', '87', undefined, '-'],
    [' قاعة السوق'],
    ['الجامعة', '960', '912', '-5.0%'],
    ['المجموع', '2,251', '2,222', '-1.3%'],
  ],
  contents: [
    ['ما فعلته المكتبة', '3'],
    ['غرفها', '7'],
    ['كتبها', '12'],
    ['أهلها', '20'],
  ],
};

const [WIDTH, HEIGHT, EDGE, SIZE] = [595, 842, 60, 11];
/** Where the figures of each column end, from the edge at which the lines begin. */
const COLUMNS = [250, 330, 420];

/** A figure with its signs runs from the left, also in Arabic. */
const runsOf = (text: string): Run[] =>
  (text.match(/-?\d[\d.,%]*|[^\d-]+|-/gu) ?? []).map((part) => ({
    text: part,
    dir: /[\u0600-\u06FF]/u.test(part) ? 'rtl' : 'ltr',
  }));

export function freeTablesPdf(isArabic: boolean): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const words = isArabic ? arabic : english;
  const glyphs: string[] = [];
  const codeOf = (glyph: string) => {
    if (!glyphs.includes(glyph)) glyphs.push(glyph);
    return hex4(glyphs.indexOf(glyph) + 1);
  };
  const content: string[] = [];
  /** "from" is the distance from the edge at which lines begin. A figure ends there. */
  const say = (
    text: string,
    y: number,
    from = 0,
    { size = SIZE, font = 'F', ends = false } = {},
  ) => {
    const line = visualGlyphs({
      base: isArabic ? 'rtl' : 'ltr',
      runs: isArabic ? runsOf(text) : [{ text, dir: 'ltr' }],
    });
    const width = (line.length * size) / 2;
    const start = ends ? from - width : from;
    const x = isArabic ? WIDTH - EDGE - start - width : EDGE + start;
    content.push(
      `BT /${font} ${String(size)} Tf 1 0 0 1 ${String(x)} ${String(HEIGHT - y)} Tm <${line.map(codeOf).join('')}> Tj ET`,
    );
  };
  say(words.title, 130, 0, { size: 20, font: 'B' });
  say(words.text, 165);
  say(words.over, 205, isArabic ? 263 : 257);
  let y = 205;
  for (const [name = '', ...figures] of words.rows) {
    // The second line of a name is nearer to the first than the next row is.
    const isSecond = name.startsWith(' ');
    y += isSecond ? 13 : 18;
    say(name.trim(), y, isSecond ? 10 : 0);
    for (const [column, figure] of figures.entries())
      if (figure !== undefined) say(figure, y, COLUMNS[column], { ends: true });
  }
  for (const [at, [text, page]] of words.contents.entries()) {
    say(text, 420 + at * 18);
    say(page, 420 + at * 18, 470, { ends: true });
  }
  const fonts = `/F ${fontObject(pdf, glyphs, 'Synthetic')} /B ${fontObject(pdf, glyphs, 'Synthetic-Bold')}`;
  const stream = pdf.add('', Buffer.from(content.join('\n'), 'latin1'));
  pdf.setPages([
    pdf.add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${String(WIDTH)} ${String(HEIGHT)}] /Contents ${stream} ` +
        `/Resources << /Font << ${fonts} >> >> >>`,
    ),
  ]);
  return pdf.build();
}
