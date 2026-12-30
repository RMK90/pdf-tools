import { deflateSync } from 'node:zlib';
import * as mupdf from 'mupdf';
import type {
  Box,
  RecognisedLine,
  RecognisedPage,
  RecognisedText,
} from '../packages/reading/src/index.ts';
import { PdfBuilder, text, type PageOptions } from './builder.ts';

/**
 * Scans, and what text recognition could have given for them (docs/tools/text-layer.md). The pictures are
 * stripes and show no letters: nothing here reads them. Words and places are made from a text, so that what
 * has to come out again is known letter by letter.
 */
export interface LayerCase {
  readonly name: string;
  readonly make: () => Uint8Array<ArrayBuffer>;
  readonly recognised: RecognisedText;
  readonly password?: string;
}

/** The line of the study docs/studies/ocr.md: a date, two numbers and a Latin word. */
export const STUDY_LINE = 'افتتحت مكتبة Koha يوم 15/01/2014 وزارها 3,482 شخصا في عام 2014 وحده';
const ARABIC = ['تقرير عن أعمال المكتبة', STUDY_LINE, 'فتحت المكتبة أبوابها للزوار.'];
const ENGLISH = ['Report on the library', 'It holds 48,000 books, for $12.50 a year.'];
const HARD = [
  'المادة ١٢ من القانون رقم ٦٩ لسنة ١٩٥٨',
  'بلغت النسبة 12.5% (أي أقل من الربع) في عام 2019، ثم 7%.',
  'أيضًا مُقدِّمة «الخط العربي» على Open Library [2]',
  'Written as مكتبة (library), 2014.',
];
/** A percent sign after its number: inside, at the end and at the start of a line, and beside others. */
const PERCENT = [
  'بلغت النسبة 12.5% في العام',
  'زادت النسبة في العام إلى 7%',
  '100% من الكتب للأطفال',
  'بلغت النسبة ١٢٫٥٪ في العام',
  'زادت على Koha 3% (أي أقل من 48.2%).',
];

const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const directionOf = (letters: string) => (RTL.test(letters) ? 'rtl' : 'ltr');

export interface Layout {
  readonly page?: number;
  readonly width?: number;
  readonly height?: number;
  readonly slant?: number;
  /** Where the first line begins, from the top. */
  readonly top?: number;
}

/** Text as it could stand on a page: letters of one width, lines 30 points apart. */
export function laidOut(lines: readonly string[], layout: Layout = {}): RecognisedPage {
  const { page = 0, width = 595, height = 842, slant = 0, top = 100 } = layout;
  const [LETTER, SPACE, HIGH, EDGE] = [6, 5, 14, 40];
  const made = lines.map((line, index): RecognisedLine => {
    const texts = line.split(' ');
    const first = Array.from(line).find((letter) => /\p{L}/u.test(letter)) ?? '';
    const isRtl = directionOf(first) === 'rtl';
    const y = top + index * 30;
    // As people see them from the side where the line begins: words of the other direction run back.
    const order = texts.map((_, at) => at);
    const isOther = (at: number) =>
      /\p{L}/u.test(texts[at] ?? '') && (directionOf(texts[at] ?? '') === 'rtl') !== isRtl;
    for (let at = 0; at < order.length; at++) {
      let to = at;
      while (to < order.length && isOther(to)) to++;
      if (to > at + 1) order.splice(at, to - at, ...order.slice(at, to).reverse());
      at = Math.max(at, to);
    }
    const places = new Map<number, readonly [number, number]>();
    let x = EDGE;
    for (const at of order) {
      const wide = LETTER * (texts[at] ?? '').replace(/\p{M}/gu, '').length;
      places.set(at, isRtl ? [width - x - wide, width - x] : [x, x + wide]);
      x += wide + SPACE;
    }
    const words = texts.map((own, at) => {
      const [left, right] = places.get(at) ?? [0, 0];
      const box = [left, y, right, y + HIGH] as const;
      return { text: own, box, direction: directionOf(own), confidence: 0.9 } as const;
    });
    const [left, right] = isRtl ? [width - x + SPACE, width - EDGE] : [EDGE, x - SPACE];
    return {
      direction: isRtl ? 'rtl' : 'ltr',
      box: [left, y, right, y + HIGH],
      baseline: y + 11,
      words,
    };
  });
  const isRtl = made.filter(({ direction }) => direction === 'rtl').length * 2 > made.length;
  const direction = isRtl ? 'rtl' : 'ltr';
  return { page, width, height, slant, direction, lines: made, unread: 0 };
}

