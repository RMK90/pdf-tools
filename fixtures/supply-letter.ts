import { readFileSync } from 'node:fs';
import { fontFiles } from '@pdf-tools/pdf-core/node';
import * as mupdf from 'mupdf';
import { officeFonts } from './office.ts';

/**
 * The letter of the design pictures, made up: a head, two paragraphs, a table and a line to sign on, then pages of
 * terms. Its measures are those of the pictures, where a page is 640 wide, so that both can be laid over one another.
 */
export const supplyLetter = {
  company: 'Northfield Supplies Ltd',
  address: '12 Harbour Road, Portview · +44 20 5550 0100',
  facts: ['Ref: NS/2026/0417', '14 December 2026'],
  subject: 'Subject: Annual supply agreement and price schedule',
  body: [
    [
      'We write to confirm the terms agreed at our meeting. The schedule below sets out the unit prices',
      'that apply from the first day of January, together with the delivery periods for each category.',
    ],
    [
      'Orders placed before that date keep their present prices. Please sign below and return one copy to',
      'confirm that you accept these terms.',
    ],
  ],
  heads: ['Item', 'Description', 'Unit price'],
  rows: [1, 2, 3, 4].map((nth) => [
    `A-10${String(nth)}`,
    `Steel bracket, type ${String(nth)}`,
    `${String(12 + nth)}.50`,
  ]),
  end: 'Yours faithfully,',
  lines: ['Signature', 'Date'],
  note: { author: 'J. Carter', says: 'Check the delivery periods with Sam before signing.' },
  stamp: 'Approved',
} as const;

const TERMS = [
  ['Delivery', 'Goods leave our store within five working days of an order.'],
  ['Payment', 'Invoices are due thirty days after the goods have arrived.'],
  ['Returns', 'Unused parts can come back within sixty days, in their box.'],
  ['Changes', 'We write to you two months before a price changes.'],
  ['Contact', 'Our office answers from Monday to Friday, nine to five.'],
] as const;

const PAPER = [595.28, 841.89] as const;
const WIDTH = 640;
const PX = PAPER[0] / WIDTH;
const [BLUE, INK, GREY, PALE] = [
  '0.118 0.286 0.463',
  '0.067 0.094 0.153',
  '0.294 0.333 0.388',
  '0.953 0.957 0.965',
];

