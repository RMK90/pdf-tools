import { edgeSpeed } from './placed-geometry.ts';
import { coveredIn } from './scroll-box.ts';
import type { Spot } from './viewer-zoom.ts';

/** What scrolls the pages around a layer that lies on one of them. */
export const scrollerAround = (layer: HTMLElement | null): HTMLElement | null =>
  layer?.closest<HTMLElement>('.stage-scroller') ?? null;

/**
 * While something is held near the edge of the view, the view goes on. Called once for each picture, with the
 * seconds since the last one. Says whether it has to be called again, although the hand rests.
 */
export function scrollAtEdge(
  scroller: HTMLElement | null,
  began: Spot,
  now: Spot,
  passed: number,
): boolean {
  if (scroller === null) return false;
  const { left, top, right, bottom } = scroller.getBoundingClientRect();
  const covered = coveredIn(scroller);
  const down = edgeSpeed(now.y, began.y, top + covered.start, bottom - covered.end);
  const across = edgeSpeed(now.x, began.x, left, right);
  const { scrollLeft, scrollTop } = scroller;
  const canScroll =
    (down < 0 && scrollTop > 0) ||
    (down > 0 && scrollTop < scroller.scrollHeight - scroller.clientHeight - 1) ||
    (across < 0 && scrollLeft > 0) ||
    (across > 0 && scrollLeft < scroller.scrollWidth - scroller.clientWidth - 1);
  if (!canScroll) return false;
  // Whole pixels, since some browsers forget the rest of one.
  const whole = (speed: number) => Math.sign(speed) * Math.ceil(Math.abs(speed) * passed);
  if (down !== 0) scroller.scrollTop += whole(down);
  if (across !== 0) scroller.scrollLeft += whole(across);
  return true;
}
