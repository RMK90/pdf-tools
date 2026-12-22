import type * as mupdf from 'mupdf';

export type PdfObject = mupdf.PDFObject;
export type Pdf = mupdf.PDFDocument;

/** What changes while objects move into the merged file. */
export interface Rewriting {
  /** A target inside the document: a page, or the name of a destination. */
  readonly destination: (value: PdfObject) => PdfObject;
  /** The font and colour of form text, as a line of drawing operators. */
  readonly appearance: (value: string) => string;
  /** Whether a target inside the document is on a page of the source that was not copied. */
  readonly isLeftBehind: (value: PdfObject) => boolean;
}

/** Entries that point into parts of the source that are not copied. */
const LEFT_BEHIND = new Set(['StructParent', 'StructParents', 'SE']);
/** Following a reference to one of these would copy the whole source file. */
const FORBIDDEN = new Set(['Page', 'Pages', 'Catalog', 'StructElem', 'StructTreeRoot']);
/** Page entries that the engine leaves out but that matter for drawing and for the tab order. */
const PAGE_EXTRAS = ['Group', 'Tabs'];

/**
 * Copies objects from one source into the new file. The engine can copy an object with all it
 * refers to, but it knows nothing of pages that were copied before: a link would bring along its
 * whole document. So references are followed here, and pages are replaced by their copies.
 *
 * Only the pages asked for are copied. Whatever lives on the others, such as their annotations and
 * the widgets of form fields, is left behind, and so is anything that only leads there.
 */
export class Copier {
  readonly pageCount: number;
  readonly #target: Pdf;
  readonly #source: Pdf;
  readonly #map: mupdf.PDFGraftMap;
  readonly #rewrite: Rewriting;
  /** Copies by object number in the source. Entered before their content, since objects can loop. */
  readonly #copies = new Map<number, PdfObject>();
  /** Copied pages by their number in the source, in the order they were copied. */
  readonly #pages = new Map<number, PdfObject>();
  /** Annotations that only pages left behind have. Known once the annotations are copied. */
  #leftBehind = new Set<number>();
  /** Page numbers of the source by object number. Made when first needed. */
  #pageNumbers: Map<number, number> | undefined;

  constructor(target: Pdf, source: Pdf, rewrite: Rewriting) {
    this.#target = target;
    this.#source = source;
    this.#rewrite = rewrite;
    this.pageCount = source.countPages();
    // One map per source, so that fonts and images shared between its pages are copied once.
    this.#map = target.newGraftMap();
  }

  /** The copy of a page, or null for a page that was not copied. */
  page(index: number): PdfObject {
    return this.#pages.get(index) ?? this.#target.newNull();
  }

  /** Whether a page of the source, given by reference or by number, exists but was not copied. */
  isPageLeftBehind(page: PdfObject): boolean {
    if (page.isNumber()) {
      const index = page.asNumber();
      return (
        Number.isInteger(index) && index >= 0 && index < this.pageCount && !this.#pages.has(index)
      );
    }
    if (!page.isIndirect()) return false;
    this.#pageNumbers ??= new Map(
      Array.from({ length: this.pageCount }, (_, index) => [
        this.#source.findPage(index).asIndirect(),
        index,
      ]),
    );
    const index = this.#pageNumbers.get(page.asIndirect());
    return index !== undefined && !this.#pages.has(index);
  }

  /**
   * Whether a link or bookmark of the source led to a page that was not copied. One whose target
   * never existed is kept as it was, without a target.
   */
  leadsLeftBehind(item: PdfObject): boolean {
    const destination = item.get('Dest');
    if (!destination.isNull()) return this.#rewrite.isLeftBehind(destination);
    return nameOf(item.get('A', 'S')) === 'GoTo' && this.#rewrite.isLeftBehind(item.get('A', 'D'));
  }

  /** The first page copied from this source, or null. */
  firstPage(): PdfObject {
    const [first] = this.#pages.values();
    return first ?? this.#target.newNull();
  }

  /**
   * Adds a page at the end of the new file, with its boxes, rotation, content and resources.
   * "turn" is added to its rotation, in degrees clockwise.
   */
  copyPage(index: number, turn = 0): void {
    this.#map.graftPage(-1, this.#source, index);
    const original = this.#source.findPage(index);
    const copy = this.#target.findPage(this.#target.countPages() - 1);
    for (const key of PAGE_EXTRAS) {
      const value = original.get(key);
      if (!value.isNull() && copy.get(key).isNull()) copy.put(key, this.share(value));
    }
    if (turn % 360 !== 0) {
      const rotation = copy.get('Rotate');
      const before = rotation.isNumber() ? rotation.asNumber() : 0;
      copy.put('Rotate', this.#target.newInteger((((before + turn) % 360) + 360) % 360));
    }
    if (!this.#pages.has(index)) this.#pages.set(index, copy);
    if (!this.#copies.has(original.asIndirect())) this.#copies.set(original.asIndirect(), copy);
  }

  /**
   * Needs all pages to be copied, because links can lead forwards. A link that led to a page left
   * behind goes, since it would lead nowhere.
   */
  copyAnnotations(): void {
    this.#leftBehind = this.#annotationsLeftBehind();
    for (const [index, page] of this.#pages) {
      const annotations = this.#source.findPage(index).get('Annots');
      if (!annotations.isArray() || annotations.length === 0) continue;
      const copies = this.#target.newArray();
      annotations.forEach((annotation) => {
        const isLink = nameOf(annotation.get('Subtype')) === 'Link';
        if (isLink && this.leadsLeftBehind(annotation)) return;
        const copy = this.copy(annotation);
        if (!copy.isNull()) copies.push(copy);
      });
      page.put('Annots', copies);
    }
  }

  #annotationsLeftBehind(): Set<number> {
    const numbers = (index: number) => {
      const found: number[] = [];
      const annotations = this.#source.findPage(index).get('Annots');
      if (annotations.isArray()) {
        annotations.forEach((annotation) => {
          if (annotation.isIndirect()) found.push(annotation.asIndirect());
        });
      }
      return found;
    };
    const kept = new Set([...this.#pages.keys()].flatMap(numbers));
    const left = new Set<number>();
    for (let index = 0; index < this.pageCount; index++) {
      if (this.#pages.has(index)) continue;
      for (const number of numbers(index)) if (!kept.has(number)) left.add(number);
    }
    return left;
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
    if (this.#leftBehind.has(number)) return this.#target.newNull();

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
      else if (key === 'Kids' && item.isArray()) result = this.#copyKids(item);
      else if (key === 'DA' && item.isString()) {
        result = this.#target.newString(this.#rewrite.appearance(item.asString()));
      } else result = this.copy(item);
      if (!result.isNull()) copy.put(key, result);
    });
    return copy;
  }

  /** The parts of a form field. Widgets left behind go, and so do fields with no widget left. */
  #copyKids(kids: PdfObject): PdfObject {
    const copy = this.#target.newArray();
    kids.forEach((kid) => {
      const kidCopy = this.copy(kid);
      if (!kidCopy.isNull() && !lostAllWidgets(kid, kidCopy)) copy.push(kidCopy);
    });
    return copy;
  }

  destroy(): void {
    this.#map.destroy();
  }
}

/** A field that had parts, all of them on pages left behind. */
export function lostAllWidgets(field: PdfObject, copy: PdfObject): boolean {
  const before = field.get('Kids');
  const after = copy.get('Kids');
  return before.isArray() && before.length > 0 && after.isArray() && after.length === 0;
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
