import type * as mupdf from 'mupdf';
import {
  BlocksReader,
  type DocumentBlocks,
  type PageParts,
  type ReadPage,
} from '@pdf-tools/reading';
import type { OnProgress } from '../engine.ts';
import { planRepair, writeTables } from '../repair-arabic/plan.ts';
import { writeTable } from '../repair-arabic/table.ts';
import type { KeepsLayout } from './layout.ts';
import { hasFields, pagePartsOf, type LayoutParts } from './page-parts.ts';
import { PictureStore } from './pictures.ts';
import { tagSource, type TagSource } from './tags.ts';

/** Looking for Arabic fonts to repair takes about this share of the work. */
const REPAIR = 0.3;

interface BlocksOptions {
  /** Without the tags of the file, to compare. */
  readonly usesTags?: boolean;
  /** What the blocks of a page are made from, as soon as it is read. */
  readonly onPage?: (page: number, parts: PageParts) => void;
  /** Takes the bytes of each picture as soon as it is drawn. In the document they are then empty. */
  readonly putAside?: (picture: number, bytes: Uint8Array) => void;
  /** Draws no picture, for whoever wants the text alone. Blocks then name pictures that nobody has. */
  readonly withoutPictures?: boolean;
  /** Pages whose text was read from their picture. It stands for everything that is on them. */
  readonly recognised?: ReadonlyMap<number, PageParts>;
  /**
   * Also how it looks: fonts, places, headers and footers, shades and lines ("PageLayout" and what it
   * names). The value is "keepsLayout" of layout.ts. Without it the document is as it always was.
   */
  readonly layout?: KeepsLayout;
}

/**
 * Headings, paragraphs, lists, tables and pictures of a PDF, for the writer of a Word file
 * (docs/tools/pdf-to-blocks.md). The Arabic of fonts whose tables are wrong is repaired first, in a copy in
 * memory that nobody gets.
 */
export function documentBlocks(
  mu: typeof mupdf,
  open: () => mupdf.PDFDocument,
  onProgress: OnProgress = () => undefined,
  options: BlocksOptions = {},
): DocumentBlocks {
  const reading = new BlocksReading(mu, open, options);
  try {
    reading.repair((share) => {
      onProgress(share * REPAIR);
    });
    while (reading.next < reading.count) {
      reading.step();
      onProgress(REPAIR + (reading.next / reading.count) * (1 - REPAIR));
    }
    return reading.end();
  } finally {
    reading.close();
  }
}

/** The same a page at a time, so that something else can be done in between. */
export class BlocksReading {
  /** This copy is repaired. It stays open until "close". */
  readonly document: mupdf.PDFDocument;
  readonly count: number;
  /** The first page that was not read yet. */
  next = 0;
  readonly #mu: typeof mupdf;
  readonly #options: BlocksOptions;
  readonly #reader: BlocksReader;
  readonly #layout: LayoutParts | undefined;
  readonly #pictures: PictureStore;
  #tags: TagSource | undefined;

  constructor(mu: typeof mupdf, open: () => mupdf.PDFDocument, options: BlocksOptions = {}) {
    this.#mu = mu;
    this.#options = options;
    this.#pictures = new PictureStore(mu, options.putAside);
    this.#reader = new BlocksReader(
      options.layout === undefined ? {} : { layout: options.layout.reader },
    );
    if (options.layout !== undefined) {
      const { reader, fontStore, drawingStore, asDrawn } = options.layout;
      this.#layout = {
        ...{ fonts: fontStore(), drawingsOn: reader.drawingsOn },
        asDrawn: (page) => asDrawn(mu, page),
        store: options.withoutPictures === true ? undefined : drawingStore(mu, this.#pictures),
      };
    }
    this.document = open();
    this.count = this.document.countPages();
  }

  /** Comes before the first page. In a long file with Arabic it takes seconds. */
  repair(onProgress: OnProgress): void {
    const { document } = this;
    const { fonts } = planRepair(this.#mu, document, onProgress);
    if (fonts.length > 0)
      writeTables(document, fonts, ({ after: table, size }) => writeTable(table, size));
    this.#tags = this.#options.usesTags === false ? undefined : tagSource(document);
  }

  step(): void {
    const page = this.document.loadPage(this.next);
    try {
      const pictures = this.#options.withoutPictures === true ? unseen : this.#pictures;
      const read = this.#options.recognised?.get(this.next);
      // Its fields are those of the page itself.
      const found =
        read === undefined
          ? pagePartsOf(page, pictures, this.#tags, this.#layout)
          : { ...read, hasFields: hasFields(page) };
      this.#options.onPage?.(this.next, found);
      this.#reader.add(found);
    } finally {
      page.destroy();
    }
    this.next++;
  }

  /** The pages that are read. Those before "next" follow as soon as the pages after them are known. */
  get read(): readonly ReadPage[] {
    return this.#reader.read;
  }

  end(): DocumentBlocks {
    return this.#reader.end(this.#pictures.pictures, this.#layout?.fonts.fonts);
  }

  close(): void {
    this.document.destroy();
  }
}

/** Only where a picture stands. */
const unseen = { add: () => 0 };
