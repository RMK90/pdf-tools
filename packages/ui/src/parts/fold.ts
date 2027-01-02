import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Place } from './common.ts';
import { shownIn } from './place.ts';

interface Wish {
  /** The row whose children with `data-fold` can go. */
  readonly row: Place;
  /** One for each of them: what it is and what it says. Measured again when that changes. */
  readonly keys: readonly string[];
  /** Those that never go. */
  readonly kept: readonly boolean[];
  /** How wide the row may be now, in pixels. */
  readonly roomOf: () => number;
  /** Of the button that holds the rest. */
  readonly more: number;
  /** That button is there in any case. */
  readonly hasMore?: boolean | undefined;
}

/**
 * Which things of a row are shown. All are drawn once, to measure them, before anything is seen. Then the last ones
 * go as long as the row is wider than its room, and come back when there is room again.
 */
export function useFold({
  row,
  keys,
  kept,
  roomOf,
  more,
  hasMore = false,
}: Wish): readonly boolean[] {
  const key = keys.join('\n');
  const [fold, setFold] = useState<{ key: string; shown: readonly boolean[] }>();
  const measured = useRef<{ key: string; widths: number[]; gap: number; rest: number }>(undefined);
  const isMeasuring = measured.current?.key !== key;
  useLayoutEffect(() => {
    const own = row.current;
    if (own === null) return undefined;
    if (measured.current?.key !== key) {
      const parts = Array.from(own.querySelectorAll<HTMLElement>(':scope > [data-fold]'));
      const widths = parts.map((part) => {
        const { marginLeft, marginRight } = getComputedStyle(part);
        return part.offsetWidth + parseFloat(marginLeft) + parseFloat(marginRight);
      });
      const gap = parseFloat(getComputedStyle(own).columnGap) || 0;
      // What else stands in the row, with its gaps and its padding.
      const { paddingLeft, paddingRight, borderLeftWidth, borderRightWidth } =
        getComputedStyle(own);
      const others = Array.from(own.children).filter(
        (child): child is HTMLElement =>
          child instanceof HTMLElement &&
          child.dataset.fold === undefined &&
          child.dataset.foldMore === undefined &&
          getComputedStyle(child).position !== 'absolute',
      );
      const rest =
        [paddingLeft, paddingRight, borderLeftWidth, borderRightWidth].reduce(
          (sum, width) => sum + (parseFloat(width) || 0),
          0,
        ) + others.reduce((sum, { offsetWidth }) => sum + offsetWidth + gap, 0);
      measured.current = { key, widths, gap, rest };
    }
    const put = () => {
      const { widths, gap, rest } = measured.current ?? { widths: [], gap: 0, rest: 0 };
      const room = roomOf() - rest;
      const shown = hasMore
        ? shownIn(widths, kept, { room: room - gap - more, gap, more: -gap })
        : shownIn(widths, kept, { room, gap, more });
      setFold((now) =>
        now?.key === key && now.shown.every((one, at) => one === shown[at]) ? now : { key, shown },
      );
    };
    put();
    window.addEventListener('resize', put);
    const observer = new ResizeObserver(put);
    if (own.parentElement !== null) observer.observe(own.parentElement);
    return () => {
      window.removeEventListener('resize', put);
      observer.disconnect();
    };
  }, [key]);
  return isMeasuring || fold?.key !== key ? keys.map(() => true) : fold.shown;
}
