import type { Frame } from '@playwright/test';

/** The room between two lines of a result, in pixels, is never more than this. */
export const MOST_GAP = 30;

/**
 * The widest empty place between the lines of text in there, one below the other. Only the letters count:
 * a box that is stretched is empty all the same.
 */
export const widestGap = (frame: Frame, selector: string): Promise<number> =>
  frame.locator(selector).evaluate((root) => {
    const lines: DOMRect[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      lines.push(...[...range.getClientRects()].filter(({ height }) => height > 0));
    }
    lines.sort((one, other) => one.top - other.top);
    let [widest, end] = [0, lines[0]?.bottom ?? 0];
    for (const { top, bottom } of lines) {
      widest = Math.max(widest, top - end);
      end = Math.max(end, bottom);
    }
    return widest;
  });
