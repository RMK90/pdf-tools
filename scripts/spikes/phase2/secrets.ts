import { deflateSync } from 'node:zlib';
import * as mupdf from 'mupdf';
import { PdfBuilder, text } from '../../../fixtures/builder.ts';

/** What must be gone. No other text of the fixture holds it. */
export const SECRET = 'ZEBRA7431';
/** The marked area on page 1, in points from the top left: over the secret in every line. */
export const AREA: mupdf.Rect = [104, 90, 260, 330];

/** Every value of a grey picture is one of two, so that a copy of its left half is easy to find. */
const PICTURE = { width: 200, height: 100, secret: 201, other: 77 };
const picture = () => {
  const data = new Uint8Array(PICTURE.width * PICTURE.height);
  for (let at = 0; at < data.length; at++)
    data[at] = at % PICTURE.width < 100 ? PICTURE.secret : PICTURE.other;
  return data;
};

/** One secret in every place where a PDF can keep it. Lines are 20 points apart, from the top. */
export function secretPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const y = (fromTop: number) => String(842 - fromTop);
  const image = pdf.add(
    '/Type /XObject /Subtype /Image /Width 200 /Height 100 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode',
    deflateSync(picture()),
  );
  const resources = `/Resources << /Font << /F ${pdf.font} >> >>`;
  const form = pdf.add(
    `/Type /XObject /Subtype /Form /BBox [0 0 595 842] ${resources}`,
    Buffer.from(`BT /F 11 Tf 60 ${y(160)} Td (In a form: ${SECRET} end) Tj ET`),
  );
  const layer = pdf.add('<< /Type /OCG /Name (Hidden) >>');
  const thumb = pdf.add(
    '/Width 10 /Height 10 /ColorSpace /DeviceGray /BitsPerComponent 8',
    Buffer.from(`${SECRET} thumbnail`.padEnd(100)),
  );
  const rect = (top: number) => `/Rect [130 ${y(top + 14)} 250 ${y(top)}]`;
  const appearance = pdf.add(
    `/Type /XObject /Subtype /Form /BBox [0 0 120 14] ${resources}`,
    Buffer.from(`BT /F 9 Tf 2 3 Td (${SECRET}) Tj ET`),
  );
  const field = pdf.add(
    `<< /Type /Annot /Subtype /Widget /FT /Tx /T (name) /V (${SECRET}) /DV (${SECRET}) /DA (/F 9 Tf 0 g) /F 4 ${rect(230)} /AP << /N ${appearance} >> >>`,
  );
  const note = pdf.add(
    `<< /Type /Annot /Subtype /FreeText /Contents (${SECRET}) /DA (/Helv 9 Tf 0 g) /F 4 ${rect(250)} /AP << /N ${appearance} >> >>`,
  );
  const link = pdf.add(
    `<< /Type /Annot /Subtype /Link ${rect(90)} /A << /S /URI /URI (https://example.com/${SECRET}) >> >>`,
  );
  const farNote = pdf.add(
    `<< /Type /Annot /Subtype /Text /Contents (${SECRET}) /F 4 /Rect [400 100 420 120] >>`,
  );
  const line = (top: number, words: string, before = '', after = '') =>
    `${before} BT /F 11 Tf 60 ${y(top)} Td ${words} ET ${after}`;
  const page = pdf.addPage({
    images: `/Im ${image} /Fm ${form}`,
    entries: `/Thumb ${thumb} /StructParents 0 /Annots [${field} ${note} ${link} ${farNote}] /PieceInfo << /App << /Private (${SECRET}) >> >>`,
    content: [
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
      // A drawing: one part inside, one cut through.
      `140 ${y(275)} m 200 ${y(275)} l S 200 ${y(279)} m 300 ${y(279)} l S`,
    ].join('\n'),
  });
  // The page needs a name for the layer in its resources.
  pdf.addPage({
    text: ['Page two, not marked'],
    images: `/Im ${image}`,
    content: 'q 200 0 0 100 50 500 cm /Im Do Q',
  });
  const root = pdf.add('');
  const mark = pdf.add(`<< /Title ${text(SECRET)} /Parent ${root} /Dest [${page} /Fit] >>`);
  pdf.set(root, `<< /Type /Outlines /First ${mark} /Last ${mark} /Count 1 >>`);
  const tree = pdf.add('');
  const element = pdf.add(
    `<< /Type /StructElem /S /P /P ${tree} /Pg ${page} /K 0 /ActualText (${SECRET}) /Alt (${SECRET}) >>`,
  );
  pdf.set(
    tree,
    `<< /Type /StructTreeRoot /K ${element} /ParentTree << /Nums [0 [${element}]] >> >>`,
  );
  const xmp = pdf.add(
    '/Type /Metadata /Subtype /XML',
    Buffer.from(`<x:xmpmeta xmlns:x="adobe:ns:meta/">${SECRET}</x:xmpmeta>`),
  );
  const attached = pdf.add('/Type /EmbeddedFile', Buffer.from(`${SECRET} attached`));
  pdf.catalogue.push(
    `/Outlines ${root} /StructTreeRoot ${tree} /MarkInfo << /Marked true >> /Metadata ${xmp}`,
    `/AcroForm << /Fields [${field}] /DR << /Font << /F ${pdf.font} >> >> /XFA (${SECRET}) >>`,
    `/OCProperties << /OCGs [${layer}] /D << /OFF [${layer}] >> >>`,
    `/OpenAction << /S /JavaScript /JS (var a = "${SECRET}") >>`,
    `/Names << /Dests << /Names [(${SECRET}) [${page} /Fit]] >> /EmbeddedFiles << /Names [(a.txt) << /Type /Filespec /F (a.txt) /Desc (${SECRET}) /EF << /F ${attached} >> >>] >> >>`,
  );
  pdf.setInfo({ Title: `About ${SECRET}` });
  // The layer goes into the resources of page 1 through the engine, which also makes a real earlier
  // version: the first save is kept in the file, and the change is written behind it.
  const document = mupdf.Document.openDocument(pdf.build(), 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  const properties = document.newDictionary();
  properties.put('Layer', document.newIndirect(parseInt(layer, 10)));
  document.findPage(0).get('Resources').put('Properties', properties);
  document.findPage(1).put('Changed', document.newString(`later ${SECRET}`));
  const first = document.saveToBuffer('').asUint8Array().slice();
  const again = mupdf.Document.openDocument(first, 'application/pdf').asPDF();
  again?.findPage(1).delete('Changed');
  return new Uint8Array(again?.saveToBuffer('incremental').asUint8Array().slice() ?? []);
}

