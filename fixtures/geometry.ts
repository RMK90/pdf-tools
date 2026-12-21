import { PdfBuilder } from './builder.ts';

const A4 = [0, 0, 595, 842];

const pages: readonly (readonly [name: string, mediaBox: readonly number[], entries?: string])[] = [
  ['A4', A4],
  ['Letter, landscape', [0, 0, 792, 612]],
  ['A5', [0, 0, 420, 595]],
  ['A4, turned by 90', A4, '/Rotate 90'],
  ['A4, turned by 180', A4, '/Rotate 180'],
  ['A4, turned by 270', A4, '/Rotate 270'],
  ['Cropped', A4, '/CropBox [40 540 240 840]'],
  // Allowed, and a common cause of content that ends up in the wrong place.
  ['Origin outside the corner', [-100, -200, 200, 200]],
];

/** Pages of different sizes, rotations and boxes. */
export function geometryPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  for (const [name, mediaBox, entries = ''] of pages) {
    pdf.addPage({ text: [name], mediaBox, entries });
  }
  return pdf.build();
}
