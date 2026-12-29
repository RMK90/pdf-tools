import * as mupdf from 'mupdf';
import { greyJpeg2000 } from '../../../../fixtures/jpeg2000.ts';
import { hasLetterIn, isClean } from './check.ts';
import { comparedPdf } from '../../../../fixtures/compare.ts';
import { documents } from '../../../../scripts/competitor/documents.ts';
import { drawDocument } from '../../../../scripts/competitor/draw.ts';
import { beforeAll, expect, test } from 'vitest';
import { PdfBuilder } from '../../../../fixtures/builder.ts';
import {
  drawnPdf,
  faxStripes,
  jbig2Stripes,
  SECRET,
  SECRET_AREA,
  SECRET_BOX,
  SECRET_GREY,
  secretPdf,
  STRIPES,
} from '../../../../fixtures/redact.ts';
import { photoJpeg } from '../../../../fixtures/pictures.ts';
import { fixture } from '../../../../fixtures/index.ts';
import { readObjects, whereIs, whereIsGrey } from '../../test/second-reader.ts';
import { bytesSource, type Engine, type Mark, type Redacted } from '../engine.ts';
import { createMupdfEngine, fontFiles, openFile } from '../node.ts';
import { jpegWritten, stepsFor } from '../pictures/jpeg-steps.ts';

let engine: Engine;
beforeAll(() => {
  engine = createMupdfEngine();
});

type Rect = readonly [number, number, number, number];
const A4 = [595, 842] as const;
/** From points, counted from the top left corner of the page as it is seen. */
const mark = ([x0, y0, x1, y1]: Rect, page = 0, [w, h]: readonly [number, number] = A4): Mark => ({
  page,
  box: { x: x0 / w, y: y0 / h, width: (x1 - x0) / w, height: (y1 - y0) / h },
});

interface Done {
  readonly bytes: Uint8Array;
  readonly id: number;
  readonly report: Extract<Redacted, { outcome: 'done' }>;
}

async function redacted(
  file: Uint8Array,
  marks: readonly Mark[],
  { colour = 'black' as const, password }: { colour?: 'black' | 'white'; password?: string } = {},
): Promise<Done> {
  const report = engine.redact(engine.open(bytesSource(file), password), marks, { colour });
  if (report.outcome !== 'done') throw new Error(`Refused: ${report.reason}`);
  const bytes = new Uint8Array(await report.file.arrayBuffer());
  return { bytes, id: engine.open(bytesSource(bytes), password), report };
}

const refused = (file: Uint8Array, marks: readonly Mark[]) => {
  const report = engine.redact(engine.open(bytesSource(file)), marks, { colour: 'black' });
  return report.outcome === 'refused' ? report.reason : 'done';
};

const seen = new Map<number, ReturnType<Engine['renderPage']>>();
/** Red, green and blue at a place of the first page, in points from the top left corner. */
function pixel(id: number, [x, y]: readonly [number, number]): number[] {
  const drawn = seen.get(id) ?? engine.renderPage(id, 0, 1);
  seen.set(id, drawn);
  const { width, pixels } = drawn;
  return [...pixels.slice((y * width + x) * 4, (y * width + x) * 4 + 3)];
}
const bilevel = `/Width ${String(STRIPES.width)} /Height ${String(STRIPES.height)} /BitsPerComponent 1`;
const lineAt = (fromTop: number, words: string) =>
  `BT /F 11 Tf 60 ${String(842 - fromTop)} Td (${words}) Tj ET`;

test('nothing of the secret is left, anywhere in the file', async () => {
  const { bytes, id, report } = await redacted(secretPdf(), [{ page: 0, box: SECRET_BOX }]);
  expect(whereIs(bytes, SECRET)).toEqual([]);
  expect(whereIsGrey(bytes, SECRET_GREY)).toEqual([]);
  expect(report).toMatchObject({ pictures: [], pages: [0] });
  expect(report.elsewhere.filter(({ text }) => text.includes(SECRET))).toEqual([]);
  const text = engine.extractText(id, 0);
  for (const words of ['In a line:', 'In a', 'Invisible:', 'This line is not marked'])
    expect(text).toContain(words);
  expect(engine.extractText(id, 1)).toContain('Page two is not marked');
  expect(engine.extractText(id, 2)).toContain('Page three is not marked');
});

