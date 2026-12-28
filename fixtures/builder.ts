import { deflateSync } from 'node:zlib';
import { collect, PdfWriter } from './pdf.ts';

/** A reference to an object, as it is written in a file: "4 0 R". */
export type Ref = string;

export interface PageOptions {
  /** Lines of Latin text, from the top of the page down. */
  readonly text?: readonly string[];
  /** Drawing operators, placed before the text. */
  readonly content?: string;
  readonly mediaBox?: readonly number[];
  /** Entries of the page's XObject resources. */
  readonly images?: string;
  /** Anything else for the page dictionary. */
  readonly entries?: string;
}

/** Encrypts the strings and streams of a document while it is written. */
export interface Encryption {
  readonly id: string;
  readonly dictionary: string;
  readonly encrypt: (object: number, data: Uint8Array) => Uint8Array;
}

interface StoredObject {
  body: string;
  data?: Uint8Array;
}

const CATALOGUE = '1 0 R';
const PAGES = '2 0 R';

/**
 * Writes small PDF files from hand-written objects. It shares no code with the engine under test,
 * so a fixture says what the format says and not what the engine makes of it.
 */
export class PdfBuilder {
  /** Entries for the document catalogue. */
  readonly catalogue: string[] = [];
  readonly font: Ref;
  readonly #pages: Ref[] = [];
  readonly #objects: StoredObject[] = [];
  #info = '';

  constructor() {
    this.add('');
    this.add('');
    this.font = this.add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  }

  /** With data the object is a stream, and the body holds the entries of its dictionary. */
  add(body: string, data?: Uint8Array): Ref {
    this.#objects.push(data === undefined ? { body } : { body, data });
    return `${String(this.#objects.length)} 0 R`;
  }

  /** Fills an object that was added empty, for objects that refer to each other. */
  set(ref: Ref, body: string): void {
    const object = this.#objects[parseInt(ref, 10) - 1];
    if (object === undefined) throw new Error(`There is no object ${ref}`);
    object.body = body;
  }

  addPage(options: PageOptions = {}): Ref {
    const { text = [], content = '', mediaBox = [0, 0, 595, 842], images = '' } = options;
    const [left = 0, , , top = 0] = mediaBox;
    const lines = text.map((line) => `(${line}) Tj T*`).join('\n');
    const words = `BT /F 11 Tf 14 TL ${String(left + 50)} ${String(top - 60)} Td ${lines} ET`;
    const contents = this.add('', Buffer.from(`${content}\n${words}`, 'latin1'));
    const page = this.add(
      `<< /Type /Page /Parent ${PAGES} /MediaBox [${mediaBox.join(' ')}] /Contents ${contents} ` +
        `/Resources << /Font << /F ${this.font} >> /XObject << ${images} >> >> ${options.entries ?? ''} >>`,
    );
    this.#pages.push(page);
    return page;
  }

  /** For pages written by hand with "add" and "set", whose parent is "2 0 R". */
  setPages(pages: readonly Ref[]): void {
    this.#pages.push(...pages);
  }

  /** For example: { Title: 'Report', CreationDate: 'D:20200102030405Z' }. */
  setInfo(info: Readonly<Record<string, string>>): void {
    const entries = Object.entries(info).map(([key, value]) => `/${key} ${text(value)}`);
    this.#info = this.add(`<< ${entries.join(' ')} >>`);
  }

  build(encryption?: Encryption): Uint8Array<ArrayBuffer> {
    this.set(CATALOGUE, `<< /Type /Catalog /Pages ${PAGES} ${this.catalogue.join(' ')} >>`);
    this.set(
      PAGES,
      `<< /Type /Pages /Count ${String(this.#pages.length)} /Kids [${this.#pages.join(' ')}] >>`,
    );
    return collect(this.#write(encryption));
  }

  /** The same document with every object that may be there in a compressed object stream (PDF 1.5). */
  buildPacked(): Uint8Array<ArrayBuffer> {
    this.build();
    return packObjects(
      this.#objects.map((object, at) => ({ id: at + 1, ...object })),
      this.#info && `/Info ${this.#info}`,
    );
  }

  *#write(encryption: Encryption | undefined): Generator<Uint8Array> {
    const writer = new PdfWriter();
    yield writer.start();
    for (const [index, { body, data }] of this.#objects.entries()) {
      const id = index + 1;
      const encrypt = (bytes: Uint8Array) => encryption?.encrypt(id, bytes) ?? bytes;
      const written = body.replaceAll(/<([0-9A-F]+)>/g, (_, hex: string) =>
        hexString(encrypt(Buffer.from(hex, 'hex'))),
      );
      if (data === undefined) yield writer.object(id, written);
      else yield writer.stream(id, `${written} `, encrypt(data));
    }
    const info = this.#info && `/Info ${this.#info} `;
    if (encryption === undefined) {
      yield writer.end(info);
    } else {
      const { id, dictionary } = encryption;
      // The dictionary itself is never encrypted, so it stands in the trailer.
      yield writer.end(`${info}/ID [<${id}> <${id}>] /Encrypt ${dictionary} `);
    }
  }
}

