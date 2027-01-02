import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import type { Place } from './common.ts';

/** What lies over the page now, from below to above. Escape and a press beside it mean the last one. */
const open: symbol[] = [];

const CAN_FOCUS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable=true]';

/** What can have the focus in an element, in the order of Tab. */
export const focusablesIn = (root: Element): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(CAN_FOCUS)).filter(
    (element) => element.tabIndex >= 0 && element.getClientRects().length > 0,
  );

export const isRtl = (element: Element): boolean => getComputedStyle(element).direction === 'rtl';

let returned: WeakRef<Element> | undefined;
/**
 * Whether an element has the focus only because something closed that had it. Then nobody has gone there, and what was
 * made in the meantime may have it.
 */
export const isReturned = (element: Element): boolean => returned?.deref() === element;
if (typeof document !== 'undefined')
  for (const name of ['pointerdown', 'keydown'])
    document.addEventListener(
      name,
      () => {
        returned = undefined;
      },
      { capture: true, passive: true },
    );

interface Leaves {
  readonly surface: Place;
  /** A press on it is none beside the surface: the button that opens it closes it as well. */
  readonly by?: Place | undefined;
  readonly onClose: () => void;
  /** Tab stays inside. */
  readonly keepsFocus?: boolean | undefined;
  /** Where the focus begins. Without it, on the surface itself. */
  readonly first?: (() => HTMLElement | null | undefined) | undefined;
  /** Only a button in it closes it, and Escape. */
  readonly isFirm?: boolean | undefined;
}

/**
 * How everything behaves that lies over the page for a while: it takes the focus, Escape or a press beside it closes
 * it, the one on top first, and the focus goes back to where it was.
 */
export function useSurface({ surface, by, onClose, keepsFocus, first, isFirm }: Leaves): void {
  const latest = useRef(onClose);
  latest.current = onClose;
  useLayoutEffect(() => {
    const before = document.activeElement;
    const target = first?.() ?? surface.current;
    target?.focus({ preventScroll: true });
    return () => {
      const now = document.activeElement;
      const isLost = now === null || now === document.body || surface.current?.contains(now);
      if (!isLost) return;
      const back = before instanceof HTMLElement && before !== document.body ? before : by?.current;
      // Drawn again first: what had the focus may be gone by then, and what came instead may have taken it.
      queueMicrotask(() => {
        const taken = document.activeElement;
        if (taken !== null && taken !== document.body && taken !== now) return;
        if (back?.isConnected !== true) return;
        back.focus({ preventScroll: true });
        returned = new WeakRef(back);
      });
    };
  }, []);
  useEffect(() => {
    const own = Symbol('surface');
    open.push(own);
    const isTop = () => open.at(-1) === own;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTop()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        latest.current();
      } else if (event.key === 'Tab' && keepsFocus === true && surface.current !== null) {
        const all = focusablesIn(surface.current);
        const [start, end] = [all[0], all.at(-1)];
        const { activeElement: now } = document;
        const isOutside = !surface.current.contains(now) || now === surface.current;
        const to = event.shiftKey
          ? now === start || isOutside
            ? end
            : undefined
          : now === end || isOutside
            ? start
            : undefined;
        if (to === undefined && all.length > 0) return;
        event.preventDefault();
        to?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!isTop() || isFirm === true || !(event.target instanceof Node)) return;
      if (surface.current?.contains(event.target) === true) return;
      if (by?.current?.contains(event.target) === true) return;
      latest.current();
    };
    document.addEventListener('keydown', onKeyDown, { capture: true });
    document.addEventListener('pointerdown', onPointerDown, { capture: true });
    return () => {
      open.splice(open.indexOf(own), 1);
      document.removeEventListener('keydown', onKeyDown, { capture: true });
      document.removeEventListener('pointerdown', onPointerDown, { capture: true });
    };
  }, []);
}

/** Where it can, it lies above everything, whatever clips or moves the elements around it. */
export function useTopLayer(surface: Place): void {
  useLayoutEffect(() => {
    const element = surface.current;
    if (element === null || typeof element.showPopover !== 'function') return;
    element.setAttribute('popover', 'manual');
    element.showPopover();
  }, []);
}

/** Puts something that is fixed to a place in the window, from wherever its language makes it stand by itself. */
export function moveTo(element: HTMLElement, { left, top }: { left: number; top: number }): void {
  element.style.translate = '';
  const home = element.getBoundingClientRect();
  const [x, y] = [Math.round(left - home.left), Math.round(top - home.top)];
  element.style.translate = `${String(x)}px ${String(y)}px`;
}

/** The arrow keys go from button to button in a bar, which is one stop for Tab. */
export function useArrowKeys(bar: Place): (event: KeyboardEvent) => void {
  const buttons = () =>
    bar.current === null
      ? []
      : Array.from(bar.current.querySelectorAll<HTMLButtonElement>('button')).filter(
          (button) => button.closest('[data-own-keys]') === null && !button.hidden,
        );
  useLayoutEffect(() => {
    const all = buttons();
    const now =
      all.find((button) => button === document.activeElement) ??
      all.find((button) => button.dataset.stop !== undefined) ??
      all.find((button) => button.getAttribute('aria-pressed') === 'true') ??
      all[0];
    for (const button of all) button.tabIndex = button === now ? 0 : -1;
  });
  return (event) => {
    const all = buttons();
    const at = all.indexOf(event.target as HTMLButtonElement);
    if (at === -1 || event.ctrlKey || event.metaKey || event.altKey) return;
    const onwards = isRtl(event.currentTarget as Element) ? -1 : 1;
    const by = { ArrowRight: onwards, ArrowLeft: -onwards }[event.key];
    const to =
      event.key === 'Home'
        ? all[0]
        : event.key === 'End'
          ? all.at(-1)
          : by === undefined
            ? undefined
            : all[(at + by + all.length) % all.length];
    if (to === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    for (const button of all) {
      button.tabIndex = button === to ? 0 : -1;
      if (button === to) button.dataset.stop = '';
      else delete button.dataset.stop;
    }
    focusBeside(to);
  };
}

/** Safari takes the selection back when something else gets the focus. A bar for selected words needs it. */
export function focusBeside(element: HTMLElement | null | undefined): void {
  const selection = getSelection();
  const { isCollapsed, anchorNode, anchorOffset, focusNode, focusOffset } = selection ?? {};
  element?.focus({ preventScroll: true });
  if (isCollapsed === false && selection?.isCollapsed === true && anchorNode && focusNode)
    selection.setBaseAndExtent(anchorNode, anchorOffset ?? 0, focusNode, focusOffset ?? 0);
}
