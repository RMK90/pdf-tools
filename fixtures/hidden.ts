import { packObjects, PdfBuilder, text, type NumberedObject } from './builder.ts';
import { collect } from './pdf.ts';

/** What each file hides. Nothing else in it holds this word. */
export const HIDDEN = 'ZEBRA7431';
/** What every page shows, before and after. */
export const SHOWN = 'A line that everyone sees';

export interface HiddenCase {
  readonly name: string;
  readonly make: (packed?: boolean) => Uint8Array<ArrayBuffer>;
}

interface Page {
  /** After the line that is seen. */
  readonly content?: string;
  /** Before it. */
  readonly under?: string;
  readonly entries?: string;
  /** Further entries of its resources. */
  readonly resources?: string;
  readonly images?: string;
}

const words = (line: string, x = 60, y = 600, size = 14) =>
  `BT /F ${String(size)} Tf ${String(x)} ${String(y)} Td (${line}) Tj ET`;
const secret = words(HIDDEN);
const build = (pdf: PdfBuilder, packed: boolean) => (packed ? pdf.buildPacked() : pdf.build());

function onePage(pdf: PdfBuilder, page: Page = {}): string {
  const { content = '', under = '', entries = '', resources = '', images = '' } = page;
  const contents = pdf.add(
    '',
    Buffer.from(`${under}\n${words(SHOWN, 60, 700)}\n${content}`, 'latin1'),
  );
  const made = pdf.add(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contents} /Resources << /Font << /F ${pdf.font} >> /XObject << ${images} >> ${resources} >> ${entries} >>`,
  );
  pdf.setPages([made]);
  return made;
}

/** A page with something in it, and objects of its own if it needs them. */
const paged =
  (page: Page | ((pdf: PdfBuilder) => Page)): HiddenCase['make'] =>
  (packed = false) => {
    const pdf = new PdfBuilder();
    onePage(pdf, typeof page === 'function' ? page(pdf) : page);
    return build(pdf, packed);
  };
/** An entry of the whole document. */
const catalogued =
  (entry: (pdf: PdfBuilder) => string): HiddenCase['make'] =>
  (packed = false) => {
    const pdf = new PdfBuilder();
    onePage(pdf);
    pdf.catalogue.push(entry(pdf));
    return build(pdf, packed);
  };
const annotation = (body: string) => (pdf: PdfBuilder) => ({
  entries: `/Annots [${pdf.add(`<< /Type /Annot /F 4 ${body} >>`)}]`,
});
const attached = (pdf: PdfBuilder) =>
  `<< /Type /Filespec /F (notes.txt) /EF << /F ${pdf.add('/Type /EmbeddedFile', Buffer.from(`${HIDDEN} in a file`))} >> >>`;
const button = (action: string) =>
  annotation(`/Subtype /Link /Rect [60 500 200 520] /Border [0 0 0] /A ${action}`);
const layered =
  (state: string): HiddenCase['make'] =>
  (packed = false) => {
    const pdf = new PdfBuilder();
    const layer = pdf.add('<< /Type /OCG /Name (Draft) >>');
    onePage(pdf, {
      content: `/OC /L BDC ${secret} 0 0 1 rg 60 400 80 40 re f EMC`,
      resources: `/Properties << /L ${layer} >>`,
    });
    pdf.catalogue.push(`/OCProperties << /OCGs [${layer}] /D << /${state} [${layer}] >> >>`);
    return build(pdf, packed);
  };

/** The first version shows the word. The second, added at the end of the file, does not. */
function twoVersions(packed = false): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  onePage(pdf, { content: secret });
  const file = build(pdf, packed);
  // The content is the fourth object, after the catalogue, the pages and the font.
  const changed: NumberedObject = { id: 4, body: '', data: Buffer.from(words(SHOWN, 60, 700)) };
  if (packed) {
    const page =
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F 3 0 R >> >> >>';
    return packObjects([changed, { id: 5, body: page }], '', { file, size: 8 });
  }
  const start = /startxref\s+(\d+)/.exec(Buffer.from(file).toString('latin1'))?.[1] ?? '';
  const data = changed.data ?? new Uint8Array();
  const object = `4 0 obj\n<< /Length ${String(data.length)} >>\nstream\n${Buffer.from(data).toString('latin1')}\nendstream\nendobj\n`;
  const place = String(file.length).padStart(10, '0');
  const table = String(file.length + object.length);
  return collect([
    file,
    Buffer.from(
      `${object}xref\n4 1\n${place} 00000 n \ntrailer\n<< /Size 6 /Root 1 0 R /Prev ${start} >>\nstartxref\n${table}\n%%EOF\n`,
    ),
  ]);
}

/** Two pages with much that they do not show, for the interface. Seven kinds count, in ten places. */
export function manyHiddenPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const note = pdf.add(
    '<< /Type /Annot /Subtype /Text /F 4 /Rect [400 700 420 720] /T (Reviewer) /Contents (Ask about the price first) >>',
  );
  const link = pdf.add(
    '<< /Type /Annot /Subtype /Link /F 4 /Rect [60 500 200 520] /Border [0 0 0] /A << /S /URI /URI (https://example.com/offer) >> >>',
  );
  const page = (content: string, entries: string) => {
    const contents = pdf.add('', Buffer.from(`${words(SHOWN, 60, 700)}\n${content} 0 g`, 'latin1'));
    return pdf.add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contents} /Resources << /Font << /F ${pdf.font} >> >> ${entries} >>`,
    );
  };
  pdf.setPages([
    page(`1 g ${words('Lowest price 4200')}`, `/Annots [${note}]`),
    page(
      `${words('Contact Miriam Haddad')} 0 g 50 590 200 25 re f 0.97 g ${words('Printed very pale', 60, 400)}`,
      `/Annots [${link}]`,
    ),
  ]);
  pdf.setInfo({ Title: 'Offer', Author: 'Miriam Haddad', CreationDate: 'D:20240131093000Z' });
  pdf.catalogue.push(
    `/Names << /EmbeddedFiles << /Names [(notes.txt) ${attached(pdf)}] >> >>`,
    '/OpenAction << /S /JavaScript /JS (app.beep\\(0\\);) >>',
  );
  return pdf.build();
}

