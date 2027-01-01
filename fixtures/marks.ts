import { PdfBuilder, text, type Ref } from './builder.ts';

/** What the marks of "marksPdf" say, to be found again. */
export const markWords = {
  highlight: 'Is this still right?',
  reply: 'Yes, I looked it up.',
  second: 'Thank you, then it stays.',
  note: 'Call the printer',
  hidden: 'Only for me',
  pair: 'better words',
  box: 'This part twice',
  textBox: 'Typed on the page',
  label: 'The label of a mark',
} as const;
export const markAuthors = { first: 'R. Reader', second: 'Ö. Other' } as const;
/** Lines of the first page, from the top. */
export const markedLines = [
  'The first line of the page has a mark on it.',
  'The second line goes across the page as well.',
  'The third line is struck out and replaced.',
] as const;

const rich = (words: string) =>
  text(
    `<?xml version="1.0"?><body xmlns="http://www.w3.org/1999/xhtml" xfa:APIVersion="Acrobat:11.0.0"><p><span style="font-size:10pt">${words}</span></p></body>`,
  );
const stamp = (time: string) => text(`D:${time}+02'00'`);

/**
 * Two pages with marks as several programs write them: with pictures and without, with replies, in pairs, one that
 * two pages share, and things that are no marks. The second page is turned and shows a part of its paper.
 */