/** Every place of a saved file that still holds the secret, or the secret half of the picture. */
export function whereIsIt(file: Uint8Array, secret = SECRET): string[] {
  const found = new Set<string>();
  const wanted = [
    secret,
    ...['utf16le', 'utf-16be'].map((kind) => {
      const bytes = Buffer.from(secret, 'utf16le');
      return (kind === 'utf16le' ? bytes : bytes.swap16()).toString('latin1');
    }),
  ];
  const holds = (value: string) => wanted.some((form) => value.includes(form));
  if (holds(Buffer.from(file).toString('latin1'))) found.add('raw bytes');
  const document = mupdf.Document.openDocument(file, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  const look = (object: mupdf.PDFObject, path: string, depth: number) => {
    if (depth > 12) return;
    if (object.isString() && holds(object.asString())) found.add(path);
    if (object.isName() && holds(object.asName())) found.add(path);
    if (object.isArray() || object.isDictionary())
      object.forEach((value, key) => {
        if (!value.isIndirect())
          look(value, `${path}/${typeof key === 'number' ? '#' : key}`, depth + 1);
      });
  };
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    const kind = object.isDictionary()
      ? ['Subtype', 'Type', 'S']
          .map((key) => object.get(key))
          .find((value) => value.isName())
          ?.asName()
      : undefined;
    look(object.resolve(), kind ?? 'object', 0);
    if (!object.isStream()) continue;
    const data = object.readStream().asUint8Array();
    if (holds(Buffer.from(data).toString('latin1'))) found.add(`${kind ?? 'content'} stream`);
    if (kind === 'Image' && data.filter((value) => value === PICTURE.secret).length > 1000)
      found.add('Image pixels');
  }
  for (let page = 0; page < document.countPages(); page++) {
    const words = document.loadPage(page).toStructuredText('').asText();
    if (holds(words)) found.add(`text of page ${String(page + 1)}`);
  }
  return [...found].sort();
}