/** One thing in each. */
export const hiddenCases: readonly HiddenCase[] = [
  {
    name: 'properties',
    make: (packed = false) => {
      const pdf = new PdfBuilder();
      onePage(pdf);
      pdf.setInfo({ Author: HIDDEN });
      return build(pdf, packed);
    },
  },
  {
    name: 'xmp',
    make: catalogued(
      (pdf) =>
        `/Metadata ${pdf.add('/Type /Metadata /Subtype /XML', Buffer.from(`<x:xmpmeta xmlns:x="adobe:ns:meta/"><who>${HIDDEN}</who></x:xmpmeta>`))}`,
    ),
  },
  {
    name: 'comment',
    make: paged(annotation(`/Subtype /Text /Rect [500 700 520 720] /Contents ${text(HIDDEN)}`)),
  },
  { name: 'hidden-layer', make: layered('OFF') },
  { name: 'text-under-rectangle', make: paged({ content: `${secret} 0 g 50 590 150 25 re f` }) },
  { name: 'text-white', make: paged({ content: `1 g ${secret}` }) },
  { name: 'text-outside', make: paged({ content: words(HIDDEN, 700, 600) }) },
  {
    name: 'attachment',
    make: catalogued(
      (pdf) => `/Names << /EmbeddedFiles << /Names [(notes) ${attached(pdf)}] >> >>`,
    ),
  },
  {
    name: 'script-on-open',
    make: catalogued(
      (pdf) => `/OpenAction ${pdf.add(`<< /S /JavaScript /JS (var a = "${HIDDEN}";) >>`)}`,
    ),
  },
  { name: 'launch', make: paged(button(`<< /S /Launch /F (${HIDDEN}.exe) >>`)) },
  {
    name: 'submit',
    make: paged(
      button(`<< /S /SubmitForm /F << /FS /URL /F (https://example.com/${HIDDEN}) >> >>`),
    ),
  },
  { name: 'web-link', make: paged(button(`<< /S /URI /URI (https://example.com/${HIDDEN}) >>`)) },
  {
    name: 'filled-field',
    make: (packed = false) => {
      const pdf = new PdfBuilder();
      const look = pdf.add(
        `/Type /XObject /Subtype /Form /BBox [0 0 200 20] /Resources << /Font << /F ${pdf.font} >> >>`,
        Buffer.from(`/Tx BMC BT /F 12 Tf 2 5 Td (${HIDDEN}) Tj ET EMC`),
      );
      const field = pdf.add(
        `<< /Type /Annot /Subtype /Widget /FT /Tx /T (name) /V (${HIDDEN}) /DA (/F 12 Tf 0 g) /F 4 /Rect [60 500 260 520] /AP << /N ${look} >> >>`,
      );
      onePage(pdf, { entries: `/Annots [${field}]` });
      pdf.catalogue.push(`/AcroForm << /Fields [${field}] /DR << /Font << /F ${pdf.font} >> >> >>`);
      return build(pdf, packed);
    },
  },
  {
    name: 'thumbnail',
    make: paged((pdf) => ({
      entries: `/Thumb ${pdf.add('/Width 10 /Height 10 /ColorSpace /DeviceGray /BitsPerComponent 8', Buffer.from(HIDDEN.padEnd(100)))}`,
    })),
  },
  { name: 'earlier-version', make: twoVersions },
];