test('bookmarks, tags, attachments, scripts and properties go for the whole file', async () => {
  const { bytes } = await redacted(secretPdf(), [mark([300, 600, 320, 620])]);
  const all = readObjects(bytes)
    .map(({ body, data }) => `${body}\n${data?.toString('latin1') ?? ''}`)
    .join('\n');
  for (const name of [
    'Outlines|StructTreeRoot|MarkInfo|ActualText|EmbeddedFile|FileAttachment|JavaScript',
    'Metadata|PieceInfo|Thumb|XFA|PageLabels|SomethingNew|Names|Author|Alternates|OpenAction',
  ].flatMap((names) => names.split('|')))
    expect(all, name).not.toContain(`/${name}`);
});

test('a picture that another page shows is named, since nobody marked it there', async () => {
  const { bytes, report } = await redacted(secretPdf({ isPictureOnPageTwo: true }), [
    { page: 0, box: SECRET_BOX },
  ]);
  expect(report.pictures).toEqual([1]);
  expect(whereIsGrey(bytes, SECRET_GREY).length).toBeGreaterThan(0);
  expect(whereIs(bytes, SECRET)).toEqual([]);
});

test('a picture that the same page shows once more is named too', async () => {
  const pdf = new PdfBuilder();
  const image = pdf.add(
    `/Type /XObject /Subtype /Image ${bilevel} /ColorSpace /DeviceGray /Filter /JBIG2Decode`,
    jbig2Stripes(),
  );
  const twice = 'q 100 0 0 100 100 600 cm /Im Do Q q 100 0 0 100 100 300 cm /Im Do Q';
  pdf.addPage({ images: `/Im ${image}`, content: twice });
  const { report } = await redacted(pdf.build(), [mark([110, 150, 190, 230])]);
  expect(report.pictures).toEqual([0]);
});

test('marking the places that were found takes those words, and not the lines beside them', async () => {
  const lines = ['Rent of Miriam Haddad', 'is due to Miriam Haddad', 'on the first day'];
  const file = comparedPdf([{ lines, leading: 13 }, { lines: ['Signed: Miriam Haddad'] }]);
  const first = await redacted(file, [mark([108, 51, 186, 58])]);
  expect(first.report.elsewhere.map(({ page, text }) => [page, text])).toEqual([
    [0, 'Miriam Haddad'],
    [1, 'Miriam Haddad'],
  ]);
  const more = first.report.elsewhere.flatMap(({ page, boxes }) =>
    boxes.map((box) => ({ page, box })),
  );
  const { report, id } = await redacted(file, [mark([108, 51, 186, 58]), ...more]);
  expect(report.total).toBe(0);
  expect(
    engine
      .extractText(id, 0)
      .split(/\s*\n\s*/)
      .filter(Boolean),
  ).toEqual(['Rent of', 'is due to', 'on the first day']);
  expect(engine.extractText(id, 1).trim()).toBe('Signed:');
});

test.each([11, 12, 13, 14, 18])(
  'only the letters whose ink a box touches go, in lines %s points apart',
  async (leading) => {
    const lines = ['above high text', 'middle SECRET text', 'below hidden text'];
    const { id } = await redacted(comparedPdf([{ lines, leading }]), [
      // Through the capital letters of the middle line, not as high as they are.
      mark([102, 60 + leading - 6, 146, 60 + leading - 2]),
    ]);
    expect(
      engine
        .extractText(id, 0)
        .split(/\s*\n\s*/)
        .filter(Boolean)
        .join('|'),
    ).toMatch(/^above high text\|middle\|?\s*text\|below hidden text$/);
  },
);

test('a letter goes when a box only touches its tip or its tail', async () => {
  const file = comparedPdf([{ lines: ['one lamp', 'two gaps'] }]);
  const tip = await redacted(file, [mark([80, 51.5, 130, 52.5])]);
  expect(engine.extractText(tip.id, 0)).toMatch(/one\s+amp/);
  const tail = await redacted(file, [mark([80, 81.5, 130, 82.5])]);
  expect(engine.extractText(tail.id, 0)).toMatch(/two\s+a\s*s/);
});