export function marksPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const [annots, others] = [pdf.add(''), pdf.add('')];
  const first = pdf.addPage({
    text: markedLines,
    entries: `/Annots ${annots} /Thumb ${pdf.add('/Width 1 /Height 1 /BitsPerComponent 8 /ColorSpace /DeviceGray', Buffer.from([9]))}`,
  });
  const second = pdf.addPage({
    text: ['A turned page'],
    entries: `/Annots ${others} /Rotate 90 /CropBox [20 42 575 822]`,
  });
  const ink = pdf.add('<< /Type /ExtGState /BM /Multiply /AIS false >>');
  const form = (box: readonly number[], content: string, resources = '<< >>') =>
    pdf.add(
      `/Type /XObject /Subtype /Form /BBox [${box.join(' ')}] /Matrix [1 0 0 1 ${String(-(box[0] ?? 0))} ${String(-(box[1] ?? 0))}] /Resources ${resources}`,
      Buffer.from(content),
    );
  const annotation = (subtype: string, rect: readonly number[], entries: string) =>
    `<< /Type /Annot /Subtype /${subtype} /Rect [${rect.join(' ')}] ${entries} >>`;
  const list: string[] = [];
  const mark = (subtype: string, rect: readonly number[], entries: string): Ref => {
    const ref = pdf.add(annotation(subtype, rect, entries));
    list.push(ref);
    return ref;
  };
  const by = (author: string, time: string) =>
    `/T ${text(author)} /M ${stamp(time)} /CreationDate ${stamp(time)}`;

  // A highlight with all that Acrobat hangs on it: its picture, a popup, two replies and a label.
  const line = [48, 778, 160, 792] as const;
  const highlight = pdf.add('');
  const popup = pdf.add(
    annotation('Popup', [400, 700, 580, 790], `/Parent ${highlight} /Open false`),
  );
  const inner = pdf.add(
    `/Type /XObject /Subtype /Form /BBox [${line.join(' ')}] /Resources << >>`,
    Buffer.from('1 0.819611 0 rg 48 778 112 14 re f'),
  );
  pdf.set(
    highlight,
    annotation(
      'Highlight',
      line,
      `/F 4 /C [1 0.819611 0] /CA 1 /P ${first} /NM (h-1) /QuadPoints [48 792 160 792 48 778 160 778] ` +
        `/Contents ${text(markWords.highlight)} /RC ${rich(markWords.highlight)} ${by(markAuthors.first, '20240517093000')} ` +
        `/Popup ${popup} /StructParent 7 /AP << /N ${form(line, 'q /R0 gs /Form Do Q', `<< /ExtGState << /R0 ${ink} >> /XObject << /Form ${inner} >> >>`)} >>`,
    ),
  );
  list.push(highlight, popup);
  const reply = mark(
    'Text',
    [48, 778, 72, 802],
    `/F 30 /IRT ${highlight} /RT /R /Contents ${text(markWords.reply)} ${by(markAuthors.second, '20240518100000')}`,
  );
  mark(
    'Text',
    [48, 778, 72, 802],
    `/F 30 /IRT ${reply} /Contents ${text(markWords.second)} ${by(markAuthors.first, '20240519110000')}`,
  );

  // A dashed frame, filled in another colour, and its words.
  const box = [300, 600, 400, 660] as const;
  mark(
    'Square',
    box,
    `/F 4 /C [0.898 0.133 0.216] /IC [0.9 0.9 1] /BS << /W 2 /S /D /D [6 3] >> /Contents ${text(markWords.box)} ${by(markAuthors.second, '20240520120000')} ` +
      `/AP << /N ${form(box, '0.9 0.9 1 rg 0.898 0.133 0.216 RG 2 w [6 3] 0 d 301 601 98 58 re B')} >>`,
  );
  // A note without a picture, which every program draws by itself.
  mark(
    'Text',
    [500, 700, 520, 720],
    `/F 28 /Name /Comment /C [1 1 0] /Contents ${text(markWords.note)}`,
  );
  // "Replace this text": two annotations that are one thing.
  const caret = mark(
    'Caret',
    [254, 750, 262, 760],
    `/F 4 /C [0 0 1] /Contents ${text(markWords.pair)} ${by(markAuthors.first, '20240521120000')}`,
  );
  mark(
    'StrikeOut',
    [100, 750, 256, 764],
    `/F 4 /C [0 0 1] /IRT ${caret} /RT /Group /QuadPoints [100 764 256 764 100 750 256 750]`,
  );
  mark(
    'FreeText',
    [60, 500, 220, 530],
    `/F 4 /Contents ${text(markWords.textBox)} /DA (/Helv 12 Tf 1 0 0 rg) /IT /FreeTextCallout /CL [220 515 260 515 280 480]`,
  );
  // Two stamps with one picture.
  const picture = form([0, 0, 80, 30], '0 0.5 0 RG 3 w 2 2 76 26 re S');
  for (const x of [60, 160])
    mark('Stamp', [x, 400, x + 80, 430], `/F 4 /Name /Approved /AP << /N ${picture} >>`);
  mark(
    'Ink',
    [300, 400, 400, 450],
    '/F 4 /C [0 0 1] /BS << /W 2 >> /InkList [[300 400 350 450 400 400] [310 410 320 420]]',
  );
  mark('Text', [500, 600, 520, 620], `/F 2 /C [1 0 0] /Contents ${text(markWords.hidden)}`);
  // One that stands in the list itself.
  list.push(
    annotation(
      'Line',
      [300, 300, 400, 310],
      '/F 4 /C [1 0 0] /L [302 305 398 305] /LE [/None /OpenArrow]',
    ),
  );
  // No marks: a link, a field and a film.
  list.push(
    annotation(
      'Link',
      [50, 200, 100, 220],
      '/Border [0 0 0] /A << /S /URI /URI (https://example.com/) >>',
    ),
    annotation('Screen', [50, 100, 100, 120], ''),
  );
  const field = pdf.add(
    annotation('Widget', [300, 200, 400, 220], `/F 4 /FT /Tx /T ${text('Name')} /V ${text('Me')}`),
  );
  list.push(field);
  pdf.set(annots, `[${list.join(' ')}]`);
  const shared = pdf.add(
    annotation('Circle', [100, 100, 200, 150], `/F 4 /C [1 0 0] /BS << /W 1 >> /P ${second}`),
  );
  const twin = pdf.add(
    annotation(
      'Text',
      [300, 700, 320, 720],
      `/F 28 /Name /Comment /C [1 1 0] /Contents ${text(markWords.note)}`,
    ),
  );
  pdf.set(others, `[${shared} ${twin}]`);
  pdf.addPage({ text: ['The same circle'], entries: `/Annots [${shared}]` });

  const element = pdf.add('');
  const root = pdf.add('');
  pdf.set(
    element,
    `<< /Type /StructElem /S /Annot /P ${root} /Alt ${text(markWords.label)} /Pg ${first} /K << /Type /OBJR /Obj ${highlight} /Pg ${first} >> >>`,
  );
  pdf.set(
    root,
    `<< /Type /StructTreeRoot /K [${element}] /ParentTree << /Nums [7 ${element}] >> /ParentTreeNextKey 8 >>`,
  );
  pdf.catalogue.push(
    `/MarkInfo << /Marked true >> /StructTreeRoot ${root}`,
    `/AcroForm << /Fields [${field}] >>`,
  );
  return pdf.build();
}