export interface NumberedObject {
  readonly id: number;
  readonly body: string;
  readonly data?: Uint8Array;
}

/**
 * A file, or with "before" an update of one, whose objects without data stand in one compressed
 * object stream, with a compressed table of places.
 */
export function packObjects(
  objects: readonly NumberedObject[],
  trailer = '',
  before?: { readonly file: Uint8Array; readonly size: number },
): Uint8Array<ArrayBuffer> {
  const start = before?.file ?? Buffer.from('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n', 'latin1');
  const chunks: Uint8Array[] = [start];
  let length = start.length;
  const places = new Map<number, readonly [kind: number, place: number, index: number]>();
  const write = (id: number, dictionary: string, data: Uint8Array) => {
    places.set(id, [1, length, 0]);
    const isPacked = dictionary.includes('/Filter');
    const bytes = isPacked ? data : deflateSync(data);
    const filter = isPacked ? '' : '/Filter /FlateDecode ';
    const head = `${String(id)} 0 obj\n<< ${dictionary} ${filter}/Length ${String(bytes.length)} >>\nstream\n`;
    const chunk = Buffer.concat([
      Buffer.from(head, 'latin1'),
      bytes,
      Buffer.from('\nendstream\nendobj\n'),
    ]);
    chunks.push(chunk);
    length += chunk.length;
  };
  const plain = objects.filter(({ data }) => data === undefined);
  for (const { id, body, data } of objects) if (data !== undefined) write(id, body, data);

  const holder = Math.max(before?.size ?? 0, ...objects.map(({ id }) => id + 1));
  let offset = 0;
  const heads = plain.map(({ id, body }, index) => {
    places.set(id, [2, holder, index]);
    const head = `${String(id)} ${String(offset)}`;
    offset += Buffer.byteLength(body, 'latin1') + 1;
    return head;
  });
  const first = `${heads.join(' ')}\n`;
  write(
    holder,
    `/Type /ObjStm /N ${String(plain.length)} /First ${String(first.length)}`,
    Buffer.from(`${first}${plain.map(({ body }) => `${body}\n`).join('')}`, 'latin1'),
  );

  const [table, at] = [holder + 1, length];
  places.set(table, [1, at, 0]);
  const ids = [...places.keys()].sort((a, b) => a - b);
  const rows = ids.flatMap((id) => {
    const [kind = 0, place = 0, index = 0] = places.get(id) ?? [];
    return [kind, place >>> 24, place >>> 16, place >>> 8, place, index >>> 8, index].map(
      (v) => v & 255,
    );
  });
  const previous =
    before === undefined
      ? ''
      : `/Prev ${/startxref\s+(\d+)\s+%%EOF\s*$/.exec(Buffer.from(before.file).toString('latin1'))?.[1] ?? ''}`;
  write(
    table,
    `/Type /XRef /Size ${String(table + 1)} /W [1 4 2] /Index [${ids.map((id) => `${String(id)} 1`).join(' ')}] /Root 1 0 R ${trailer} ${previous}`,
    Uint8Array.from(rows),
  );
  chunks.push(Buffer.from(`startxref\n${String(at)}\n%%EOF\n`));
  return collect(chunks);
}

/** A text string. Written as hexadecimal, so nothing in it needs escaping. */
export function text(value: string): string {
  return hexString(Buffer.from(`\uFEFF${value}`, 'utf16le').swap16());
}

export function hexString(bytes: Uint8Array): string {
  return `<${Buffer.from(bytes).toString('hex').toUpperCase()}>`;
}