test('vowel marks go with their letter, wherever the font puts them', async () => {
  const file = fixture('text-diacritics').make();
  const { id } = await redacted(file, [mark([50, 55, 300, 80])]);
  expect(engine.extractText(id, 0).split('\n')[0]?.trim()).toBe('');
  const [found] = documents.filter(({ id: name }) => name === 'ar-digital-04');
  if (found === undefined) throw new Error('No document');
  const drawn = drawDocument(found);
  const all = await redacted(drawn, [{ page: 0, box: { x: 0, y: 0, width: 1, height: 0.3 } }]);
  const inks = engine
    .letters(all.id, 0)
    .filter(({ text, baseline }) => text.trim() !== '' && baseline < 240);
  expect(inks).toEqual([]);
});

/** Boxes at places like chance would choose them, through words, letters, vowel marks and scans. */
test.each(['ar-digital-04', 'ar-digital-06', 'ar-scanned-01', 'mixed-01'])(
  'with the box taken away there is nothing below it: %s',
  async (name) => {
    const drawn = documents.find(({ id }) => id === name);
    if (drawn === undefined) throw new Error(`No document "${name}"`);
    const file = drawDocument(drawn);
    for (let run = 0; run < 6; run++) {
      const place = { x: 0.05 + run * 0.13, y: 0.08 + run * 0.031 };
      const box = { ...place, width: 0.12 + run * 0.02, height: 0.01 + run * 0.012 };
      const { bytes } = await redacted(file, [{ page: 0, box }]);
      const open = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
      if (open === null) throw new Error('Not a PDF');
      const contents = open.findPage(0).get('Contents');
      contents.get(contents.length - 1).writeStream('Q');
      const page = open.loadPage(0);
      const seen = page.toPixmap(mupdf.Matrix.scale(3, 3), mupdf.ColorSpace.DeviceGray, false);
      const [width, height] = [seen.getWidth(), seen.getHeight()];
      let darkest = 255;
      for (let y = Math.ceil(box.y * height) + 2; y < (box.y + box.height) * height - 2; y++)
        for (let x = Math.ceil(box.x * width) + 2; x < (box.x + box.width) * width - 2; x++)
          darkest = Math.min(darkest, seen.getPixels()[y * seen.getStride() + x] ?? 0);
      expect(darkest, `run ${String(run)}`).toBeGreaterThan(240);
    }
  },
  20_000,
);

