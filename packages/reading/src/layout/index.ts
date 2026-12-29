/**
 * Headings, paragraphs, lists, tables and pictures out of the letters of a page and their places. How, and
 * what it cannot do: docs/tools/pdf-to-blocks.md.
 */
import type { DocumentBlocks, Picture } from '../blocks.ts';
import { documentOf } from './document.ts';
import { loosePage, uprightPage, type LoosePage, type UprightPage } from './page.ts';
import type { PageParts } from './parts.ts';

export { partsOfRecognised, withDots } from './recognised.ts';
export type { PageParts, PlacedPicture, StyledLetter, Tag, TagChild } from './parts.ts';

/** Headers and footers come again on the next page, or on the one after it, in files with two kinds of them. */
const NEAR = 2;

/** The pages of one file, in order. Only a few of them are kept at a time. */
export function readBlocks(
  pages: Iterable<PageParts>,
  pictures: ReadonlyMap<number, Picture>,
): DocumentBlocks {
  const loose: LoosePage[] = [];
  const window: UprightPage[] = [];
  const finish = () => {
    const at = loose.length;
    const page = window.find((_, nth) => first + nth === at);
    if (page === undefined) return;
    const near = window.filter((own) => own !== page).map(({ edgeLines }) => edgeLines);
    loose.push(loosePage(page, at, near));
  };
  let first = 0;
  for (const parts of pages) {
    window.push(uprightPage(parts));
    if (first + window.length - loose.length > NEAR) finish();
    if (window.length > NEAR * 2) {
      window.shift();
      first++;
    }
  }
  while (loose.length < first + window.length) finish();
  return documentOf(loose, pictures);
}
