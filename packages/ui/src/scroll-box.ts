import { useLayoutEffect, useRef } from 'preact/hooks';

/**
 * Long lists draw only their rows in view. Which box scrolls them is for the styles to say: the box
 * of the list itself, the panel around it, or else the page, so that never one scrolls in another.
 */
export function scrollerOf(box: HTMLElement): HTMLElement {
  for (let at: HTMLElement | null = box; at !== null; at = at.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
  }
  return pageOf(box);
}

const pageOf = ({ ownerDocument }: HTMLElement): HTMLElement => ownerDocument.documentElement;

/** How far down in what scrolls the box begins. */
const startIn = (scroller: HTMLElement, box: HTMLElement): number => {
  if (scroller === box) return 0;
  // The page moves as a whole, so its own place says how far it is scrolled.
  if (scroller === pageOf(box)) return box.getBoundingClientRect().top + scroller.scrollTop;
  return (
    box.getBoundingClientRect().top -
    scroller.getBoundingClientRect().top -
    scroller.clientTop +
    scroller.scrollTop
  );
};

/** What can be seen of a box: how far it is scrolled, and the height there is for it. */
export function seenOf(box: HTMLElement): { readonly top: number; readonly height: number } {
  const scroller = scrollerOf(box);
  const top = Math.max(0, scroller.scrollTop - startIn(scroller, box));
  return { top, height: scroller.clientHeight };
}

/** How much of what scrolls lies under things that stick to its start and its end. */
export function coveredIn(scroller: HTMLElement): { readonly start: number; readonly end: number } {
  const { scrollPaddingBlockStart, scrollPaddingBlockEnd } = getComputedStyle(scroller);
  return {
    start: Number.parseFloat(scrollPaddingBlockStart) || 0,
    end: Number.parseFloat(scrollPaddingBlockEnd) || 0,
  };
}

/** Scrolls as little as it takes to show what lies between two heights in the box. */
export function showIn(box: HTMLElement, from: number, to: number): void {
  const scroller = scrollerOf(box);
  const start = startIn(scroller, box);
  // What the main button covers at the end of the page is not in view.
  const covered = coveredIn(scroller);
  const height = scroller.clientHeight - covered.end;
  const first = start + from - covered.start;
  if (first < scroller.scrollTop) scroller.scrollTop = first;
  else if (start + to > scroller.scrollTop + height) scroller.scrollTop = start + to - height;
}

/** Calls back when other parts of the box may have come into view: it or what is around it changed. */
export function useSeen(find: () => HTMLElement | null, onSeen: (box: HTMLElement) => void): void {
  const latest = useRef(onSeen);
  latest.current = onSeen;
  useLayoutEffect(() => {
    const box = find();
    if (box === null) return undefined;
    const look = () => {
      latest.current(box);
    };
    const onScroll = ({ target }: Event) => {
      if (target instanceof Node && target.contains(box)) look();
    };
    look();
    const observer = new ResizeObserver(look);
    observer.observe(box);
    const panel = box.closest('.workspace-side, .files-sheet .part-body');
    if (panel !== null) observer.observe(panel);
    // Scrolling does not bubble, but it can be caught on its way down.
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    addEventListener('resize', look);
    return () => {
      observer.disconnect();
      document.removeEventListener('scroll', onScroll, { capture: true });
      removeEventListener('resize', look);
    };
  }, []);
}
