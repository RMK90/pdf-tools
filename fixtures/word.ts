import { blocksPdf } from './blocks.ts';
import { brokenArabicPdf, brokenKind, opened } from './broken-arabic.ts';
import { PdfBuilder } from './builder.ts';
import { scannedPdf } from './images.ts';

/**
 * What each page of "wordPdf" has, counted from 0: two pages as a report has them, then one of each thing
 * that a Word file cannot take (docs/tools/pdf-to-word.md).
 */
export const wordPages = { table: 2, form: 3, scan: 4, unreadable: 5 } as const;

/** "more" are files whose first page comes after these. */
export function wordPdf({
  isArabic = false,
  more = [],
}: {
  readonly isArabic?: boolean;
  readonly more?: readonly Uint8Array[];
} = {}): Uint8Array<ArrayBuffer> {
  const document = opened(blocksPdf({ isArabic, isTagged: false }));
  try {
    for (const file of [
      looseTablePdf(),
      formPagePdf(),
      scannedPdf(1),
      brokenArabicPdf(brokenKind('no-table-nothing')),
      ...more,
    ])
      document.graftPage(-1, opened(file), 0);
    // A page that is taken over comes without its fields.
    const field = document.addObject({ F: 4, Rect: [150, 700, 350, 720] });
    for (const [key, name] of [
      ['Type', 'Annot'],
      ['Subtype', 'Widget'],
      ['FT', 'Tx'],
    ] as const)
      field.put(key, document.newName(name));
    field.put('T', document.newString('name'));
    field.put('DA', document.newString('/Helv 11 Tf 0 g'));
    document.findPage(wordPages.form).put('Annots', [field]);
    document
      .getTrailer()
      .get('Root')
      .put('AcroForm', { Fields: [field] });
    return new Uint8Array(document.saveToBuffer('garbage').asUint8Array());
  } finally {
    document.destroy();
  }
}

/** A table without a line and without figures, whose cells only stand under each other. It becomes text. */
function looseTablePdf(): Uint8Array {
  const rows = [
    ['Day', 'Room', 'Who comes'],
    ['Monday', 'Reading room', 'Schools'],
    ['Tuesday', 'Garden room', 'Parents'],
    ['Thursday', 'Reading room', 'Students'],
    ['Friday', 'Hall', 'Everyone'],
  ];
  const shows = rows.flatMap((cells, row) =>
    cells.map(
      (cell, at) =>
        `BT /F 11 Tf ${String(60 + at * 170)} ${String(700 - row * 18)} Td (${cell}) Tj ET`,
    ),
  );
  const pdf = new PdfBuilder();
  pdf.addPage({
    text: ['The rooms were open in all of these months, and this is who came on which day.'],
    content: shows.join('\n'),
  });
  return pdf.build();
}

function formPagePdf(): Uint8Array {
  const pdf = new PdfBuilder();
  pdf.addPage({
    text: ['Ask for a card of the library with this page, and leave it at the desk.', 'Your name:'],
  });
  return pdf.build();
}
