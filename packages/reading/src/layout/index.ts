/**
 * Headings, paragraphs, lists, tables and pictures out of the letters of a page and their places. How, and
 * what it cannot do: docs/tools/pdf-to-blocks.md.
 */
import type { Block, DocumentBlocks, FontFacts, PageNote, Picture, Table } from '../blocks.ts';
import { documentOf } from './document.ts';
import { loosePage, uprightPage, type LoosePage, type UprightPage } from './page.ts';
import type { PageParts } from './parts.ts';
import type { LayoutReader } from './layout-reader.ts';

export { partsOfRecognised, withDots } from './recognised.ts';
export type {
  LetterLook,
  PageParts,
  PlacedDrawing,
  PlacedPicture,
  Shape,
  StyledLetter,
  Tag,
  TagChild,
} from './parts.ts';

/** Headers and footers come again on the next page, or on the one after it, in files with two kinds of them. */
const NEAR = 2;

export interface ReaderOptions {
  /**
   * "layoutReader", for whoever also wants to know how it looks ("PageLayout"). The letters need to say it
   * then, and the pages their shapes.
   */
  readonly layout?: LayoutReader;
}

/** The pages of one file, in order. Only a few of them are kept at a time. */
export function readBlocks(
  pages: Iterable<PageParts>,
  pictures: ReadonlyMap<number, Picture>,
  options: ReaderOptions & { readonly fonts?: ReadonlyMap<number, FontFacts> } = {},
): DocumentBlocks {
  const reader = new BlocksReader(options);
  for (const parts of pages) reader.add(parts);
  return reader.end(pictures, options.fonts);
}

/** The same, a page at a time, for whoever wants to do something else in between. */
export class BlocksReader {
  readonly #loose: LoosePage[] = [];
  readonly #window: UprightPage[] = [];
  /** The number of the first page in the window. */
  #first = 0;
  readonly #layout: LayoutReader | undefined;

  constructor({ layout }: ReaderOptions = {}) {
    this.#layout = layout;
  }

  /** The next page. It is read once those after it are known. */
  add(parts: PageParts): void {
    this.#window.push(uprightPage(parts, this.#layout));
    if (this.#first + this.#window.length - this.#loose.length > NEAR) this.#finish();
    if (this.#window.length > NEAR * 2) {
      this.#window.shift();
      this.#first++;
    }
  }

  /** Reads what is left. Its answer is the whole document. */
  end(
    pictures: ReadonlyMap<number, Picture>,
    fonts?: ReadonlyMap<number, FontFacts>,
  ): DocumentBlocks {
    while (this.#loose.length < this.#first + this.#window.length) this.#finish();
    const document = documentOf(this.#loose, pictures);
    return this.#layout?.withLayout(document, this.#loose, fonts) ?? document;
  }

  /** What is known of the pages that were read so far: their tables, and what to tell a person. */
  get read(): readonly ReadPage[] {
    return this.#loose;
  }

  #finish(): void {
    const at = this.#loose.length;
    const page = this.#window[at - this.#first];
    if (page === undefined) return;
    const near = this.#window.filter((own) => own !== page);
    this.#loose.push(loosePage(page, at, near));
  }
}

/** A page whose headings and lists are not known yet. Its tables are. */
export interface ReadPage {
  readonly notes: readonly PageNote[];
  readonly sections: readonly {
    readonly blocks: readonly (
      Table | { readonly kind: Exclude<Block['kind'], 'table'> | 'item' }
    )[];
  }[];
}
