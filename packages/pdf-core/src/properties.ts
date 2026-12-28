import type * as mupdf from 'mupdf';

/** What a document says about itself. Empty when it says nothing. */
export interface DocumentProperties {
  readonly title: string;
  readonly author: string;
  readonly subject: string;
  readonly keywords: string;
}

const KEYS = {
  title: 'Title',
  author: 'Author',
  subject: 'Subject',
  keywords: 'Keywords',
} as const;
const names = Object.keys(KEYS) as (keyof DocumentProperties)[];
/** The same in the XML part of a file. */
const XML = {
  title: 'dc:title',
  author: 'dc:creator',
  subject: 'dc:description',
  keywords: 'pdf:Keywords',
} as const;
/** More than anyone needs to read, and little enough to search. */
const MOST_XML = 1_000_000;

export function readProperties(document: mupdf.PDFDocument): DocumentProperties {
  const info = document.getTrailer().get('Info');
  const xml = xmlOf(document);
  const read = (name: keyof DocumentProperties) => {
    const value = info.isDictionary() ? info.get(KEYS[name]) : undefined;
    const text = value?.isString() === true ? value.asString() : '';
    return text.trim() === '' ? fromXml(xml, XML[name]) : text;
  };
  return {
    title: read('title'),
    author: read('author'),
    subject: read('subject'),
    keywords: read('keywords'),
  };
}

/**
 * Writes the properties, or removes everything the file says about itself. Either way the XML part
 * goes: it would still say the old things, and many programs believe it first.
 */
export function writeProperties(
  document: mupdf.PDFDocument,
  properties: DocumentProperties | 'remove',
): void {
  const trailer = trailerToChange(document);
  if (properties === 'remove') {
    forgetProperties(document);
    forgetPrivateNotes(document);
    return;
  }
  trailer.get('Root').delete('Metadata');
  let info = trailer.get('Info');
  if (!info.isDictionary()) {
    info = document.addObject({});
    trailer.put('Info', info);
  }
  for (const name of names) {
    const text = properties[name].trim();
    if (text === '') info.delete(KEYS[name]);
    else info.put(KEYS[name], document.newString(text));
  }
}

/**
 * The list at the end of a file that leads to everything else. Where a file has it compressed, the first
 * change of a document gives it a new one, and a change of the old one is lost without a word. So
 * something else is changed before, which stays as it is.
 */
export function trailerToChange(document: mupdf.PDFDocument): mupdf.PDFObject {
  const root = document.getTrailer().get('Root');
  root.put('Type', document.newName('Catalog'));
  return document.getTrailer();
}

type Note = 'Metadata' | 'LastModified' | 'PieceInfo';

export function forgetProperties(document: mupdf.PDFDocument): void {
  trailerToChange(document).delete('Info');
  forget(document, ['Metadata', 'LastModified']);
}

/** What programs keep in a file for themselves. */
export function forgetPrivateNotes(document: mupdf.PDFDocument): void {
  forget(document, ['PieceInfo']);
}

/** Pages and pictures can have an XML part of their own, and programs leave private notes. */
function forget(document: mupdf.PDFDocument, keys: readonly Note[]): void {
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    if (object.isDictionary()) forgetIn(object, keys);
  }
}

/** Also in lists that are written inside, such as what a drawing says about one of its parts. */
function forgetIn(list: mupdf.PDFObject, keys: readonly Note[]): void {
  if (list.isDictionary()) for (const key of keys) list.delete(key);
  const hasXml = keys.includes('Metadata');
  const inside: mupdf.PDFObject[] = [];
  const parts: string[] = [];
  list.forEach((value, key) => {
    if (!value.isIndirect()) {
      if (value.isDictionary() || value.isArray()) inside.push(value);
      // A drawing can name an XML part for one of its marks, without the word "Metadata".
    } else if (typeof key === 'string' && hasXml && value.get('Type').toString() === '/Metadata')
      parts.push(key);
  });
  for (const key of parts) list.put(key, {});
  for (const one of inside) forgetIn(one, keys);
}

function xmlOf(document: mupdf.PDFDocument): string {
  const part = document.getTrailer().get('Root', 'Metadata');
  if (!part.isStream()) return '';
  const bytes = part.readStream().asUint8Array().slice(0, MOST_XML);
  return new TextDecoder().decode(bytes);
}

/** The values between the tags of a name. Workers have no parser for XML. */
function fromXml(xml: string, name: string): string {
  const start = xml.indexOf(`<${name}`);
  const from = xml.indexOf('>', start) + 1;
  const end = xml.indexOf(`</${name}>`, from);
  if (start < 0 || from === 0 || end < 0) return '';
  const inside = xml.slice(from, end);
  const items = [...inside.matchAll(/<rdf:li[^>]*>([^<]*)<\/rdf:li>/g)].map(([, item]) => item);
  const values = items.length > 0 ? items : [inside.replace(/<[^>]*>/g, '')];
  // A title comes once in each language. Authors are several people.
  const wanted = name === 'dc:creator' ? values : values.slice(0, 1);
  return wanted.map((value) => plain(value ?? '').trim()).join(', ');
}

const ENTITIES: Readonly<Record<string, string>> = {
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  amp: '&',
};
const plain = (text: string) =>
  text.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|(\w+));/gi, (all, hex, decimal, name) => {
    if (name !== undefined) return ENTITIES[String(name)] ?? all;
    const code = hex === undefined ? Number(decimal) : Number.parseInt(String(hex), 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : '';
  });
