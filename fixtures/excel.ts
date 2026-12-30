import { visualGlyphs, type Run } from './arabic.ts';
import { fontObject, hex4 } from './blocks.ts';
import { PdfBuilder } from './builder.ts';
import { wordPages, wordPdf } from './word.ts';

/**
 * The pages of "excelPdf", counted from 0: those of "wordPdf", with a small table on the first, and one with
 * two tables of numbers, dates, codes and texts that begin like a formula (docs/tools/pdf-to-excel.md).
 */
export const excelPages = { ...wordPages, first: 0, numbers: 6 } as const;

export const excelPdf = ({
  isArabic = false,
  /** With numbers such as 1,403, of which only the other table says what they are. */
  isOpen = false,
} = {}): Uint8Array<ArrayBuffer> => wordPdf({ isArabic, more: [numbersPdf(isArabic, isOpen)] });

const OPEN = ['1,403', '2,150', '3,127'];

interface Words {
  readonly text: string;
  readonly open: string;
  readonly money: readonly (readonly string[])[];
  readonly parts: readonly (readonly string[])[];
}
const english: Words = {
  text: 'What the library spent on its books and its rooms.',
  open: 'Visitors',
  money: [
    ['Item', '2026', 'Change'],
    ['Books', '1,234.50', '12.5%'],
    ['Rooms', '980.00', '-3.0%'],
    ['Lamps', '45.75', '0.4%'],
  ],
  parts: [
    ['Code', 'Name', 'Bought', 'Phone'],
    ['0071', '=SUM(A1)', '2026-12-30', '5550101'],
    ['0072', '+plus', '2026-01-05', '5550102'],
    ['0113', '@home', '2025-11-28', '5550199'],
  ],
};
const arabic: Words = {
  text: 'ما أنفقته المكتبة على كتبها وقاعاتها.',
  open: 'الزوار',
  money: [
    ['البند', '٢٠٢٦', 'التغير'],
    ['الكتب', '١٬٢٣٤٫٥٠', '12.5%'],
    ['القاعات', '٩٨٠٫٠٠', '-3.0%'],
    ['المصابيح', '٤٥٫٧٥', '0.4%'],
  ],
  parts: [
    ['الرمز', 'الاسم', 'التاريخ', 'الهاتف'],
    ['0071', '=SUM(A1)', '2026-12-30', '5550101'],
    ['0072', '+plus', '2026-01-05', '5550102'],
    ['0113', '@home', '2025-11-28', '5550199'],
  ],
};

const [LEFT, RIGHT, HEIGHT, SIZE, ROW] = [60, 535, 842, 11, 24];

/** A figure or a Latin word with its signs runs from the left, also in Arabic. */
const runOf = (text: string): Run => ({ text, dir: /\p{Lo}/u.test(text) ? 'rtl' : 'ltr' });

function numbersPdf(isArabic: boolean, isOpen: boolean): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const words = isArabic ? arabic : english;
  const glyphs: string[] = [];
  const codeOf = (glyph: string) => {
    if (!glyphs.includes(glyph)) glyphs.push(glyph);
    return hex4(glyphs.indexOf(glyph) + 1);
  };
  const content: string[] = [];
  /** "from" is the distance from the edge at which lines begin. */
  const say = (text: string, y: number, from: number, font = 'F') => {
    const line = visualGlyphs({ base: isArabic ? 'rtl' : 'ltr', runs: [runOf(text)] });
    const x = isArabic ? RIGHT - from - (line.length * SIZE) / 2 : LEFT + from;
    content.push(
      `BT /${font} ${String(SIZE)} Tf 1 0 0 1 ${String(x)} ${String(HEIGHT - y)} Tm <${line.map(codeOf).join('')}> Tj ET`,
    );
  };
  const draw = (rows: Words['money'], top: number) => {
    const wide = (RIGHT - LEFT) / (rows[0]?.length ?? 1);
    for (const [row, cells] of rows.entries())
      for (const [column, cell] of cells.entries())
        say(cell, top + row * ROW + 16, column * wide + 6, row === 0 ? 'B' : 'F');
    const bottom = top + rows.length * ROW;
    const line = (x: number, y: number, toX: number, toY: number) =>
      content.push(
        `${String(x)} ${String(HEIGHT - y)} m ${String(toX)} ${String(HEIGHT - toY)} l S`,
      );
    for (let row = 0; row <= rows.length; row++)
      line(LEFT, top + row * ROW, RIGHT, top + row * ROW);
    for (let x = LEFT; x <= RIGHT + 1; x += wide) line(x, top, x, bottom);
  };
  say(words.text, 100, 0);
  draw(words.money, 130);
  draw(
    isOpen ? words.parts.map((row, at) => row.with(3, OPEN[at - 1] ?? words.open)) : words.parts,
    300,
  );
  const fonts = `/F ${fontObject(pdf, glyphs, 'Synthetic')} /B ${fontObject(pdf, glyphs, 'Synthetic-Bold')}`;
  const stream = pdf.add('', Buffer.from(content.join('\n'), 'latin1'));
  pdf.setPages([
    pdf.add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 ${String(HEIGHT)}] /Contents ${stream} ` +
        `/Resources << /Font << ${fonts} >> >> >>`,
    ),
  ]);
  return pdf.build();
}
