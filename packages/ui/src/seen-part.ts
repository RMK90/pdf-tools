import type { PageShape } from './pages.ts';
import type { Box } from './placement.ts';

/** The part of the open page that is in view, in points of the page as it is seen. */
export function seenPart(root: Element | null | undefined, page: PageShape): Box | undefined {
  const [view, stage] = ['.stage-scroller', '.stage'].map((name) =>
    root?.querySelector(name)?.getBoundingClientRect(),
  );
  if (!view || !stage || stage.width === 0 || stage.height === 0) return undefined;
  const [left, top] = [Math.max(view.left, stage.left), Math.max(view.top, stage.top)];
  const width = Math.min(view.right, stage.right) - left;
  const height = Math.min(view.bottom, stage.bottom) - top;
  if (width <= 0 || height <= 0) return undefined;
  const scale = page.width / stage.width;
  return {
    x: (left - stage.left) * scale,
    y: (top - stage.top) * scale,
    width: width * scale,
    height: height * scale,
  };
}