test('text without ink, as in the text layer of a scan, goes by its place', async () => {
  const pdf = new PdfBuilder();
  const empty = pdf.add('', Buffer.from('500 0 d0'));
  const names = Array.from({ length: 26 }, (_, at) => `/g${String(at)}`);
  const font = pdf.add(
    `<< /Type /Font /Subtype /Type3 /FontBBox [0 0 500 700] /FontMatrix [0.001 0 0 0.001 0 0] /FirstChar 65 /LastChar 90 /Widths [${names.map(() => '500').join(' ')}] /Encoding << /Differences [65 ${names.join(' ')}] >> /CharProcs << ${names.map((name) => `${name} ${empty}`).join(' ')} >> >>`,
  );
  const contents = pdf.add('', Buffer.from('BT /E 12 Tf 3 Tr 100 700 Td (SECRET KEEP) Tj ET'));
  const page = pdf.add(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contents} /Resources << /Font << /E ${font} >> >> >>`,
  );
  pdf.setPages([page]);
  const { id } = await redacted(pdf.build(), [mark([99, 134, 136, 143])]);
  const text = engine.extractText(id, 0);
  expect(text).not.toMatch(/[SCRT]/);
});

test('a JPEG 2000 picture leaves nothing of itself under a box', async () => {
  const pdf = new PdfBuilder();
  const image = pdf.add(
    '/Type /XObject /Subtype /Image /Width 64 /Height 64 /Filter /JPXDecode',
    greyJpeg2000(64),
  );
  pdf.addPage({ images: `/Im ${image}`, content: 'q 320 0 0 320 100 400 cm /Im Do Q' });
  const file = pdf.build();
  expect(
    new Set([210, 250, 290].map((x) => pixel(engine.open(bytesSource(file)), [x, 240]).join())),
  ).not.toEqual(new Set(['255,255,255']));
  const { bytes } = await redacted(file, [mark([200, 180, 340, 300])]);
  expect(readObjects(bytes).filter(({ body }) => body.includes('JPXDecode'))).toEqual([]);
});

/** The engine alone leaves what is said besides the page. The check has to see each of these. */
test('the check fails for a file that the engine redacted alone', () => {
  const open = () => {
    const document = mupdf.Document.openDocument(secretPdf(), 'application/pdf').asPDF();
    if (document === null) throw new Error('Not a PDF');
    return document;
  };
  const cut = { page: 0, marks: [[...SECRET_AREA] as mupdf.Rect], isPainted: true, jpegs: 0 };
  const document = open();
  const page = document.loadPage(0);
  if (!(page instanceof mupdf.PDFPage)) throw new Error('Not a PDF');
  expect(hasLetterIn(mupdf, page, cut.marks)).toBe(true);
  page.createAnnotation('Redact').setRect([...SECRET_AREA]);
  page.applyRedactions(true, 2, 2, 0);
  const saved = mupdf.Document.openDocument(
    document.saveToBuffer('garbage').asUint8Array().slice(),
    'application/pdf',
  ).asPDF();
  if (saved === null) throw new Error('Not a PDF');
  expect(isClean(mupdf, saved, [cut], 'black')).toBe(false);
});

test('a letter that the edge cuts goes as a whole, and its neighbours stay', async () => {
  const file = drawnPdf(lineAt(100, 'Before MIDDLE after'));
  const { id } = await redacted(file, [mark([106, 94, 118, 97])]);
  const text = engine.extractText(id, 0).trim();
  expect(text).toMatch(/^Before +/);
  expect(text).toMatch(/E after$/);
  expect(text).not.toMatch(/ID|DD/);
});

test('the words that were taken out are looked for in the rest of the file', async () => {
  const pdf = new PdfBuilder();
  pdf.addPage({ content: lineAt(100, 'The tenant is Miriam Haddad from Beirut') });
  pdf.addPage({ content: lineAt(200, 'Signed by Miriam Haddad') });
  pdf.addPage({ content: lineAt(200, 'Nothing here') });
  const { report } = await redacted(pdf.build(), [mark([127, 90, 206, 102])]);
  expect(report.elsewhere.map(({ page, text }) => [page, text])).toEqual([[1, 'Miriam Haddad']]);
  expect(report.elsewhere[0]?.boxes[0]?.y).toBeCloseTo(190 / 842, 1);
  expect(report.total).toBe(1);
});

test.each([
  ['black', [0, 0, 0]],
  ['white', [255, 255, 255]],
] as const)('the box is %s, and nothing shows through', async (colour, wanted) => {
  const { id } = await redacted(secretPdf(), [{ page: 0, box: SECRET_BOX }], { colour });
  const [x0, y0, x1, y1] = SECRET_AREA;
  for (let x = x0 + 2; x < x1 - 2; x += 7)
    for (let y = y0 + 2; y < y1 - 2; y += 3) expect(pixel(id, [x, y])).toEqual(wanted);
});

test('a coloured bar, a frame and a table stay around the box', async () => {
  const file = drawnPdf(
    [
      '0 0 0.5 rg 50 700 400 40 re f',
      '1 0 0 RG 2 w 20 20 555 802 re S',
      '0 G 1 w 50 650 m 450 650 l S 100 600 m 100 760 l S',
      `1 g ${lineAt(130, 'White words on a bar')}`,
    ].join('\n'),
  );
  const { id } = await redacted(file, [mark([90, 110, 130, 220])]);
  expect(engine.extractText(id, 0)).toContain('a bar');
  expect(pixel(id, [70, 120])).toEqual([0, 0, 127]);
  expect(pixel(id, [440, 120])).toEqual([0, 0, 127]);
  expect(pixel(id, [110, 120])).toEqual([0, 0, 0]);
  expect(pixel(id, [20, 400])[0]).toBeGreaterThan(200);
  expect(pixel(id, [20, 400])[1]).toBeLessThan(60);
  expect(pixel(id, [70, 192])[0]).toBeLessThan(200);
  expect(pixel(id, [100, 235])[0]).toBeLessThan(200);
});

test('words drawn as curves are gone, although only a part of them was marked', async () => {
  const curves = '100 700 m 110 720 130 680 140 700 c 150 720 l 160 700 l f';
  const { bytes } = await redacted(drawnPdf(`q ${curves} Q`), [mark([120, 130, 200, 150])]);
  expect(
    readObjects(bytes).some(({ data }) => /130 680/.test(data?.toString('latin1') ?? '')),
  ).toBe(false);
});

test('turned and cropped pages are cut where the box is seen', async () => {
  const words = lineAt(100, 'Keep SECRETWORD here');
  for (const rotate of [0, 90, 180, 270]) {
    const entries = `/Rotate ${String(rotate)} /CropBox [40 500 340 800]`;
    const file = drawnPdf(words, { entries });
    const id = engine.open(bytesSource(file));
    const [found] = engine.letters(id, 0).filter(({ text }) => text === 'S');
    if (found === undefined) throw new Error('No letter');
    // Where the page shows the word, found by its look: the only ink of the page.
    const { width, height, pixels } = engine.renderPage(id, 0, 1);
    const [xs, ys]: [number[], number[]] = [[], []];
    for (let at = 0; at < pixels.length; at += 4)
      if ((pixels[at] ?? 255) < 128) {
        xs.push((at / 4) % width);
        ys.push(Math.floor(at / 4 / width));
      }
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const isUpright = rotate % 180 === 0;
    // The middle third of the line.
    const third = (from: number, to: number, part: number) => from + ((to - from) * part) / 3;
    const rect: Rect = isUpright
      ? [third(x0, x1, 1), y0 - 2, third(x0, x1, 2), y1 + 2]
      : [x0 - 2, third(y0, y1, 1), x1 + 2, third(y0, y1, 2)];
    const done = await redacted(file, [mark(rect, 0, [width, height])]);
    const text = engine.extractText(done.id, 0);
    expect(text, String(rotate)).toContain('Keep');
    expect(text, String(rotate)).toContain('here');
    expect(text, String(rotate)).not.toContain('RETW');
  }
});

test('a photograph is cut and stays a JPEG', async () => {
  const pdf = new PdfBuilder();
  const jpeg = photoJpeg({ size: [800, 600], noise: 40 });
  const image = pdf.add(
    '/Type /XObject /Subtype /Image /Width 800 /Height 600 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',
    jpeg,
  );
  pdf.addPage({ images: `/Im ${image}`, content: 'q 400 0 0 300 50 400 cm /Im Do Q' });
  const { bytes, id } = await redacted(pdf.build(), [mark([100, 200, 200, 300])]);
  const pictures = readObjects(bytes).filter(({ body }) => body.includes('/Image'));
  expect(pictures).toHaveLength(1);
  expect(pictures[0]?.body).toContain('DCTDecode');
  expect(bytes.length).toBeLessThan(jpeg.length * 1.3);
  expect(pixel(id, [150, 250])).toEqual([0, 0, 0]);
  expect(pixel(id, [400, 400])).not.toEqual([255, 255, 255]);
});

test.each([
  ['a fine one', 97],
  ['a coarse one', 60],
])('a photograph is written as finely as it came, and never under 92: %s', async (_, quality) => {
  const [width, height] = [320, 240];
  const colours = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, width, height], false);
  const pixels = colours.getPixels();
  for (let at = 0; at < pixels.length; at++) pixels[at] = 60 + ((at * 7) % 130);
  const jpeg = colours.asJPEG(quality).slice();
  const pdf = new PdfBuilder();
  const image = pdf.add(
    '/Type /XObject /Subtype /Image /Width 320 /Height 240 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',
    jpeg,
  );
  pdf.addPage({ images: `/Im ${image}`, content: 'q 400 0 0 300 50 400 cm /Im Do Q' });
  const { bytes } = await redacted(pdf.build(), [mark([100, 200, 200, 300])]);
  const start = Buffer.from(bytes).indexOf(Buffer.from([0xff, 0xd8, 0xff]));
  const written = jpegWritten(bytes.subarray(start));
  const allowed = stepsFor(jpegWritten(jpeg)?.steps);
  expect(written?.sampling).toEqual([1, 1]);
  for (const table of [0, 1] as const)
    for (const [at, step] of (written?.steps?.[table] ?? [99]).entries())
      expect(step).toBeLessThanOrEqual(allowed[table][at] ?? 0);
});

test('a grey scan stays grey, and looks the same beside the box', async () => {
  const [width, height] = [400, 560];
  const grey = new mupdf.Pixmap(mupdf.ColorSpace.DeviceGray, [0, 0, width, height], false);
  const pixels = grey.getPixels();
  for (let at = 0; at < pixels.length; at++) pixels[at] = 120 + ((at * 7) % 90);
  const pdf = new PdfBuilder();
  const image = pdf.add(
    `/Type /XObject /Subtype /Image /Width ${String(width)} /Height ${String(height)} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /DCTDecode`,
    grey.asJPEG(90).slice(),
  );
  pdf.addPage({ images: `/Im ${image}`, content: 'q 400 0 0 560 50 200 cm /Im Do Q' });
  const file = pdf.build();
  const { id } = await redacted(file, [mark([100, 200, 200, 300])]);
  const before = engine.open(bytesSource(file));
  for (const place of [
    [70, 150],
    [300, 250],
    [420, 600],
  ] as const) {
    const [was = 0, is = 0] = [pixel(before, place)[0], pixel(id, place)[0]];
    expect(Math.abs(was - is)).toBeLessThan(12);
  }
});

const upright = 'q 320 0 0 320 100 400 cm /Im Do Q';
test.each<readonly [string, string, Uint8Array, string]>([
  [
    'a fax',
    `${bilevel} /ColorSpace /DeviceGray /Filter /CCITTFaxDecode /DecodeParms << /K -1 /Columns 64 /Rows 64 >>`,
    faxStripes(),
    upright,
  ],
  ['JBIG2', `${bilevel} /ColorSpace /DeviceGray /Filter /JBIG2Decode`, jbig2Stripes(), upright],
  ['a stencil', `${bilevel} /ImageMask true /Filter /JBIG2Decode`, jbig2Stripes(), upright],
  [
    'a turned picture',
    `${bilevel} /ColorSpace /DeviceGray /Filter /JBIG2Decode`,
    jbig2Stripes(),
    'q 200 200 -200 200 300 300 cm /Im Do Q',
  ],
  [
    'a table of colours',
    '/Width 64 /Height 64 /BitsPerComponent 8 /ColorSpace [/Indexed /DeviceRGB 1 <FF000000FF00>]',
    Uint8Array.from({ length: 64 * 64 }, (_, at) => (at >> 3) & 1),
    upright,
  ],
  [
    'inks',
    '/Width 64 /Height 64 /BitsPerComponent 8 /ColorSpace /DeviceCMYK',
    Uint8Array.from({ length: 64 * 64 * 4 }, (_, at) => ((at >> 5) % 2 === 0 ? 200 : 20)),
    upright,
  ],
])('%s is cut, and stays as it was around the box', async (_, entries, data, content) => {
  const pdf = new PdfBuilder();
  const image = pdf.add(`/Type /XObject /Subtype /Image ${entries}`, data);
  pdf.addPage({ images: `/Im ${image}`, content });
  const file = pdf.build();
  const place = mark([200, 180, 340, 300]);
  const { bytes, id } = await redacted(file, [place]);
  const before = engine.open(bytesSource(file));
  // Was drawn at all.
  const row = Array.from({ length: 60 }, (_x, at) => pixel(before, [201 + at * 2, 240]).join());
  expect(new Set(row).size).toBeGreaterThan(1);
  for (let x = 110; x < 420; x += 9)
    for (const y of [160, 330, 420]) {
      // Of a turned picture the engine takes the upright rectangle in the picture itself.
      if (content.includes('-200') && Math.abs(x - 270) + Math.abs(y - 240) < 140) continue;
      const [was, is] = [pixel(before, [x, y]), pixel(id, [x, y])];
      for (const part of [0, 1, 2])
        expect(
          Math.abs((was[part] ?? 0) - (is[part] ?? 0)),
          `${String(x)} ${String(y)}`,
        ).toBeLessThan(6);
    }
  // Under the box, in the picture itself.
  const open = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  const drawings = open?.findPage(0).get('Contents');
  if (open === null || drawings === undefined) throw new Error('No page');
  const boxes = drawings.get(drawings.length - 1);
  boxes.writeStream('Q');
  const page = open.loadPage(0).toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false);
  const seenBelow = new Set<number>();
  for (let y = 186; y < 294; y++)
    for (let x = 206; x < 334; x++) seenBelow.add(page.getPixels()[y * page.getStride() + x] ?? -1);
  expect(seenBelow.size).toBe(1);
});

test('the fonts name no letter that was only under the box', async () => {
  const font = (path: string) => openFile(path).source;
  engine.useFonts({ arabic: font(fontFiles.arabic), latin: font(fontFiles.latin) });
  const blank = engine.open(bytesSource(drawnPdf('')));
  const style = { type: 'text', size: 14, color: [0, 0, 0], align: 'start', bold: false } as const;
  const stamped = engine.stamp(
    blank,
    [
      { ...style, text: 'قضية', direction: 'rtl' },
      { ...style, text: 'محمد', direction: 'rtl' },
    ],
    [
      { content: 0, page: 0, at: [100, 100] },
      { content: 1, page: 0, at: [100, 300] },
    ],
  );
  const file = new Uint8Array(await engine.save(stamped).arrayBuffer());
  const named = (bytes: Uint8Array) =>
    readObjects(bytes)
      .flatMap(({ data }) => {
        const map = data?.toString('latin1') ?? '';
        if (!map.includes('beginbfchar')) return [];
        return [...map.matchAll(/^<[0-9a-f]+>\s*<([0-9a-f]{4})>/gim)].map(([, code = '']) =>
          String.fromCharCode(Number.parseInt(code, 16)),
        );
      })
      .sort()
      .join('');
  expect(named(file)).toContain('ق');
  const { bytes, id } = await redacted(file, [mark([50, 80, 250, 140])]);
  expect([...new Set(named(bytes))]).toEqual(['ح', 'د', 'م']);
  expect(engine.extractText(id, 0)).toContain('محمد');
});

test('a password stays, and so does what the file allows', async () => {
  const { make, password } = fixture('encrypted-aes-256');
  if (password === undefined) throw new Error('No password');
  const { bytes } = await redacted(make(), [mark([50, 50, 200, 80])], { password });
  expect(() => engine.open(bytesSource(bytes))).toThrow();
});

test('a signature is taken out and that is said', async () => {
  const pdf = new PdfBuilder();
  const value = pdf.add(
    `<< /Type /Sig /Filter /X /Name (${SECRET}) /Contents <${'00'.repeat(20)}> /ByteRange [0 1 2 3] >>`,
  );
  const field = pdf.add(
    `<< /Type /Annot /Subtype /Widget /FT /Sig /T (s) /V ${value} /F 4 /Rect [0 0 0 0] >>`,
  );
  pdf.catalogue.push(
    `/AcroForm << /Fields [${field}] /SigFlags 3 >>`,
    `/Perms << /DocMDP ${value} >>`,
  );
  pdf.addPage({ content: lineAt(100, 'Signed'), entries: `/Annots [${field}]` });
  const { bytes, report } = await redacted(pdf.build(), [mark([50, 90, 100, 102])]);
  expect(report.wasSigned).toBe(true);
  expect(whereIs(bytes, SECRET)).toEqual([]);
  const plain = await redacted(secretPdf(), [mark([50, 90, 100, 102])]);
  expect(plain.report.wasSigned).toBe(false);
});

test('a signature on a page without a box goes, and that is no change of the page', async () => {
  const pdf = new PdfBuilder();
  const value = pdf.add(`<< /Type /Sig /Filter /X /Contents <${'00'.repeat(20)}> >>`);
  const look = pdf.add(
    '/Type /XObject /Subtype /Form /BBox [0 0 90 30]',
    Buffer.from('0 0 90 30 re f'),
  );
  const field = pdf.add(
    `<< /Type /Annot /Subtype /Widget /FT /Sig /T (s) /V ${value} /F 4 /Rect [50 50 140 80] /AP << /N ${look} >> >>`,
  );
  pdf.catalogue.push(`/AcroForm << /Fields [${field}] /SigFlags 3 >>`);
  pdf.addPage({ content: lineAt(100, 'Contract') });
  pdf.addPage({ content: lineAt(100, 'Signed'), entries: `/Annots [${field}]` });
  const { report } = await redacted(pdf.build(), [mark([50, 90, 120, 102])]);
  expect(report.wasSigned).toBe(true);
});

test('text in a pattern and letters that are drawings go too', async () => {
  const pdf = new PdfBuilder();
  const pattern = pdf.add(
    `/Type /Pattern /PatternType 1 /PaintType 1 /TilingType 1 /BBox [0 0 200 40] /XStep 200 /YStep 40 /Resources << /Font << /F ${pdf.font} >> >>`,
    Buffer.from(`BT /F 11 Tf 5 5 Td (${SECRET}) Tj ET`),
  );
  const glyph = pdf.add('', Buffer.from('600 0 0 0 500 700 d1 0 0 500 700 re f'));
  const type3 = pdf.add(
    `<< /Type /Font /Subtype /Type3 /FontBBox [0 0 600 700] /FontMatrix [0.001 0 0 0.001 0 0] /CharProcs << /ZebraSign ${glyph} /Other ${glyph} >> /Encoding << /Differences [65 /ZebraSign /Other] >> /FirstChar 65 /LastChar 66 /Widths [600 600] >>`,
  );
  const content = pdf.add(
    '',
    Buffer.from(
      `/Pattern cs /P scn 100 700 200 40 re f 0 g BT /T 20 Tf 100 600 Td (A) Tj 250 0 Td (B) Tj ET`,
    ),
  );
  const page = pdf.add(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${content} /Resources << /Font << /T ${type3} >> /Pattern << /P ${pattern} >> >> >>`,
  );
  pdf.setPages([page]);
  const file = pdf.build();
  // A shape that is only touched goes as a whole: its pattern would keep the words.
  const touched = await redacted(file, [mark([90, 90, 120, 120])]);
  expect(whereIs(touched.bytes, SECRET)).toEqual([]);
  const { bytes } = await redacted(file, [mark([90, 90, 320, 250])]);
  expect(whereIs(bytes, SECRET)).toEqual([]);
  const all = readObjects(bytes).map(({ body }) => body);
  expect(all.some((body) => body.includes('ZebraSign'))).toBe(false);
  expect(all.some((body) => body.includes('Other'))).toBe(true);
});

