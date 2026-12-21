import type * as mupdf from 'mupdf';

export type PdfObject = mupdf.PDFObject;
export type Pdf = mupdf.PDFDocument;

/** What changes while objects move into the merged file. */
export interface Rewriting {
  /** A target inside the document: a page, or the name of a destination. */
  readonly destination: (value: PdfObject) => PdfObject;
  /** The font and colour of form text, as a line of drawing operators. */
  readonly appearance: (value: string) => string;
}

/** Entries that point into parts of the source that are not copied. */
const LEFT_BEHIND = new Set(['StructParent', 'StructParents', 'SE']);
/** Following a reference to one of these would copy the whole source file. */
const FORBIDDEN = new Set(['Page', 'Pages', 'Catalog', 'StructElem', 'StructTreeRoot']);
/** Page entries that the engine leaves out but that matter for drawing and for the tab order. */
const PAGE_EXTRAS = ['Group', 'Tabs'];

/**
 * Copies objects from one source into the merged file. The engine can copy an object with all it
 * refers to, but it knows nothing of pages that were copied before: a link would bring along its
 * whole document. So references are followed here, and pages are replaced by their copies.
 */
export class Copier {
  readonly pageCount: number;
  readonly #target: Pdf;
  readonly #source: Pdf;
  readonly #map: mupdf.PDFGraftMap;
  readonly #rewrite: Rewriting;
  /** Copies by object number in the source. Entered before their content, since objects can loop. */
  readonly #copies = new Map<number, PdfObject>();
  readonly #pages: PdfObject[] = [];

  constructor(target: Pdf, source: Pdf, rewrite: Rewriting) {
    this.#target = target;
    this.#source = source;
    this.#rewrite = rewrite;
    this.pageCount = source.countPages();
    // One map per source, so that fonts and images shared between its pages are copied once.
    this.#map = target.newGraftMap();
  }

  /** The copied page, or null for a number that the source does not have. */
  page(index: number): PdfObject {
    return this.#pages[index] ?? this.#target.newNull();
  }

  /** Copies all pages with their boxes, rotation, content and resources. */
  copyPages(onPage: () => void): void {
    const offset = this.#target.countPages();
    for (let index = 0; index < this.pageCount; index++) {
      this.#map.graftPage(-1, this.#source, index);
      const original = this.#source.findPage(index);
      const copy = this.#target.findPage(offset + index);
      for (const key of PAGE_EXTRAS) {
        const value = original.get(key);
        if (!value.isNull() && copy.get(key).isNull()) copy.put(key, this.share(value));
      }
      this.#pages.push(copy);
      if (!this.#copies.has(original.asIndirect())) this.#copies.set(original.asIndirect(), copy);
      onPage();
    }
  }

  /** Needs all pages to be copied, because links can lead forwards. */
  copyAnnotations(): void {
    for (const [index, page] of this.#pages.entries()) {
      const annotations = this.#source.findPage(index).get('Annots');
      if (!annotations.isArray() || annotations.length === 0) continue;
      page.put('Annots', this.#copyArray(annotations));
    }
  }

  /** For objects that cannot refer to a page, such as fonts. Shares them with the page content. */
  share(value: PdfObject): PdfObject {
    return this.#map.graftObject(value);
  }

  copy(value: PdfObject): PdfObject {
    if (!value.isIndirect()) return this.#copyDirect(value);

    const number = value.asIndirect();
    const known = this.#copies.get(number);
    if (known !== undefined) return known;

    if (value.isStream() || isLayer(value)) {
      const shared = this.share(value);
      this.#copies.set(number, shared);
      return shared;
    }
    if (!value.isDictionary() && !value.isArray()) return this.#copyDirect(value);
    if (value.isDictionary() && FORBIDDEN.has(nameOf(value.get('Type')))) {
      return this.#target.newNull();
    }
    const copy = this.#target.createObject();
    this.#copies.set(number, copy);
    copy.writeObject(this.#copyDirect(value));
    return copy;
  }

  #copyDirect(value: PdfObject): PdfObject {
    if (value.isArray()) return this.#copyArray(value);
    if (value.isDictionary()) return this.#copyDictionary(value);
    // Numbers, names, strings and the like refer to nothing.
    return this.share(value.isIndirect() ? value.resolve() : value);
  }

  #copyArray(value: PdfObject): PdfObject {
    const copy = this.#target.newArray();
    value.forEach((item) => {
      copy.push(this.copy(item));
    });
    return copy;
  }

  #copyDictionary(value: PdfObject): PdfObject {
    const copy = this.#target.newDictionary();
    const isGoTo = nameOf(value.get('S')) === 'GoTo';
    const isSignature = nameOf(value.get('FT')) === 'Sig';
    value.forEach((item, name) => {
      const key = String(name);
      if (LEFT_BEHIND.has(key)) return;
      // A signature vouches for the exact bytes of the source, so it cannot stay valid.
      if (isSignature && key === 'V') return;

      let result: PdfObject;
      if (key === 'Dest' || (isGoTo && key === 'D')) result = this.#rewrite.destination(item);
      else if (key === 'DA' && item.isString()) {
        result = this.#target.newString(this.#rewrite.appearance(item.asString()));
      } else result = this.copy(item);
      if (!result.isNull()) copy.put(key, result);
    });
    return copy;
  }

  destroy(): void {
    this.#map.destroy();
  }
}

export function nameOf(value: PdfObject): string {
  return value.isName() ? value.asName() : '';
}

/** Page content refers to layers too, so both must end up with the same copy. */
function isLayer(value: PdfObject): boolean {
  return value.isDictionary() && ['OCG', 'OCMD'].includes(nameOf(value.get('Type')));
}

export const catalogueOf = (pdf: Pdf): PdfObject => pdf.getTrailer().get('Root');

/**
 * Walks a name tree or number tree. "entries" is the key of the pairs in its leaves. Damaged files
 * can contain loops, so no node is visited twice.
 */
export function forEachInTree(
  node: PdfObject,
  entries: 'Names' | 'Nums',
  visit: (key: PdfObject, value: PdfObject) => void,
  seen = new Set<number>(),
): void {
  if (!node.isDictionary()) return;
  if (node.isIndirect()) {
    if (seen.has(node.asIndirect())) return;
    seen.add(node.asIndirect());
  }
  const pairs = node.get(entries);
  if (pairs.isArray()) {
    for (let at = 0; at + 1 < pairs.length; at += 2) visit(pairs.get(at), pairs.get(at + 1));
  }
  const kids = node.get('Kids');
  if (kids.isArray()) {
    kids.forEach((kid) => {
      forEachInTree(kid, entries, visit, seen);
    });
  }
}
