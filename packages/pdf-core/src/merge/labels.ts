import { catalogueOf, forEachInTree, type Copier, type Pdf, type PdfObject } from './copier.ts';

/** Page labels, such as "iv" or "A-3". Each file keeps its own. */
export class PageLabels {
  readonly #target: Pdf;
  readonly #ranges: [start: number, label: PdfObject][] = [];
  #hasLabels = false;

  constructor(target: Pdf) {
    this.#target = target;
  }

  /** "offset" is the number of pages before this file. */
  add(source: Pdf, copier: Copier, offset: number): void {
    const found = new Map<number, PdfObject>();
    forEachInTree(catalogueOf(source).get('PageLabels'), 'Nums', (key, value) => {
      if (!key.isNumber() || !value.isDictionary()) return;
      const start = key.asNumber();
      if (start >= 0 && start < copier.pageCount) found.set(start, copier.copy(value));
    });
    if (found.size > 0) this.#hasLabels = true;
    // Without a label of its own, the first page would go on counting from the file before it.
    if (!found.has(0) && copier.pageCount > 0) {
      const decimal = this.#target.newDictionary();
      decimal.put('S', this.#target.newName('D'));
      found.set(0, decimal);
    }
    for (const [start, label] of [...found].sort(([a], [b]) => a - b)) {
      this.#ranges.push([offset + start, label]);
    }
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