const grey = (pdf: PdfBuilder) =>
  `/Im ${pdf.add('/Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceGray /BitsPerComponent 8', Buffer.from([90, 120, 150, 180]))}`;

/** Hidden in ways that are harder to find, or that nobody looks for. */
export const harderCases: readonly HiddenCase[] = [
  {
    name: 'text-under-comment',
    make: paged((pdf) => ({
      content: secret,
      entries: `/Annots [${pdf.add(
        `<< /Type /Annot /Subtype /Square /F 4 /Rect [50 590 200 615] /AP << /N ${pdf.add('/Type /XObject /Subtype /Form /BBox [0 0 150 25]', Buffer.from('0 g 0 0 150 25 re f'))} >> >>`,
      )}]`,
    })),
  },
  {
    name: 'text-under-picture',
    make: paged((pdf) => ({
      content: `${secret} q 150 0 0 25 50 590 cm /Im Do Q`,
      images: grey(pdf),
    })),
  },
  {
    // As in the legend of a map: the place of what is seen reaches over what is not.
    name: 'text-under-other-text',
    make: paged({
      content: `${secret} 1 g 50 580 150 35 re f 0 g ${words('nemo venom rosa', 60, 591)}`,
    }),
  },
  { name: 'text-invisible', make: paged({ content: `3 Tr ${secret} 0 Tr` }) },
  { name: 'text-almost-white', make: paged({ content: `0.97 g ${secret}` }) },
  { name: 'text-tiny', make: paged({ content: words(HIDDEN, 60, 600, 0.5) }) },
  {
    name: 'text-under-text',
    make: paged({ content: `1 g ${secret} 0 g ${words('MMMMMMMM', 60, 600)}` }),
  },
  {
    name: 'text-in-cropped-part',
    make: paged({ content: words(HIDDEN, 60, 30), entries: '/CropBox [0 100 595 842]' }),
  },
  {
    // Of a page that shows nothing at all, the engine keeps no list of what is drawn.
    name: 'text-in-cropped-part-alone',
    make: paged({ content: secret, entries: '/CropBox [0 0 595 400]' }),
  },
  { name: 'comment-in-content', make: paged({ content: `% ${HIDDEN}\n` }) },
  {
    name: 'label-for-copying',
    make: paged({
      content: `/Span << /ActualText (${HIDDEN}) >> BDC ${words('Seen', 60, 600)} EMC`,
    }),
  },
  {
    name: 'private-notes',
    make: paged({ entries: `/PieceInfo << /App << /Private (${HIDDEN}) >> >>` }),
  },
  { name: 'unknown-entry', make: catalogued(() => `/SomethingNew << /Note (${HIDDEN}) >>`) },
  {
    name: 'object-nobody-uses',
    make: paged((pdf) => {
      pdf.add(`<< /Note (${HIDDEN}) >>`);
      return {};
    }),
  },
  {
    name: 'bytes-after-the-end',
    make: () => collect([paged({})(), Buffer.from(`\n${HIDDEN}\n`)]),
  },
  {
    name: 'attachment-as-comment',
    make: paged((pdf) =>
      annotation(`/Subtype /FileAttachment /Rect [500 700 520 720] /FS ${attached(pdf)}`)(pdf),
    ),
  },
  {
    name: 'picture-beyond-its-frame',
    // Half of the picture is cut off by the frame. Its rows hold the word.
    make: paged((pdf) => ({
      content: 'q 60 400 100 50 re W n 100 0 0 100 60 400 cm /Im Do Q',
      images: `/Im ${pdf.add('/Type /XObject /Subtype /Image /Width 9 /Height 2 /ColorSpace /DeviceGray /BitsPerComponent 8', Buffer.from(`${HIDDEN}#########`))}`,
    })),
  },
];

