import { PdfBuilder } from './builder.ts';

export const damageKinds = [
  'truncated',
  'truncated-in-dictionary',
  'broken-xref',
  'missing-trailer',
  'garbage-prefix',
] as const;
export type Damage = (typeof damageKinds)[number];

/** A correct file, broken in one way that real files are often broken. */
export function damage(kind: Damage): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  for (const page of [1, 2, 3]) pdf.addPage({ text: [`Damaged page ${String(page)}`] });
  const file = Buffer.from(pdf.build()).toString('latin1');

  const damaged = {
    // Inside page content, as after most interrupted downloads: the last page is lost.
    truncated: () => file.slice(0, file.lastIndexOf(') Tj')),
    // The same, but at a point from which the engine cannot recover.
    'truncated-in-dictionary': () => file.slice(0, file.lastIndexOf('/Type /Page')),
    // As after a transfer in text mode: every offset is wrong.
    'broken-xref': () => file.replaceAll(/\d{10}(?= 00000 n)/g, '0000000007'),
    'missing-trailer': () => file.slice(0, file.lastIndexOf('trailer')),
    'garbage-prefix': () => `HTTP/1.1 200 OK\r\nContent-Type: application/pdf\r\n\r\n${file}`,
  }[kind]();
  return new Uint8Array(Buffer.from(damaged, 'latin1'));
}