/** Two lines that fit a page of any size, for files that we did not make. */
export function sampleFor(page: number, width: number, height: number): RecognisedPage {
  const scale = width / 595;
  const larger = ([left, top, right, bottom]: Box): Box =>
    [left * scale, top * scale, right * scale, bottom * scale] as const;
  const made = laidOut([STUDY_LINE, 'Report on the library, 2014'], { page, top: 20 });
  return {
    ...{ ...made, width, height },
    lines: made.lines.map((line) => ({
      ...{ ...line, box: larger(line.box), baseline: line.baseline * scale },
      words: line.words.map((word) => ({ ...word, box: larger(word.box) })),
    })),
  };
}

export const recognisedAs = (...pages: readonly RecognisedPage[]): RecognisedText => ({
  languages: ['ar', 'en'],
  pages,
});

const [WIDE, HIGH] = [120, 160];
/** Adds a page with one picture over all of it, which leaves the drawing state as no page should. */
export function addScan(pdf: PdfBuilder, options: PageOptions = {}): string {
  const rows = Array.from({ length: HIGH }, (_, y) =>
    Uint8Array.from({ length: WIDE }, (_, x) => ((x + 2 * y) % 16 < 5 ? 90 : 235)),
  );
  const picture = pdf.add(
    `/Type /XObject /Subtype /Image /Width ${String(WIDE)} /Height ${String(HIGH)} ` +
      '/ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode',
    deflateSync(Buffer.concat(rows)),
  );
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = options.mediaBox ?? [0, 0, 595, 842];
  const place = [x1 - x0, 0, 0, y1 - y0, x0, y0].join(' ');
  return pdf.addPage({
    ...options,
    images: `/Im ${picture}`,
    // Its own letters come after it, so they get a state of their own.
    content: `q ${place} cm /Im Do Q ${options.content ?? ''} q 0.5 0 0 0.5 9 9 cm`,
  });
}

const scan = (pages: readonly PageOptions[]) => () => {
  const pdf = new PdfBuilder();
  for (const page of pages) addScan(pdf, page);
  return pdf.build();
};

/** Two pages with everything that lives around the content of a page. */
function aroundPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const notes = pdf.add('');
  addScan(pdf, { entries: `/Annots ${notes}` });
  const second = addScan(pdf);
  const field = pdf.add(
    `<< /Type /Annot /Subtype /Widget /F 4 /Rect [100 300 300 324] /FT /Tx /T ${text('name')} ` +
      `/V ${text('Sample value')} /DA (/Helv 12 Tf 0 g) >>`,
  );
  const link = `<< /Type /Annot /Subtype /Link /Rect [50 700 200 720] /Border [0 0 0] /Dest [${second} /Fit] >>`;
  const note = `<< /Type /Annot /Subtype /Text /F 4 /Rect [400 700 420 720] /Contents ${text('A note')} >>`;
  pdf.set(notes, `[${link} ${note} ${field}]`);
  const outlines = pdf.add('');
  const bookmark = pdf.add(
    `<< /Title ${text('الفصل الأول')} /Dest [${second} /Fit] /Parent ${outlines} >>`,
  );
  pdf.set(outlines, `<< /Type /Outlines /First ${bookmark} /Last ${bookmark} /Count 1 >>`);
  pdf.catalogue.push(
    `/Outlines ${outlines}`,
    `/AcroForm << /Fields [${field}] /DR << /Font << /Helv ${pdf.font} >> >> >>`,
  );
  pdf.setInfo({ Title: 'مسح ضوئي', Author: 'Fixture generator' });
  return pdf.build();
}

