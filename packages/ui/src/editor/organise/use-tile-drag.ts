import { useEffect, useRef, useState } from 'preact/hooks';
import type { Gap } from './tile-layout.ts';

/** Movement of the pointer, in pixels, after which a press on a page becomes a drag. */
const DRAG_START = 6;
/** A finger trembles more than a mouse. */
const HOLD_SLACK = 10;
/** How long a finger rests on a page before it picks the page up, in milliseconds. */
const HOLD_TIME = 400;
/** So close to the top or the bottom, in pixels, the pages scroll, and so fast at most for each picture. */
const EDGE = 64;
const FASTEST = 18;

export interface Carried {
  /** By their numbers. */
  readonly pages: readonly number[];
  /** Undefined outside of the grid, where they would go back. */
  readonly gap: Gap | undefined;
  /** Where the pointer is, in the window. */
  readonly x: number;
  readonly y: number;
}

interface Started {
  readonly page: number;
  readonly x: number;
  readonly y: number;
  readonly stop: () => void;
}

interface Props {
  /** What scrolls. */
  readonly box: { readonly current: HTMLElement | null };
  /** The pages that go along with this one. */
  readonly withPage: (page: number) => readonly number[];
  readonly gapAt: (x: number, y: number) => Gap | undefined;
  readonly onDrop: (pages: readonly number[], gap: Gap) => void;
  readonly onCancel: () => void;
}

/**
 * Carries pages with a mouse or a pen that moves, or with a finger that rested on one first, since a finger that
 * moves at once scrolls.
 */
export function useTileDrag(props: Props) {
  const [carried, setCarried] = useState<Carried>();
  const now = useRef<Carried | undefined>(undefined);
  const latest = useRef(props);
  latest.current = props;
  const started = useRef<Started | undefined>(undefined);
  /** The click that the release of a drag ends in is none. */
  const wasCarried = useRef(false);

  const show = (next: Carried | undefined) => {
    now.current = next;
    setCarried(next);
  };
  const carry = (x: number, y: number) => {
    const { current: start } = started;
    if (start === undefined) return;
    const pages = now.current?.pages ?? latest.current.withPage(start.page);
    show({ pages, x, y, gap: latest.current.gapAt(x, y) });
  };
  const end = (isKept: boolean) => {
    const { current: last } = now;
    started.current?.stop();
    started.current = undefined;
    if (last === undefined) return;
    wasCarried.current = true;
    show(undefined);
    if (isKept && last.gap !== undefined) latest.current.onDrop(last.pages, last.gap);
    else latest.current.onCancel();
  };

  // Near an edge it scrolls for as long as the pointer stays there, and other gaps come under it.
  const isCarrying = carried !== undefined;
  useEffect(() => {
    if (!isCarrying) return undefined;
    let frame = requestAnimationFrame(function step() {
      const element = props.box.current;
      const { current: last } = now;
      if (element !== null && last !== undefined) {
        const before = element.scrollTop;
        element.scrollTop += pullOf(element.getBoundingClientRect(), last.y);
        if (element.scrollTop !== before) carry(last.x, last.y);
      }
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [isCarrying]);
  useEffect(
    () => () => {
      started.current?.stop();
    },
    [],
  );

  const onPointerDown = (event: PointerEvent, page: number) => {
    wasCarried.current = false;
    // A second finger does not take over.
    if (event.button !== 0 || started.current !== undefined) return;
    const { pointerId, clientX: x, clientY: y, pointerType } = event;
    const isFinger = pointerType === 'touch';
    const listening = new AbortController();
    const { signal } = listening;
    // The events of a finger stay with what it touched first, also when that is drawn no more.
    const touched = event.target as Element;
    const timer = isFinger
      ? setTimeout(() => {
          // Safari has none.
          if ('vibrate' in navigator) navigator.vibrate(10);
          carry(x, y);
        }, HOLD_TIME)
      : undefined;
    started.current = {
      ...{ page, x, y },
      stop: () => {
        clearTimeout(timer);
        listening.abort();
      },
    };
    const isOwn = (other: PointerEvent) => other.pointerId === pointerId;
    const isFar = (other: { readonly clientX: number; readonly clientY: number }, far: number) =>
      Math.hypot(other.clientX - x, other.clientY - y) > far;
    addEventListener(
      'pointermove',
      (moved) => {
        if (!isOwn(moved) || (isFinger && now.current === undefined && !isFar(moved, HOLD_SLACK)))
          return;
        // It scrolls.
        if (isFinger && now.current === undefined) end(false);
        else if (!isFinger && (now.current !== undefined || isFar(moved, DRAG_START)))
          carry(moved.clientX, moved.clientY);
      },
      { signal },
    );
    addEventListener(
      'pointerup',
      (up) => {
        // Let go of a finger that carries: see "touchend".
        if (isOwn(up) && !(isFinger && now.current !== undefined)) end(true);
      },
      { signal },
    );
    addEventListener(
      'pointercancel',
      (gone) => {
        // The browser may cancel the pointer of a finger once it moves, though nothing scrolls.
        if (isOwn(gone) && !(isFinger && now.current !== undefined)) end(false);
      },
      { signal },
    );
    addEventListener(
      'keydown',
      (key) => {
        if (key.key !== 'Escape' || now.current === undefined) return;
        key.preventDefault();
        key.stopPropagation();
        end(false);
      },
      { signal, capture: true },
    );
    if (!isFinger) return;
    touched.addEventListener(
      'touchmove',
      (moved) => {
        if (now.current === undefined) return;
        // It must not scroll at the same time.
        moved.preventDefault();
        const [touch] = (moved as TouchEvent).touches;
        if (touch !== undefined) carry(touch.clientX, touch.clientY);
      },
      { signal, passive: false },
    );
    touched.addEventListener(
      'touchend',
      (up) => {
        if (now.current === undefined) return;
        // No click follows.
        up.preventDefault();
        end(true);
      },
      { signal, passive: false },
    );
    touched.addEventListener(
      'touchcancel',
      () => {
        end(false);
      },
      { signal },
    );
  };
  return {
    carried,
    onPointerDown,
    /** Whether the click that comes now ended a drag. */
    endedDrag: () => {
      const was = wasCarried.current;
      wasCarried.current = false;
      return was;
    },
    /** A finger is on a page. Then the menu of the phone must not open. */
    isHeld: () => started.current !== undefined,
  };
}

/** How far to scroll for one picture, with the pointer at this height. */
export function pullOf(
  { top, bottom }: { readonly top: number; readonly bottom: number },
  y: number,
): number {
  const depth = y < top + EDGE ? y - (top + EDGE) : Math.max(y - (bottom - EDGE), 0);
  return Math.round(Math.min(Math.max(depth / EDGE, -1), 1) * FASTEST);
}
