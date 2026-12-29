import type { Box } from '@pdf-tools/reading';
import type { Grey } from './picture.ts';

/**
 * How much of the print lies outside of all words that were read, from 0 to 1. The engine is as sure of
 * what it read on a page of which it left out most as on any other, so this is what tells such a page
 * (docs/studies/ocr.md, "What the engine does not say").
 *
 * "even" is the page as it was drawn, with even light. The boxes of the words are in its dots, on the
 * page turned back by "slant", in degrees.
 */
export function unreadShare(
  { width, height, dots }: Grey,
  { dpi, slant, boxes }: { dpi: number; slant: number; boxes: readonly Box[] },
): number {
  const side = Math.max(4, Math.round(dpi / 12));
  const [across, down] = [Math.floor(width / side), Math.floor(height / side)];
  const isRead = new Uint8Array(across * down);
  for (const [left, top, right, bottom] of boxes) {
    const lastRow = Math.min(down, bottom / side);
    const lastColumn = Math.min(across, right / side);
    for (let row = Math.max(0, Math.floor(top / side)); row < lastRow; row++)
      for (let column = Math.max(0, Math.floor(left / side)); column < lastColumn; column++)
        isRead[row * across + column] = 1;
  }

  const angle = (slant * Math.PI) / 180;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  /** Whether a word covers the middle of a square, once the page is level. */
  const isCovered = (row: number, column: number) => {
    const [x, y] = [(column + 0.5) * side - width / 2, (row + 0.5) * side - height / 2];
    const levelColumn = Math.floor((x * cos + y * sin + width / 2) / side);
    const levelRow = Math.floor((y * cos - x * sin + height / 2) / side);
    if (levelRow < 0 || levelColumn < 0 || levelRow >= down || levelColumn >= across) return false;
    return isRead[levelRow * across + levelColumn] === 1;
  };
  let [print, left] = [0, 0];
  for (let row = 0; row < down; row++) {
    for (let column = 0; column < across; column++) {
      let dark = 0;
      for (let y = row * side; y < (row + 1) * side; y++)
        for (let at = y * width + column * side; at < y * width + (column + 1) * side; at++)
          if ((dots[at] ?? 255) < 140) dark++;
      // Less is a speck, more is a picture or the edge of a photo.
      const share = dark / (side * side);
      if (share < 0.08 || share > 0.6) continue;
      print++;
      if (!isCovered(row, column)) left++;
    }
  }
  return print === 0 ? 0 : left / print;
}