export function supplyLetterPdf({
  pages = 2,
  hasMarks = false,
}: {
  readonly pages?: number;
  /** A note by somebody on the first page, and a stamp on the second. */
  readonly hasMarks?: boolean;
} = {}): Uint8Array<ArrayBuffer> {
  const document = new mupdf.PDFDocument();
  const fonts = document.newDictionary();
  const files = { R: fontFiles.latin, B: fontFiles.latinBold, S: officeFonts.gelasio[0] };
  const drawn = Object.fromEntries(
    Object.entries(files).map(([name, file]) => {
      const font = new mupdf.Font(`Letter${name}`, readFileSync(file));
      fonts.put(name, document.addSimpleFont(font, 'Latin'));
      return [name, font];
    }),
  );
  const resources = document.newDictionary();
  resources.put('Font', fonts);

  const content: string[] = [];
  const box = (x: number, y: number, width: number, height: number, colour: string) =>
    content.push(
      `${colour} rg ${[x * PX, PAPER[1] - (y + height) * PX, width * PX, height * PX].map((one) => one.toFixed(2)).join(' ')} re f`,
    );
  /** At the line that the letters stand on. With "wide", the spaces take what is left of that width. */
  const say = (
    words: string,
    x: number,
    y: number,
    {
      font = 'R',
      size = 12,
      colour = INK,
      isEnd = false,
    }: { font?: 'R' | 'B' | 'S'; size?: number; colour?: string; isEnd?: boolean } = {},
  ) => {
    const face = drawn[font];
    const width = Array.from(words).reduce(
      (sum, one) => sum + (face?.advanceGlyph(face.encodeCharacter(one)) ?? 0) * size,
      0,
    );
    const at = [(isEnd ? x - width : x) * PX, PAPER[1] - y * PX].map((one) => one.toFixed(2));
    const text = Buffer.from(words, 'latin1').toString('hex');
    content.push(
      `BT ${colour} rg /${font} ${(size * PX).toFixed(2)} Tf ${at.join(' ')} Td <${text}> Tj ET`,
    );
  };
  const finish = () => {
    const page = document.addPage([0, 0, ...PAPER], 0, resources, content.join('\n'));
    document.insertPage(-1, page);
    content.length = 0;
  };

  box(60, 56, 42, 42, BLUE);
  say(supplyLetter.company, 116, 76, { font: 'B', size: 18, colour: BLUE });
  say(supplyLetter.address, 116, 93, { size: 10.5, colour: GREY });
  box(60, 110, 520, 2, BLUE);
  for (const [nth, fact] of supplyLetter.facts.entries()) say(fact, 60, 152 + nth * 20);
  say(supplyLetter.subject, 60, 206, { font: 'B', size: 12.5 });
  for (const [at, paragraph] of supplyLetter.body.entries())
    for (const [nth, line] of paragraph.entries())
      say(line, 60, 237 + at * 52 + nth * 20, { font: 'S', size: 12 });
  box(60, 328, 520, 27, BLUE);
  for (const [at, row] of [supplyLetter.heads, ...supplyLetter.rows].entries()) {
    const style = at === 0 ? { font: 'B' as const, colour: '1 1 1', size: 11.5 } : { size: 11.5 };
    if (at > 0 && at % 2 === 0) box(60, 328 + at * 27, 520, 27, PALE);
    const y = 346 + at * 27;
    say(row[0] ?? '', 68, y, style);
    say(row[1] ?? '', 169, y, style);
    say(row[2] ?? '', 572, y, { ...style, isEnd: true });
  }
  say(supplyLetter.end, 60, 495, { font: 'S', size: 12 });
  for (const [nth, label] of supplyLetter.lines.entries()) {
    box(60 + nth * 280, 565, 240, 1, GREY);
    say(label, 60 + nth * 280, 584, { size: 11.5, colour: GREY });
  }
  finish();
  for (let page = 2; page <= pages; page++) {
    say(`Terms of supply, part ${String(page - 1)}`, 60, 76, { font: 'B', size: 18, colour: BLUE });
    box(60, 92, 520, 2, BLUE);
    for (const [nth, [head, words]] of TERMS.entries()) {
      say(`${String(page - 1)}.${String(nth + 1)} ${head}`, 60, 130 + nth * 56, {
        font: 'B',
        size: 12.5,
      });
      say(words, 60, 150 + nth * 56, { font: 'S', size: 12 });
    }
    say(String(page), 580, 870, { size: 10.5, colour: GREY, isEnd: true });
    finish();
  }

  if (hasMarks) {
    const mark = (
      page: number,
      kind: mupdf.PDFAnnotationType,
      [x, y, right, bottom]: mupdf.Rect,
    ) => {
      const one = (document.loadPage(page) as mupdf.PDFPage).createAnnotation(kind);
      one.setRect([x * PX, y * PX, right * PX, bottom * PX]);
      return one;
    };
    const note = mark(0, 'Text', [592, 222, 614, 244]);
    note.setAuthor(supplyLetter.note.author);
    note.setContents(supplyLetter.note.says);
    note.setColor([1, 0.82, 0.2]);
    note.update();
    const stamp = mark(1, 'Stamp', [380, 480, 560, 530]);
    stamp.setIcon(supplyLetter.stamp);
    stamp.setContents(supplyLetter.stamp);
    stamp.setColor([0.02, 0.47, 0.34]);
    stamp.update();
  }
  document.subsetFonts();
  const bytes = document.saveToBuffer('garbage=compact,compress').asUint8Array().slice();
  document.destroy();
  return new Uint8Array(bytes);
}
