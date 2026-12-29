import type * as mupdf from 'mupdf';
import { readBlocks, type DocumentBlocks, type PageParts } from '@pdf-tools/reading';
import type { OnProgress } from '../engine.ts';
import { planRepair, writeTables } from '../repair-arabic/plan.ts';
import { writeTable } from '../repair-arabic/table.ts';
import { pagePartsOf } from './page-parts.ts';
import { PictureStore } from './pictures.ts';
import { tagSource } from './tags.ts';

/** Looking for Arabic fonts to repair takes about this share of the work. */
const REPAIR = 0.3;

/**
 * Headings, paragraphs, lists, tables and pictures of a PDF, for the writer of a Word file
 * (docs/tools/pdf-to-blocks.md). The Arabic of fonts whose tables are wrong is repaired first, in a copy in
 * memory that nobody gets.
 */
export function documentBlocks(
  mu: typeof mupdf,
  open: () => mupdf.PDFDocument,
  onProgress: OnProgress = () => undefined,
  {
    usesTags = true,
  }: { /** Without the tags of the file, to compare. */ readonly usesTags?: boolean } = {},
): DocumentBlocks {
  const document = open();
  try {
    const { fonts } = planRepair(mu, document, (share) => {
      onProgress(share * REPAIR);
    });
    if (fonts.length > 0)
      writeTables(document, fonts, ({ after: table, size }) => writeTable(table, size));
    const pictures = new PictureStore(mu);
    const tags = usesTags ? tagSource(document) : undefined;
    const count = document.countPages();
    function* parts(): Generator<PageParts> {
      for (let at = 0; at < count; at++) {
        const page = document.loadPage(at);
        try {
          yield pagePartsOf(page, pictures, tags);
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
