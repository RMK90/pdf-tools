import type * as mupdf from 'mupdf';
import { readBlocks, type DocumentBlocks, type PageParts } from '@pdf-tools/reading';
import type { OnProgress } from '../engine.ts';
import { planRepair, writeTables } from '../repair-arabic/plan.ts';
import { writeTable } from '../repair-arabic/table.ts';
import { hasFields, pagePartsOf } from './page-parts.ts';
import { PictureStore } from './pictures.ts';
import { tagSource } from './tags.ts';

/** Looking for Arabic fonts to repair takes about this share of the work. */
const REPAIR = 0.3;

interface BlocksOptions {
  /** Without the tags of the file, to compare. */
  readonly usesTags?: boolean;
  /** What the blocks of a page are made from, as soon as it is read. */
  readonly onPage?: (page: number, parts: PageParts) => void;
  /** Takes the bytes of each picture as soon as it is drawn. In the document they are then empty. */
  readonly putAside?: (picture: number, bytes: Uint8Array) => void;
  /** Pages whose text was read from their picture. It stands for everything that is on them. */
  readonly recognised?: ReadonlyMap<number, PageParts>;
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
  { usesTags = true, onPage, putAside, recognised }: BlocksOptions = {},
): DocumentBlocks {
  const document = open();
  try {
    const { fonts } = planRepair(mu, document, (share) => {
      onProgress(share * REPAIR);
    });
    if (fonts.length > 0)
      writeTables(document, fonts, ({ after: table, size }) => writeTable(table, size));
    const pictures = new PictureStore(mu, putAside);
    const tags = usesTags ? tagSource(document) : undefined;
    const count = document.countPages();
    function* parts(): Generator<PageParts> {
      for (let at = 0; at < count; at++) {
        const page = document.loadPage(at);
        try {
          const read = recognised?.get(at);
          const found =
            read === undefined
              ? pagePartsOf(page, pictures, tags)
              : { ...read, hasFields: hasFields(page) };
          onPage?.(at, found);
          yield found;
        } finally {
          page.destroy();
        }
        onProgress(REPAIR + ((at + 1) / count) * (1 - REPAIR));
      }
    }
    return readBlocks(parts(), pictures.pictures);
  } finally {
    document.destroy();
  }
}
