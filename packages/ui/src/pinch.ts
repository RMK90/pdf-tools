import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { Spot } from './viewer-zoom.ts';

/** One of the fingers on the screen. */
export interface Finger extends Spot {
  readonly id: number;
}

/**
 * Things on a page that fingers can take hold of. Fingers on the view are asked for here first, so that two of them
 * make a thing larger when they are on it, and the page when they are beside it (docs/tools/signing.md, "Handling").
 */
export interface FingerHold {
  readonly layer: () => HTMLElement | null;
  /** Whether these fingers, one or two, take hold of a thing. The target is that of the last one. */
  readonly takes: (fingers: readonly Finger[], target: Element) => boolean;
  /**
   * A finger came or went. The thing goes on from where it is now. False if it gives up, and two fingers are for the
   * page from then on.
   */
  readonly goOn: (fingers: readonly Finger[]) => boolean;
  /** Whether the thing has moved, and the browser must not. */
  readonly move: (fingers: readonly Finger[]) => boolean;
  readonly letGo: (isKept: boolean) => void;
}
const holds = new Set<FingerHold>();
export function registerHold(hold: FingerHold): () => void {
  holds.add(hold);
  return () => holds.delete(hold);
}

/** Pens that touch the screen now. The hand that holds one rests beside it, and means nothing. */
const pens = new Set<number>();
export const isPenDown = (): boolean => pens.size > 0;
let isWatched = false;
function watchPens(): void {
  if (isWatched) return;
  isWatched = true;
  const on = (name: string, act: (id: number) => void) => {
    document.addEventListener(
      name,
      (event) => {
        const { pointerType, pointerId } = event as PointerEvent;
        if (pointerType === 'pen') act(pointerId);
      },
      { capture: true },
    );
  };
  on('pointerdown', (id) => {
    pens.add(id);
    for (const hold of holds) hold.letGo(false);
  });
  for (const name of ['pointerup', 'pointercancel']) {
    on(name, (id) => pens.delete(id));
  }
}

/**
 * Two fingers change the size and carry the page along, or a wheel with Ctrl, which is also how a touchpad reports a pinch. Without a size
 * to change, fingers still take hold of the things on the page.
 */
export function usePinch(
  scroller: RefObject<HTMLElement | null>,
  size: { readonly zoom: number; readonly zoomTo: (zoom: number, place: Spot) => void },
): void {
  const latest = useRef(size);
  latest.current = size;
  useEffect(() => {
    const element = scroller.current;
    if (element === null) return undefined;
    watchPens();
    /** The thing that the fingers are on. */
    let held: FingerHold | undefined;
    let pinch: { readonly apart: number; readonly zoom: number } | undefined;
    /** Where the middle between them was when the page was last put there. */
    let shown: { x: number; y: number } | undefined;
    /** What the last frame has not shown yet. A screen reports fingers more often than it draws. */
    let next: { readonly zoom: number; readonly middle: Spot } | undefined;
    let frame = 0;
    const show = () => {
      frame = 0;
      if (next === undefined) return;
      const { zoom, middle } = next;
      next = undefined;
      const by = shown && { x: shown.x - middle.x, y: shown.y - middle.y };
      shown = { ...middle };
      if (by !== undefined) {
        const { scrollLeft, scrollTop } = element;
        element.scrollLeft += by.x;
        element.scrollTop += by.y;
        // A browser scrolls by whole pixels of the screen. What it leaves out goes into the next step, or the page
        // would fall behind the fingers. Much more than that is the end of the pages.
        const [x, y] = [
          by.x - (element.scrollLeft - scrollLeft),
          by.y - (element.scrollTop - scrollTop),
        ];
        if (Math.abs(x) < 1) shown.x += x;
        if (Math.abs(y) < 1) shown.y += y;
      }
      latest.current.zoomTo(zoom, middle);
    };
    const fingersOf = ({ touches }: TouchEvent): Finger[] =>
      Array.from(touches)
        .filter(({ target }) => element.contains(target as Node))
        .map(({ identifier, clientX, clientY }) => ({ id: identifier, x: clientX, y: clientY }));
    const between = ([first, second]: readonly Finger[]) =>
      first === undefined || second === undefined
        ? undefined
        : {
            apart: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)),
            middle: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
          };
    const onStart = (event: TouchEvent) => {
      if (isPenDown()) return;
      const fingers = fingersOf(event);
      if (held?.goOn(fingers) === true) return;
      const wasHeld = held !== undefined;
      held = undefined;
      const target = event.target as Element;
      if (pinch === undefined && !wasHeld && fingers.length <= 2) {
        held = [...holds].find((one) => {
          const layer = one.layer();
          return layer !== null && element.contains(layer) && one.takes(fingers, target);
        });
      }
      if (held?.goOn(fingers) === true) return;
      const two = between(fingers);
      shown = two?.middle;
      pinch = two && { apart: two.apart, zoom: latest.current.zoom };
    };
    const onMove = (event: TouchEvent) => {
      if (isPenDown()) {
        if (event.cancelable) event.preventDefault();
        return;
      }
      const fingers = fingersOf(event);
      if (held !== undefined) {
        if (held.move(fingers) && event.cancelable) event.preventDefault();
        return;
      }
      const two = between(fingers);
      if (two === undefined || pinch === undefined) return;
      if (event.cancelable) event.preventDefault();
      next = { zoom: (pinch.zoom * two.apart) / pinch.apart, middle: two.middle };
      frame ||= requestAnimationFrame(show);
    };
    const onEnd = (event: TouchEvent) => {
      const fingers = fingersOf(event);
      if (held !== undefined) {
        if (fingers.length > 0) held.goOn(fingers);
        else {
          held.letGo(event.type === 'touchend');
          held = undefined;
        }
        return;
      }
      // Of three fingers, two go on.
      const two = between(fingers);
      pinch = two && pinch && { apart: two.apart, zoom: next?.zoom ?? latest.current.zoom };
      // The middle between other fingers is elsewhere, and the page does not jump there.
      show();
      shown = two?.middle;
    };
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const zoom = latest.current.zoom * Math.exp(-event.deltaY / 300);
      latest.current.zoomTo(zoom, { x: event.clientX, y: event.clientY });
    };
    element.addEventListener('touchstart', onStart, { passive: true });
    element.addEventListener('touchmove', onMove, { passive: false });
    element.addEventListener('touchend', onEnd);
    element.addEventListener('touchcancel', onEnd);
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener('touchstart', onStart);
      element.removeEventListener('touchmove', onMove);
      element.removeEventListener('touchend', onEnd);
      element.removeEventListener('touchcancel', onEnd);
      element.removeEventListener('wheel', onWheel);
    };
  }, []);
}
