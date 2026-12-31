import type { TextFonts } from '../../../packages/pdf-core/src/text/fonts.ts';
import { shapeText } from '../../../packages/pdf-core/src/text/shape.ts';
import { A4, type Mark } from './pages.ts';
import { COLUMNS, type Sample } from './samples.ts';

/**
 * Second way: blocks that our own code puts on pages. Every text is set by "shapeText", which our tools
 * use today and which breaks its lines. What is new is the room between blocks, the table and the pages.
 */
const MARGIN = 56;
const SIZE = 11;
const PADDING = 4;
const WIDTH = A4[0] - 2 * MARGIN;
const BOTTOM = A4[1] - MARGIN - 24;

export function setByBlocks(sample: Sample, fonts: TextFonts): Mark[][] {
  const { direction, from, to, title, before, head = [], rows = [], after } = sample;
  const pages: Mark[][] = [[]];
  let y = MARGIN;
  const isRtl = direction === 'rtl';
  const shape = (text: string, width: number, bold = false, size = SIZE) =>
    shapeText(fonts, text, { size, direction, align: 'start', maxWidth: width, bold });
  const add = (...marks: readonly Mark[]) => pages.at(-1)?.push(...marks);
  const turnPage = () => {
    pages.push([]);
    y = MARGIN;
  };

  /** A paragraph goes on to the next page line by line, with at least two lines on either side. */
  const text = (words: string, room: number, bold = false, size = SIZE) => {
    const shaped = shape(words, WIDTH, bold, size);
    const pitch = shaped.height / shaped.lines.length;
    let done = 0;
    while (done < shaped.lines.length) {
      const left = shaped.lines.length - done;
      let fits = Math.min(left, Math.floor((BOTTOM - y) / pitch));
      if (left - fits === 1) fits--;
      if (fits < Math.min(2, left)) {
        turnPage();
        continue;
      }
      const [first, end] = [done, done + fits];
      const height = fits * pitch;
      const lift = shaped.height - (first * pitch + height);
      add({
        shaped: {
          ...shaped,
          height,
          glyphs: shaped.glyphs
            .filter(({ line }) => line >= first && line < end)
            .map((glyph) => ({ ...glyph, y: glyph.y - lift })),
        },
        size,
        x: isRtl ? MARGIN + WIDTH - shaped.width : MARGIN,
        y,
      });
      y += height;
      done = end;
      if (done < shaped.lines.length) turnPage();
    }
    y += room;
  };

  const row = (cells: readonly string[], isHead: boolean) => {
    const shapedCells = cells.map((words, at) =>
      shape(words, (COLUMNS[at] ?? 0) * WIDTH - 2 * PADDING, isHead),
    );
    const height = Math.max(...shapedCells.map((cell) => cell.height)) + 2 * PADDING;
    // A row stays whole, and the head comes again on every page.
    if (!isHead && y + height > BOTTOM) {
      turnPage();
      row(head, true);
    }
    if (isHead) add({ box: [MARGIN, y, WIDTH, height], grey: 0.88 });
    let across = 0;
    for (const [at, cell] of shapedCells.entries()) {
      const width = (COLUMNS[at] ?? 0) * WIDTH;
      const start = across + PADDING;
      // Numbers stand at the end of their column, words at the start.
      const inset = at >= 2 ? width - 2 * PADDING - cell.width : 0;
      const x = isRtl ? MARGIN + WIDTH - start - inset - cell.width : MARGIN + start + inset;
      add({ shaped: cell, size: SIZE, x, y: y + PADDING });
      across += width;
    }
    y += height;
    add({ box: [MARGIN, y - 0.25, WIDTH, 0.5], grey: 0.6 });
  };

  text(from.join('\n'), 16, true);
  text(to.join('\n'), 20);
  text(title, 8, true, 16);
  for (const words of before) text(words, 8);
  if (rows.length > 0) {
    row(head, true);
    for (const cells of rows) row(cells, false);
    y += 16;
  }
  for (const words of after) text(words, 8);

  // The number of pages is known only now, as it is in "page-numbers".
  for (const [at, marks] of pages.entries()) {
    const words = isRtl
      ? `صفحة ${String(at + 1)} من ${String(pages.length)}`
      : `Page ${String(at + 1)} of ${String(pages.length)}`;
    const shaped = shape(words, WIDTH, false, 9);
    marks.push({ shaped, size: 9, x: (A4[0] - shaped.width) / 2, y: A4[1] - MARGIN });
  }
  return pages;
}
