import { deflateSync } from 'node:zlib';
import * as mupdf from 'mupdf';
import { PdfBuilder, text } from './builder.ts';

/** What must be gone. No other text of the fixture holds it. */
export const SECRET = 'ZEBRA7431';
/** The marked area on page 1, in points from the top left corner: over the secret in every line. */
export const SECRET_AREA = [104, 90, 260, 330] as const;
/** The same as shares of the page. */
export const SECRET_BOX = {
  x: 104 / 595,
  y: 90 / 842,
  width: 156 / 595,
  height: 240 / 842,
} as const;

/** Every value of the grey picture is one of two, so that a copy of its left half is easy to find. */
export const SECRET_GREY = 201;
const picture = () =>
  Uint8Array.from({ length: 200 * 100 }, (_, at) => (at % 200 < 100 ? SECRET_GREY : 77));

const y = (fromTop: number) => String(842 - fromTop);

export interface SecretOptions {
  /** Draws the picture on page 2 as well, where nobody marks it. */
  readonly isPictureOnPageTwo?: boolean;
}

/** One secret in every place where a PDF can keep it. Lines are 20 points apart, from the top. */
export function secretPdf({
  isPictureOnPageTwo = false,
}: SecretOptions = {}): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const alternate = pdf.add(
    '/Type /XObject /Subtype /Image /Width 200 /Height 100 /ColorSpace /DeviceGray /BitsPerComponent 8',
    picture(),
  );
  const mask = pdf.add(
    '/Type /XObject /Subtype /Image /Width 200 /Height 100 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode',
    deflateSync(picture()),
  );
  const image = pdf.add(
    `/Type /XObject /Subtype /Image /Width 200 /Height 100 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /SMask ${mask} /Alternates [<< /Image ${alternate} >>]`,
    deflateSync(picture()),
  );
  const fonts = `/Font << /F ${pdf.font} >>`;
  const form = pdf.add(
    `/Type /XObject /Subtype /Form /BBox [0 0 595 842] /Resources << ${fonts} >>`,
    Buffer.from(`BT /F 11 Tf 60 ${y(160)} Td (In a form: ${SECRET} end) Tj ET`),
  );
  const layer = pdf.add(`<< /Type /OCG /Name (${SECRET} layer) >>`);
  const thumb = pdf.add(
    '/Width 10 /Height 10 /ColorSpace /DeviceGray /BitsPerComponent 8',
    Buffer.from(`${SECRET} thumbnail`.padEnd(100)),
  );
  const rect = (top: number) => `/Rect [130 ${y(top + 14)} 250 ${y(top)}]`;
  const appearance = pdf.add(
    `/Type /XObject /Subtype /Form /BBox [0 0 120 14] /Resources << ${fonts} >>`,
    Buffer.from(`BT /F 9 Tf 2 3 Td (${SECRET}) Tj ET`),
  );
  const attached = pdf.add('/Type /EmbeddedFile', Buffer.from(`${SECRET} attached`));
  const file = `<< /Type /Filespec /F (${SECRET}.txt) /EF << /F ${attached} >> >>`;

  // One value, shown under the area and once more on page 2.
  const field = pdf.add('');
  const widget = (place: string) =>
    pdf.add(
      `<< /Type /Annot /Subtype /Widget /Parent ${field} /F 4 ${place} /MK << /CA (${SECRET}) >> /AP << /N ${appearance} >> >>`,
    );
  const [shown, again] = [widget(rect(230)), widget('/Rect [50 100 170 114]')];
  pdf.set(
    field,
    `<< /FT /Tx /T (name) /V (${SECRET}) /DV (${SECRET}) /DA (/F 9 Tf 0 g) /Kids [${shown} ${again}] >>`,
  );
  const note = pdf.add(
    `<< /Type /Annot /Subtype /FreeText /Contents (${SECRET}) /DA (/F 9 Tf 0 g) /F 4 ${rect(250)} /AP << /N ${appearance} >> >>`,
  );
  const reply = pdf.add(
    `<< /Type /Annot /Subtype /Text /IRT ${note} /Contents (Is ${SECRET} right?) /F 4 /Rect [500 700 520 720] >>`,
  );
  const link = pdf.add(
    `<< /Type /Annot /Subtype /Link ${rect(90)} /A << /S /URI /URI (https://example.com/${SECRET}) >> >>`,
  );
  const clip = pdf.add(
    `<< /Type /Annot /Subtype /FileAttachment /F 4 /Rect [450 700 470 720] /FS ${file} >>`,
  );
  const line = (top: number, words: string, before = '', after = '') =>
    `${before} BT /F 11 Tf 60 ${y(top)} Td ${words} ET ${after}`;
  // One list of resources for all pages, as many programs write it. Page 3 uses none of it.
  const resources = pdf.add(
    `<< ${fonts} /XObject << /Im ${image} /Fm ${form} >> /Properties << /Layer ${layer} /Tag << /ActualText (${SECRET}) >> >> >>`,
  );
  const page = (content: readonly string[], entries = '') => {
    const contents = pdf.add('', Buffer.from(content.join('\n'), 'latin1'));
    return pdf.add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources ${resources} /Contents ${contents} ${entries} >>`,
    );
  };
  const first = page(
    [
      line(100, `(In a line: ${SECRET} end) Tj`),
      line(120, `[(In pieces: ) -200 (ZEB) 30 (RA7) 30 (431) -200 ( end)] TJ`),
      line(
        140,
        `(With a tag: ${SECRET} end) Tj`,
        `/Span << /ActualText (${SECRET}) /MCID 0 >> BDC`,
        'EMC',
      ),
      '/Fm Do',
      line(180, `3 Tr (Invisible: ${SECRET} end) Tj 0 Tr`),
      line(200, `(On a layer: ${SECRET} end) Tj`, '/OC /Layer BDC', 'EMC'),
      line(220, `1 g (White: ${SECRET} end) Tj 0 g`),
      // The left half is under the area.
      `q 200 0 0 50 160 ${y(330)} cm /Im Do Q`,
      line(400, '(This line is not marked) Tj', '/Span /Tag BDC', 'EMC'),
    ],
    `/Thumb ${thumb} /StructParents 0 /Annots [${shown} ${note} ${reply} ${link} ${clip}] /PieceInfo << /App << /Private (${SECRET}) >> >>`,
  );
  const second = page(
    [
      line(100, '(Page two is not marked) Tj'),
      ...(isPictureOnPageTwo ? ['q 200 0 0 100 50 500 cm /Im Do Q'] : []),
    ],
    `/Annots [${again}]`,
  );
  pdf.setPages([first, second, page([line(100, '(Page three is not marked) Tj')])]);

  const root = pdf.add('');
  const mark = pdf.add(`<< /Title ${text(SECRET)} /Parent ${root} /Dest [${first} /Fit] >>`);
  pdf.set(root, `<< /Type /Outlines /First ${mark} /Last ${mark} /Count 1 >>`);
  const tree = pdf.add('');
  const element = pdf.add(
    `<< /Type /StructElem /S /P /P ${tree} /Pg ${first} /K 0 /ActualText (${SECRET}) /Alt (${SECRET}) >>`,
  );
  pdf.set(
    tree,
    `<< /Type /StructTreeRoot /K ${element} /ParentTree << /Nums [0 [${element}]] >> >>`,
  );
  const xmp = pdf.add('/Type /Metadata /Subtype /XML', Buffer.from(`<x>${SECRET}</x>`));
  pdf.catalogue.push(
    `/Outlines ${root} /StructTreeRoot ${tree} /MarkInfo << /Marked true >> /Metadata ${xmp}`,
    `/AcroForm << /Fields [${field}] /DR << ${fonts} >> /XFA (${SECRET}) >>`,
    `/OCProperties << /OCGs [${layer}] /D << /OFF [${layer}] /Order [(${SECRET}) ${layer}] >> >>`,
    `/OpenAction << /S /JavaScript /JS (var a = "${SECRET}") >>`,
    `/Names << /Dests << /Names [(${SECRET}) [${first} /Fit]] >> /EmbeddedFiles << /Names [(a) ${file}] >> >>`,
    `/PageLabels << /Nums [0 << /S /D /P (${SECRET}-) >>] >>`,
    `/SomethingNew << /Note (${SECRET}) >>`,
  );
  pdf.setInfo({ Title: SECRET, Author: SECRET });
  return pdf.build();
}

/** A page with the content given, and nothing else to find. */
export function drawnPdf(
  content: string,
  { images = '', mediaBox, entries }: Drawing = {},
): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  pdf.addPage({ content, images, ...(mediaBox && { mediaBox }), ...(entries && { entries }) });
  return pdf.build();
}
interface Drawing {
  readonly images?: string;
  readonly mediaBox?: readonly number[];
  readonly entries?: string;
}

/** Bits as text, in bytes. */
const packed = (bits: string) =>
  Uint8Array.from(bits.match(/.{1,8}/g) ?? [], (byte) => Number.parseInt(byte.padEnd(8, '0'), 2));

export const STRIPES = { width: 64, height: 64 } as const;
/**
 * Upright stripes, eight pixels wide, as a fax machine packs them (CCITT group 4). The first row
 * names its runs of white and black, and every other row says "as above".
 */
export function faxStripes(): Uint8Array<ArrayBuffer> {
  const [across, white, black] = ['001', '10011', '000101'];
  const first = `${across}${white}${black}`.repeat(STRIPES.width / 16);
  const rest = '1'.repeat((STRIPES.width / 8) * (STRIPES.height - 1));
  return packed(`${first}${rest}${'000000000001'.repeat(2)}`);
}

/** The same picture as JBIG2, which scanners write: a page and one region on it. */
export function jbig2Stripes(): Uint8Array<ArrayBuffer> {
  const four = (value: number) =>
    [value >>> 24, value >>> 16, value >>> 8, value].map((v) => v & 255);
  const segment = (number: number, kind: number, data: readonly number[]) => [
    ...four(number),
    kind,
    0,
    1,
    ...four(data.length),
    ...data,
  ];
  const size = [...four(STRIPES.width), ...four(STRIPES.height)];
  return Uint8Array.from([
    ...segment(0, 48, [...size, ...four(0), ...four(0), 0, 0, 0]),
    ...segment(1, 38, [...size, ...four(0), ...four(0), 0, 1, ...faxStripes()]),
  ]);
}

/**
 * Two fonts of a file can share the font inside them, and with it the list of widths. The second shows
 * its words on the same page, or on one of its own.
 */
export function sharedWidthsPdf(isApart: boolean): Uint8Array {
  const document = new mupdf.PDFDocument();
  const face = new mupdf.Font('Helvetica');
  const one = document.addFont(face);
  const other = document.newDictionary();
  for (const key of ['Type', 'Subtype', 'BaseFont', 'Encoding', 'DescendantFonts', 'ToUnicode'])
    other.put(key, one.get(key));
  const fonts = document.addObject({ Font: { F1: one, F2: document.addObject(other) } });
  const shown = (text: string) =>
    `<${Array.from(text, (letter) =>
      face
        .encodeCharacter(letter.codePointAt(0) ?? 0)
        .toString(16)
        .padStart(4, '0'),
    ).join('')}>`;
  const first = `BT /F1 20 Tf 50 700 Td ${shown('secret words')} Tj ET`;
  const second = `BT /F2 20 Tf 50 600 Td ${shown('jumping quickly')} Tj ET`;
  for (const content of isApart ? [first, second] : [`${first} ${second}`])
    document.insertPage(-1, document.addPage([0, 0, 600, 800], 0, fonts, content));
  return document.saveToBuffer('').asUint8Array().slice();
}
