import type { SheetLayout } from '@pdf-tools/ui/id-photo.tsx';

export interface SheetPhoto {
  /** A JPG. It goes into the file as it is. */
  readonly bytes: Uint8Array;
  /** In pixels. */
  readonly width: number;
  readonly height: number;
}

const POINTS_PER_MM = 72 / 25.4;
const points = (millimetres: number) => (millimetres * POINTS_PER_MM).toFixed(3);

/**
 * One page with the same photo many times, each in its millimetres, and a hairline around it to cut
 * along. Five objects, so that this needs no PDF engine, which the tools for pictures never load.
 */
export function sheetPdf(
  photo: SheetPhoto,
  { width, height }: { readonly width: number; readonly height: number },
  { page, places }: SheetLayout,
): Uint8Array<ArrayBuffer> {
  const drawn = places.map(({ x, y }) => {
    // A PDF counts from the lower edge.
    const at = `${points(x)} ${points(page.height - y - height)}`;
    const size = `${points(width)} ${points(height)}`;
    return [
      `q ${points(width)} 0 0 ${points(height)} ${at} cm /P Do Q`,
      `0.6 G 0.25 w ${at} ${size} re S`,
    ].join('\n');
  });
  const content = drawn.join('\n');
  const text = new TextEncoder();
  const objects: (readonly (string | Uint8Array)[])[] = [
    ['<< /Type /Catalog /Pages 2 0 R >>'],
    ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${points(page.width)} ${points(page.height)}] ` +
        '/Resources << /XObject << /P 4 0 R >> >> /Contents 5 0 R >>',
    ],
    [
      `<< /Type /XObject /Subtype /Image /Width ${String(photo.width)} /Height ${String(photo.height)} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${String(photo.bytes.length)} >>\nstream\n`,
      photo.bytes,
      '\nendstream',
    ],
    [`<< /Length ${String(content.length)} >>\nstream\n${content}\nendstream`],
  ];

  const parts: Uint8Array[] = [];
  let at = 0;
  const add = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? text.encode(part) : part;
    parts.push(bytes);
    at += bytes.length;
  };
  add('%PDF-1.4\n');
  // Says to every program on the way that this is no text.
  add(Uint8Array.of(0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a));
  const offsets = objects.map((object, index) => {
    const offset = at;
    add(`${String(index + 1)} 0 obj\n`);
    object.forEach(add);
    add('\nendobj\n');
    return offset;
  });
  const start = at;
  const count = String(objects.length + 1);
  add(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (const offset of offsets) add(`${String(offset).padStart(10, '0')} 00000 n \n`);
  add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${String(start)}\n%%EOF\n`);

  const file = new Uint8Array(at);
  let to = 0;
  for (const part of parts) {
    file.set(part, to);
    to += part.length;
  }
  return file;
}
