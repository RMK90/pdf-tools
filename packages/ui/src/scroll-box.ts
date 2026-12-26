import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

/**
 * Long lists draw only their rows in view. Which box scrolls them is for the styles to say: the box
 * of the list itself, or the panel around it, so that never one scrolls inside the other.
 */
export function scrollerOf(box: HTMLElement): HTMLElement {
  for (let at: HTMLElement | null = box; at !== null; at = at.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
  }
  return box;
}

/** How far down in what scrolls the box begins. */
const startIn = (scroller: HTMLElement, box: HTMLElement): number =>
  scroller === box
    ? 0
    : box.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top -
      scroller.clientTop +
      scroller.scrollTop;

/** What can be seen of a box: how far it is scrolled, and the height there is for it. */
export function seenOf(box: HTMLElement): { readonly top: number; readonly height: number } {
  const scroller = scrollerOf(box);
  const top = Math.max(0, scroller.scrollTop - startIn(scroller, box));
  return { top, height: scroller.clientHeight };
}

/** Scrolls as little as it takes to show what lies between two heights in the box. */
export function showIn(box: HTMLElement, from: number, to: number): void {
  const scroller = scrollerOf(box);
  const start = startIn(scroller, box);
  if (start + from < scroller.scrollTop) scroller.scrollTop = start + from;
  else if (start + to > scroller.scrollTop + scroller.clientHeight) {
    scroller.scrollTop = start + to - scroller.clientHeight;
  }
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
    const panel = box.closest('.workspace-side');
    if (panel !== null) observer.observe(panel);
    // Scrolling does not bubble, but it can be caught on its way down.
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      observer.disconnect();
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, []);
}

/** Whether the options stand beside the page, as in workspace.css. */
const BESIDE = '(width >= 48rem)';
export function useIsBeside(): boolean {
  const [isBeside, setIsBeside] = useState(() => matchMedia(BESIDE).matches);
  useEffect(() => {
    const query = matchMedia(BESIDE);
    const change = () => {
      setIsBeside(query.matches);
    };
    change();
    query.addEventListener('change', change);
    return () => {
      query.removeEventListener('change', change);
    };
  }, []);
  return isBeside;
}
