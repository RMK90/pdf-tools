import type { PageShape } from './pages.ts';
import { overlap, type Box } from './placement.ts';

/**
 * The part of the open page that is in view, in points of the page as it is seen. Of a cropped page it is
 * only what stays, and all of that when none of it is in view.
 */
export function seenPart(root: Element | null | undefined, page: PageShape): Box | undefined {
  const [view, stage] = ['.stage-scroller', '.stage'].map((name) =>
    root?.querySelector(name)?.getBoundingClientRect(),
  );
  if (!view || !stage || stage.width === 0 || stage.height === 0) return undefined;
  const [left, top] = [Math.max(view.left, stage.left), Math.max(view.top, stage.top)];
  const width = Math.min(view.right, stage.right) - left;
  const height = Math.min(view.bottom, stage.bottom) - top;
  const scale = page.width / stage.width;
  const inView = {
    x: (left - stage.left) * scale,
    y: (top - stage.top) * scale,
    width: width * scale,
    height: height * scale,
  };
  const isInView = width > 0 && height > 0;
  const cover = root?.querySelector<HTMLElement>('.stage [data-cropped]')?.dataset['cropped'];
  if (cover === undefined) return isInView ? inView : undefined;
  return partThatStays(isInView ? inView : undefined, cover, page);
}

/** @param shares Left, top, width and height of what stays of a cropped page, as shares of it. */
export function partThatStays(inView: Box | undefined, shares: string, page: PageShape): Box {
  const [left = 0, top = 0, wide = 1, high = 1] = shares.split(' ').map(Number);
  const kept = {
    ...{ x: left * page.width, y: top * page.height },
    ...{ width: wide * page.width, height: high * page.height },
  };
  if (inView === undefined || !overlap(inView, kept)) return kept;
  const [x, y] = [Math.max(inView.x, kept.x), Math.max(inView.y, kept.y)];
  return {
    ...{ x, y },
    width: Math.min(inView.x + inView.width, kept.x + kept.width) - x,
    height: Math.min(inView.y + inView.height, kept.y + kept.height) - y,
  };
}