const off = (pdf: PdfBuilder, layer: string) =>
  pdf.catalogue.push(`/OCProperties << /OCGs [${layer}] /D << /OFF [${layer}] >> >>`);

/** Layers in the places where files of other programs have them, and files that are signed. */
export const layerCases: readonly HiddenCase[] = [
  {
    name: 'layer-in-drawing',
    make: paged((pdf) => {
      const layer = pdf.add('<< /Type /OCG /Name (Draft) >>');
      off(pdf, layer);
      const drawing = pdf.add(
        `/Type /XObject /Subtype /Form /BBox [0 0 595 842] /Resources << /Font << /F ${pdf.font} >> /Properties << /L ${layer} >> >>`,
        Buffer.from(`${words('Stamp', 60, 500)} /OC /L BDC ${secret} EMC`),
      );
      return { content: '/Fm Do q 1 0 0 1 0 -200 cm /Fm Do Q', images: `/Fm ${drawing}` };
    }),
  },
  {
    name: 'layer-of-drawing',
    make: paged((pdf) => {
      const layer = pdf.add('<< /Type /OCG /Name (Draft) >>');
      off(pdf, layer);
      const drawing = pdf.add(
        `/Type /XObject /Subtype /Form /BBox [0 0 595 842] /OC ${layer} /Resources << /Font << /F ${pdf.font} >> >>`,
        Buffer.from(secret),
      );
      return { content: '/Fm Do', images: `/Fm ${drawing}` };
    }),
  },
  {
    name: 'layer-by-rule',
    make: paged((pdf) => {
      const [one, other] = [1, 2].map((at) => pdf.add(`<< /Type /OCG /Name (L${String(at)}) >>`));
      const both = pdf.add(`<< /Type /OCMD /P /AllOn /OCGs [${one ?? ''} ${other ?? ''}] >>`);
      const either = pdf.add(`<< /Type /OCMD /OCGs [${one ?? ''} ${other ?? ''}] >>`);
      pdf.catalogue.push(
        `/OCProperties << /OCGs [${one ?? ''} ${other ?? ''}] /D << /BaseState /OFF /ON [${other ?? ''}] /Order [[${one ?? ''}] ${other ?? ''}] >> >>`,
      );
      return {
        content: `/OC /B BDC ${secret} EMC /OC /E BDC ${words('On another layer', 60, 400)} EMC`,
        resources: `/Properties << /B ${both} /E ${either} >>`,
      };
    }),
  },
  {
    name: 'layer-of-comment',
    make: paged((pdf) => {
      const layer = pdf.add('<< /Type /OCG /Name (Draft) >>');
      off(pdf, layer);
      return annotation(
        `/Subtype /Text /OC ${layer} /Rect [500 700 520 720] /Contents ${text(HIDDEN)}`,
      )(pdf);
    }),
  },
];

/** A form with a signature. Nothing about it is real. */
export function signedPdf(packed = false, hides = false): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const signature = pdf.add(
    '<< /Type /Sig /Filter /Example /ByteRange [0 10 20 10] /Contents <00> >>',
  );
  const field = pdf.add(
    `<< /Type /Annot /Subtype /Widget /FT /Sig /T (sign) /V ${signature} /F 4 /Rect [0 0 0 0] >>`,
  );
  onePage(pdf, { content: hides ? `1 g ${secret}` : '', entries: `/Annots [${field}]` });
  pdf.catalogue.push(`/AcroForm << /SigFlags 3 /Fields [${field}] >>`);
  return build(pdf, packed);
}

interface PartCase {
  readonly name: string;
  /** Drawn by the page before and with the reused part, "/Fm Do". */
  readonly page: string;
  readonly part: string;
  /** What the part itself draws with "/In Do". */
  readonly inner?: string;
}
const footer = words('A footer that every page has', 60, 40);
const spaced = 'BT 4 Tc /F 14 Tf 60 500 Td (Wide) Tj ET';
const line = '60 60 m 200 60 l S';
/**
 * Reused parts that begin with settings of the page. The engine takes every part for one that begins
 * with the usual ones, and leaves out what would set them (docs/tools/inspect.md).
 */
