import { closeSync, openSync, writeSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

export interface PdfOptions {
  /** Mixed pages carry text and, when a size is given, an image. */
  readonly kind: 'text' | 'images' | 'mixed';
  readonly pages: number;
  /** Target file size. Reached with image data, so it has no effect on text-only files. */
  readonly bytes?: number;
  /** Printed on every page, to tell files apart after a merge. */
  readonly label?: string;
}

const IMAGE_WIDTH = 1000;

/** Makes a synthetic PDF, piece by piece so that large files need little memory. */
export function* generatePdf(options: PdfOptions): Generator<Uint8Array> {
  const { kind, pages, bytes = 0, label = 'File' } = options;
  const writer = new PdfWriter();
  yield writer.start();

  const font = 3;
  yield writer.object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  const kids = Array.from({ length: pages }, (_, index) => `${String(4 + index * 3)} 0 R`);
  yield writer.object(2, `<< /Type /Pages /Count ${String(pages)} /Kids [${kids.join(' ')}] >>`);
  yield writer.object(font, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');

  for (let page = 0; page < pages; page++) {
    const id = 4 + page * 3;
    const remaining = bytes - writer.length;
    const share = Math.max(0, Math.floor(remaining / (pages - page)) - 1200);
    const hasImage = kind !== 'text' && share > 0;
    const draw = hasImage ? 'q 500 0 0 300 50 60 cm /Im Do Q\n' : '';
    const words = kind === 'images' ? '' : pageText(label, page + 1);

    yield writer.object(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${String(id + 1)} 0 R ` +
        `/Resources << /Font << /F ${String(font)} 0 R >> /XObject << /Im ${String(id + 2)} 0 R >> >> >>`,
    );
    yield writer.stream(id + 1, '', Buffer.from(draw + words));
    yield* image(writer, id + 2, hasImage ? share : 0, page);
  }
  yield writer.end();
}

/** Grey noise does not compress, so the size on disk is close to the number of pixels. */
function* image(writer: PdfWriter, id: number, bytes: number, seed: number): Generator<Uint8Array> {
  const height = Math.max(1, Math.round(bytes / IMAGE_WIDTH));
  const data = deflateSync(noise(IMAGE_WIDTH * height, seed + 1), { level: 1 });
  yield writer.stream(
    id,
    `/Type /XObject /Subtype /Image /Width ${String(IMAGE_WIDTH)} /Height ${String(height)} ` +
      '/ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode ',
    data,
  );
}

function pageText(label: string, page: number): string {
  const lines = Array.from(
    { length: 25 },
    (_, line) => `(${label} page ${String(page)} line ${String(line + 1)}: synthetic text) Tj T*`,
  );
  return `BT /F 11 Tf 14 TL 50 740 Td ${lines.join('\n')} ET`;
}

/** A small deterministic generator (xorshift). Not for anything that needs real randomness. */
function noise(length: number, seed: number): Uint8Array {
  const words = new Uint32Array(Math.ceil(length / 4));
  let state = Math.imul(seed, 0x9e3779b1) || 1;
  for (let index = 0; index < words.length; index++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    words[index] = state;
  }
  return new Uint8Array(words.buffer, 0, length);
}

/** Writes objects in number order and keeps their offsets for the cross-reference table. */
export class PdfWriter {
  length = 0;
  readonly #offsets: number[] = [];

  start(): Uint8Array {
    return this.#count(Buffer.from('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n', 'latin1'));
  }

  object(id: number, body: string): Uint8Array {
    this.#register(id);
    return this.#count(Buffer.from(`${String(id)} 0 obj\n${body}\nendobj\n`, 'latin1'));
  }

  stream(id: number, dictionary: string, data: Uint8Array): Uint8Array {
    this.#register(id);
    const head = `${String(id)} 0 obj\n<< ${dictionary}/Length ${String(data.length)} >>\nstream\n`;
    return this.#count(
      Buffer.concat([Buffer.from(head), data, Buffer.from('\nendstream\nendobj\n')]),
    );
  }

  /** The extra entries go into the trailer, next to its size and root. */
  end(extra = ''): Uint8Array {
    const start = this.length;
    const size = String(this.#offsets.length + 1);
    const entries = this.#offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`);
    return this.#count(
      Buffer.from(
        `xref\n0 ${size}\n0000000000 65535 f \n${entries.join('')}` +
          `trailer\n<< /Size ${size} /Root 1 0 R ${extra}>>\nstartxref\n${String(start)}\n%%EOF\n`,
      ),
    );
  }

  #register(id: number): void {
    if (id !== this.#offsets.length + 1) throw new Error(`Object ${String(id)} is out of order`);
    this.#offsets.push(this.length);
  }

  #count(chunk: Uint8Array): Uint8Array {
    this.length += chunk.length;
    return chunk;
  }
}

export function collect(chunks: Iterable<Uint8Array>): Uint8Array<ArrayBuffer> {
  return new Uint8Array(Buffer.concat([...chunks]));
}

export function writeFile(path: string, chunks: Iterable<Uint8Array>): void {
  const file = openSync(path, 'w');
  try {
    for (const chunk of chunks) {
      for (let done = 0; done < chunk.length;) done += writeSync(file, chunk, done);
    }
  } finally {
    closeSync(file);
  }
}