test('what cannot be made safe is refused: a picture made of coloured triangles', () => {
  const pdf = new PdfBuilder();
  const shading = pdf.add(
    '/ShadingType 4 /ColorSpace /DeviceGray /BitsPerCoordinate 8 /BitsPerComponent 8 /BitsPerFlag 8 /Decode [0 595 0 842 0 1]',
    Uint8Array.from([0, 0, 0, 0, 0, 255, 0, 128, 0, 0, 255, 255]),
  );
  const content = pdf.add('', Buffer.from('/S sh'));
  const page = pdf.add(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${content} /Resources << /Shading << /S ${shading} >> >> >>`,
  );
  pdf.setPages([page]);
  expect(refused(pdf.build(), [mark([100, 100, 200, 200])])).toBe('left');
});

test('a large word whose place reaches over the small one that goes stays whole', async () => {
  const pdf = new PdfBuilder();
  pdf.addPage({
    content: 'BT /F 11 Tf 60 500 Td (Miriam) Tj ET BT /F 24 Tf 60 480 Td (Hotel) Tj ET',
  });
  const { bytes, id } = await redacted(pdf.build(), [mark([55, 842 - 511, 110, 842 - 500.3])]);
  expect(whereIs(bytes, 'Miriam')).toEqual([]);
  expect(engine.extractText(id, 0).trim()).toBe('Hotel');
});
