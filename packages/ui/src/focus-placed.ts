import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { isReturned } from './parts/surface.ts';

/**
 * Gives the focus to what has just been put on the page, so that arrows move it at once. The engine draws
 * it first, and people may go on to something else meanwhile: then the focus stays with them, since what
 * they type would be lost, and in the editor their tab would be left again. `isOpen` is for WebKit, where
 * a button that is clicked does not take the focus.
 */
export function useFocusPlaced(root: RefObject<HTMLElement | null>, isOpen = true) {
  const next = useRef<{ readonly key: number; readonly from: Element | null }>(undefined);
  useEffect(() => {
    if (next.current === undefined) return;
    if (!isOpen) {
      next.current = undefined;
      return;
    }
    const { key, from } = next.current;
    const item = root.current?.querySelector<HTMLElement>(`[data-placed="${String(key)}"]`);
    // The effect of an earlier render can still run before the page shows it. Then the next one does this.
    if (!item) return;
    next.current = undefined;
    const now = document.activeElement;
    if (now !== from && now !== document.body && now !== null && !isReturned(now)) return;
    item.focus();
  });
  return (key: number, from = document.activeElement) => {
    next.current = { key, from };
  };
}