/** A scan with a page number, one with a layer already, a page of text, and one that says nothing new. */
function mixedPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  addScan(pdf, { content: `BT /F 11 Tf 1 0 0 1 285 30 Tm (Page 7) Tj ET` });
  addScan(pdf, { content: 'BT 3 Tr /F 11 Tf 1 0 0 1 50 700 Tm (An earlier layer) Tj ET' });
  pdf.addPage({ text: ['A page of text'] });
  addScan(pdf);
  addScan(pdf, { content: `BT /F 11 Tf 1 0 0 1 285 30 Tm (Page 8) Tj ET` });
  return pdf.build();
}
/** The number of the page as it was recognised, where the page has it as text. */
const numbered = (page: number, number: string, lines: readonly string[]): RecognisedPage => {
  const made = laidOut(lines, { page });
  const word = (own: string, left: number, right: number) =>
    ({ text: own, box: [left, 802, right, 814], direction: 'ltr', confidence: 0.9 }) as const;
  const line = {
    direction: 'ltr',
    box: [284, 802, 320, 814],
    baseline: 812,
    words: [word('Page', 284, 309), word(number, 312, 320)],
  } as const;
  return { ...made, lines: [...made.lines, line] };
};

function locked(bytes: Uint8Array, password: string): Uint8Array<ArrayBuffer> {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  const options = `encrypt=aes-256,user-password=${password},owner-password=${password}`;
  const buffer = document?.saveToBuffer(options);
  if (buffer === undefined) throw new Error('Not a PDF');
  return buffer.asUint8Array().slice();
}

const A4 = [0, 0, 595, 842];

export const layerCases: readonly LayerCase[] = [
  { name: 'arabic', make: scan([{}]), recognised: recognisedAs(laidOut(ARABIC)) },
  { name: 'english', make: scan([{}]), recognised: recognisedAs(laidOut(ENGLISH)) },
  { name: 'hard', make: scan([{}]), recognised: recognisedAs(laidOut(HARD)) },
  { name: 'percent', make: scan([{}]), recognised: recognisedAs(laidOut(PERCENT)) },
  {
    name: 'turned',
    make: scan([0, 90, 180, 270].map((turn) => ({ entries: `/Rotate ${String(turn)}` }))),
    recognised: recognisedAs(
      ...[0, 1, 2, 3].map((page) =>
        laidOut(ARABIC, page % 2 === 0 ? { page } : { page, width: 842, height: 595 }),
      ),
    ),
  },
  {
    name: 'boxes',
    make: scan([
      { mediaBox: A4, entries: '/CropBox [40 240 540 840]' },
      { mediaBox: [-100, -200, 400, 400] },
      { mediaBox: A4, entries: '/CropBox [40 240 540 840] /Rotate 90' },
      // Twice as large as its numbers say.
      { mediaBox: [0, 0, 250, 300], entries: '/UserUnit 2' },
    ]),
    recognised: recognisedAs(
      laidOut(ARABIC, { page: 0, width: 500, height: 600 }),
      laidOut(ARABIC, { page: 1, width: 500, height: 600 }),
      laidOut(ARABIC, { page: 2, width: 600, height: 500 }),
      laidOut(ARABIC, { page: 3, width: 500, height: 600 }),
    ),
  },
  {
    name: 'slanted',
    make: scan([{}, {}, { entries: '/Rotate 270' }]),
    recognised: recognisedAs(
      laidOut(ARABIC, { page: 0, slant: 1.5, top: 300 }),
      laidOut(ARABIC, { page: 1, slant: -6, top: 300 }),
      laidOut(ENGLISH, { page: 2, slant: 4, top: 300, width: 842, height: 595 }),
    ),
  },
  {
    name: 'mixed-pages',
    make: mixedPdf,
    recognised: recognisedAs(
      numbered(0, '7', ENGLISH),
      laidOut(ENGLISH, { page: 1 }),
      laidOut(ENGLISH, { page: 2 }),
      laidOut([], { page: 3 }),
      numbered(4, '8', []),
    ),
  },
  { name: 'around', make: aroundPdf, recognised: recognisedAs(laidOut(ARABIC, { page: 1 })) },
  {
    name: 'locked',
    make: () => locked(scan([{}, {}])(), 'secret'),
    recognised: recognisedAs(laidOut(ARABIC, { page: 1 })),
    password: 'secret',
  },
];

export function layerCase(name: string): LayerCase {
  const found = layerCases.find((one) => one.name === name);
  if (found === undefined) throw new Error(`There is no case "${name}"`);
  return found;
}