export const partCases: readonly PartCase[] = [
  { name: 'set back before it', page: `${spaced} q 0 Tc /Fm Do Q`, part: footer },
  { name: 'set back inside it', page: `${spaced} /Fm Do`, part: `0 Tc ${footer}` },
  { name: 'kept in it', page: `${spaced} /Fm Do`, part: footer },
  { name: 'set just for it', page: 'q 3 Tc /Fm Do Q', part: footer },
  {
    name: 'drawn in two ways',
    page: `${spaced} q 0 Tc /Fm Do Q 0 -300 cm /Fm Do`,
    part: `1 0 0 1 0 300 cm ${footer}`,
  },
  {
    name: 'other settings of text',
    page: 'BT 50 Tz 5 Ts 9 Tw 1 Tr 20 TL /F 40 Tf 60 500 Td (Wide a) Tj ET 100 Tz 0 Ts 0 Tw 0 Tr /Fm Do',
    part: footer,
  },
  {
    name: 'space between lines',
    page: '20 TL /Fm Do',
    part: 'BT /F 12 Tf 60 90 Td (one) Tj T* (next) Tj ET',
  },
  { name: 'width of lines', page: `5 w 60 300 m 200 300 l S /Fm Do`, part: `1 w ${line}` },
  { name: 'width of lines, kept', page: '5 w 1 J /Fm Do', part: line },
  { name: 'in a part of it', page: `${spaced} 0 Tc /Fm Do`, part: '/In Do', inner: footer },
  {
    name: 'set by a part for its own',
    page: '/Fm Do',
    part: `BT 6 Tc /F 9 Tf 60 90 Td (mid) Tj ET 0 Tc /In Do`,
    inner: footer,
  },
];

/** White words, and a page that draws a reused part in one of these ways. */
export function partPdf({ page, part, inner }: PartCase): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const form = (content: string, images = '') =>
    pdf.add(
      `/Type /XObject /Subtype /Form /BBox [0 0 595 842] /Resources << /Font << /F ${pdf.font} >> /XObject << ${images} >> >>`,
      Buffer.from(content),
    );
  const own = form(part, inner === undefined ? '' : `/In ${form(inner)}`);
  onePage(pdf, { content: `1 g ${secret} 0 g ${page}`, images: `/Fm ${own}` });
  return pdf.build();
}

/**
 * White words between two lines of dots that everyone sees. The engine takes every letter whose line is touched,
 * and no spot is free. So there is no copy without the words, and one that keeps them.
 */
export function crossingPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const dots = '.'.repeat(32);
  onePage(pdf, {
    under: `1 g ${words(HIDDEN, 80, 600, 10)} 0 g`,
    content: `${words(dots, 60, 607)} ${words(dots, 60, 593)}`,
  });
  pdf.setInfo({ Author: 'Miriam Haddad', Trapped: 'False' });
  return pdf.build();
}

/** Nothing is hidden here, but it looks alike. */
export const innocentCases: readonly HiddenCase[] = [
  {
    // As in reports: an older chart lies under the new one, and says the same a little lower.
    name: 'older-copy-below',
    make: paged({
      content: `${words('Net global emissions', 60, 600)} 1 g 50 580 160 40 re f 0 g ${words('Net global emissions', 60, 605)}`,
    }),
  },
  { name: 'plain', make: paged({}) },
  {
    name: 'white-on-dark-bar',
    make: paged({ content: `0 g 50 590 150 25 re f 1 g ${words('Heading')}` }),
  },
  {
    name: 'text-on-coloured-box',
    make: paged({ content: `1 1 0 rg 50 590 150 25 re f 0 g ${words('Marked')}` }),
  },
  {
    name: 'light-grey-note',
    make: paged({ content: `0.75 g ${words('A small note', 60, 600, 8)}` }),
  },
  {
    name: 'two-letters-under-box',
    make: paged({ content: `${words('no')} 0 g 50 590 150 25 re f` }),
  },
  { name: 'text-over-the-edge', make: paged({ content: words('Over the edge', 550, 600) }) },
  {
    name: 'bold-by-printing-twice',
    make: paged({ content: `${words('Bold')} ${words('Bold', 60.3)}` }),
  },
  {
    name: 'scan-with-text-layer',
    make: paged((pdf) => ({
      under: 'q 595 0 0 842 0 0 cm /Im Do Q',
      content: `3 Tr ${words('Read by a scanner')} 0 Tr`,
      images: grey(pdf),
    })),
  },
  { name: 'layer-that-is-shown', make: layered('ON') },
];
