import { linesOf, type Line, type RowGroup } from './lines.ts';

/**
 * Groups of letters that are read at the end, all at once, because the lines of a page decide together
 * about their brackets.
 */
export class Later {
  readonly #groups: RowGroup[] = [];
  #lines: Line[][] = [];

  /** The lines of these groups, once "read" was called. */
  add(groups: readonly RowGroup[]): () => Line[][] {
    const from = this.#groups.length;
    this.#groups.push(...groups);
    return () => this.#lines.slice(from, from + groups.length);
  }

  read(): void {
    this.#lines = linesOf(this.#groups);
  }
}
