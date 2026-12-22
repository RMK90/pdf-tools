import { catalogueOf, forEachInTree, type Copier, type Pdf, type PdfObject } from './copier.ts';

/** The labels of a source: where each range starts, and how it counts. */
type Ranges = readonly (readonly [start: number, label: PdfObject])[];

/**
 * Page labels, such as "iv" or "A-3". Each page keeps the label it had in its own file, wherever it
 * ends up. A new range starts wherever the pages stop following each other.
 */
export class PageLabels {
  readonly #target: Pdf;
  readonly #sources = new Map<number, Ranges>();
  readonly #ranges: [start: number, label: PdfObject][] = [];
  #hasLabels = false;
  #last: { source: number; page: number; range: number } | undefined;

  constructor(target: Pdf) {
    this.#target = target;
  }

  /** Reads the labels of one source, once its pages are copied. */
  read(index: number, source: Pdf, copier: Copier): void {
    const found = new Map<number, PdfObject>();
    forEachInTree(catalogueOf(source).get('PageLabels'), 'Nums', (key, value) => {
      if (!key.isNumber() || !value.isDictionary()) return;
      const start = key.asNumber();
      if (start >= 0 && start < copier.pageCount) found.set(start, copier.copy(value));
    });
    if (found.size > 0) this.#hasLabels = true;
    // Without a label of its own, the first page would go on counting from the pages before it.
    if (!found.has(0) && copier.pageCount > 0) {
      const decimal = this.#target.newDictionary();
      decimal.put('S', this.#target.newName('D'));
      found.set(0, decimal);
    }
    this.#sources.set(
      index,
      [...found].sort(([a], [b]) => a - b),
    );
  }

  /** Page "page" of source "source" is page "at" of the new file. Called in the order of pages. */
  place(source: number, page: number, at: number): void {
    const ranges = this.#sources.get(source) ?? [];
    const range = ranges.findLastIndex(([start]) => start <= page);
    const [start, label] = ranges[range] ?? [0, undefined];
    const last = this.#last;
    this.#last = { source, page, range };
    if (label === undefined) return;
    const follows = last?.source === source && last.page === page - 1 && last.range === range;
    if (follows) return;
    this.#ranges.push([at, page === start ? label : this.#from(label, page - start)]);
  }

  /** The same kind of label, counting on from where the range was. */
  #from(label: PdfObject, skipped: number): PdfObject {
    const copy = this.#target.newDictionary();
    label.forEach((value, key) => {
      copy.put(String(key), value);
    });
    const first = label.get('St');
    copy.put('St', this.#target.newInteger((first.isNumber() ? first.asNumber() : 1) + skipped));
    return copy;
  }

  finish(): void {
    if (!this.#hasLabels) return;
    const pairs = this.#target.newArray();
    for (const [start, label] of this.#ranges) {
      pairs.push(this.#target.newInteger(start));
      pairs.push(label);
    }
    const labels = this.#target.newDictionary();
    labels.put('Nums', pairs);
    catalogueOf(this.#target).put('PageLabels', labels);
  }
}
