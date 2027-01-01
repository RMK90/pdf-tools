import type { RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { nearestLetter } from './nearest.ts';
import type { PageReads } from './reads.ts';
import type { PagesState } from '../pages.ts';
import { pageOf, seenPage, turnBetween, turnSpot } from '../turned.ts';

/**
 * Selecting the words of the pages with the mouse, and copying them. The browser would jump about where
 * the pointer is beside all words, so what is selected comes from the places of the words here. A finger
 * selects as everywhere on its device. What is copied never comes from the elements, which differ from
 * browser to browser, but from the words in reading order (docs/tools/edit-pdf-reader.md).
 */

/** A press that moves less than this, in pixels, is a click. */
const CLICK = 4;
/** What can be pulled over to select: the page beside all things, its words, and lines that a click opens. */
const PLAIN = '.placed-layer, .still-layer, [data-under], [data-under] *, .line';

interface Spot {
  readonly x: number;
  readonly y: number;
}

interface Setup {
  readonly root: RefObject<HTMLElement | null>;
  readonly pages: PagesState;
  readonly reads: PageReads;
}

export interface Selecting {
  /** Pages where a selection begins or ends, which stay there while it lasts. */
  readonly kept: readonly number[];
  readonly onPointerDown: (event: PointerEvent) => void;
  /** Keeps clicks away that only ended a selection, or took one back. Says whether it did. */
  readonly onClick: (event: MouseEvent) => boolean;
}

export function useSelecting({ root, pages, reads }: Setup): Selecting {
  const latest = useRef({ pages, reads });
  latest.current = { pages, reads };
  const [kept, setKept] = useState<readonly number[]>([]);
  /** What the last press was: a click on the page, or not. */
  const isTaken = useRef(false);
  /** A finger was put on the page while words were selected. */
  const isTapped = useRef(false);
  const stop = useRef<() => void>(undefined);

  /** The place in the words that is nearest to one on the screen. "unread" while its page has not been read. */
  const letterAt = ({ x, y }: Spot): readonly [node: Node, at: number] | 'unread' | undefined => {
    const sheets = Array.from(root.current?.querySelectorAll<HTMLElement>('.stage-page') ?? []);
    let best:
      { readonly sheet: HTMLElement; readonly box: DOMRect; readonly far: number } | undefined;
    for (const sheet of sheets) {
      // A page that has no words has no place for a selection either.
      if (sheet.querySelector('[data-word]') === null && wordsOf(sheet)?.length === 0) continue;
      const box = sheet.getBoundingClientRect();
      const far = Math.max(box.top - y, 0, y - box.bottom);
      if (best === undefined || far < best.far) best = { sheet, box, far };
    }
    if (best === undefined) return undefined;
    const page = Number(best.sheet.dataset['number']);
    const seen = seenPage(latest.current.pages, page);
    const words = wordsOf(best.sheet);
    if (seen === undefined) return undefined;
    if (words === undefined) return 'unread';
    const { box } = best;
    const on = {
      x: ((x - box.left) / box.width) * seen.width,
      y: ((y - box.top) / box.height) * seen.height,
    };
    const { x: across, y: down } = turnSpot(on, turnBetween(seen.by, pageOf({}, seen).by), seen);
    const found = nearestLetter(words, across, down);
    const node =
      found && best.sheet.querySelector(`[data-word="${String(found.word)}"]`)?.firstChild;
    // They are known a moment before they are on the page.
    return node ? [node, found.at] : 'unread';
  };
  const wordsOf = (sheet: HTMLElement) => {
    const [{ reads }, page] = [latest.current, Number(sheet.dataset['number'])];
    return reads.get(page)?.words ?? (reads.hasFailed(page) ? [] : undefined);
  };
  /** Says false if it has to be tried again, since the words there have not been read. */
  const selectTo = (to: Spot, from?: Spot): boolean => {
    const selection = getSelection();
    const end = letterAt(to);
    const start = from === undefined ? undefined : letterAt(from);
    if (end === 'unread' || start === 'unread') return false;
    if (selection === null || end === undefined) return true;
    if (start !== undefined) selection.setBaseAndExtent(...start, ...end);
    else if (selection.anchorNode !== null) selection.extend(...end);
    return true;
  };

  const onPointerDown = (event: PointerEvent) => {
    // Handed on to a line of the page that just opened. The press itself has begun to pull there already.
    if (!event.isTrusted && (event.target as Element).matches('.line')) return;
    isTaken.current = false;
    // Also when a press is handed on to something that lay below it on another page.
    stop.current?.();
    if (event.button !== 0 || !(event.target as Element).matches(PLAIN)) return;
    const hadOne = hasSelection();
    // The click that takes a selection back does nothing else, unless it is on a link.
    isTaken.current = hadOne && !(event.target as Element).matches('.page-link');
    isTapped.current = isTaken.current && event.pointerType === 'touch';
    if (event.pointerType === 'touch') return;
    const from = { x: event.clientX, y: event.clientY };
    if (event.shiftKey && hadOne) selectTo(from);
    else if (hadOne) getSelection()?.removeAllRanges();
    pull(from, event.shiftKey && hadOne);
  };

  const pull = (from: Spot, isLonger: boolean) => {
    stop.current?.();
    const view = root.current?.querySelector<HTMLElement>('.stage-scroller');
    if (!view) return;
    let isPulled = isLonger;
    /** Both ends are in the words. Somebody can pull before the engine has read them. */
    let isBegun = isLonger;
    let isHeld = true;
    let now = from;
    let frame = 0;
    const select = () => {
      if (isBegun) selectTo(now);
      else isBegun = selectTo(now, from);
    };
    /** Beyond the edge of the view it goes on by itself, the faster the further away. */
    const follow = () => {
      const { top, bottom } = view.getBoundingClientRect();
      const by = now.y < top ? now.y - top : now.y > bottom ? now.y - bottom : 0;
      if (by !== 0 && isHeld) view.scrollTop += by / 4;
      if (!isBegun || (by !== 0 && isHeld)) select();
      if (isHeld || !isBegun) frame = requestAnimationFrame(follow);
      else end();
    };
    const onMove = (event: PointerEvent) => {
      now = { x: event.clientX, y: event.clientY };
      if (!isPulled && Math.hypot(now.x - from.x, now.y - from.y) < CLICK) return;
      if (!isPulled) {
        isPulled = true;
        isTaken.current = true;
        frame = requestAnimationFrame(follow);
      }
      select();
    };
    // The browser would select by itself. Two clicks still choose a word.
    const onSelectStart = (event: Event) => {
      if (clicks < 2) event.preventDefault();
    };
    let clicks = 1;
    const onMouseDown = (event: MouseEvent) => {
      clicks = event.detail;
      // It would move the end that was just set.
      if (isLonger) event.preventDefault();
    };
    /** Nothing is held any more. What was pulled over is selected as soon as it has been read. */
    const letGo = () => {
      isHeld = false;
      listen('removeEventListener');
      if (!isPulled || isBegun) end();
      else waitFor('addEventListener');
    };
    const end = () => {
      cancelAnimationFrame(frame);
      listen('removeEventListener');
      waitFor('removeEventListener');
      stop.current = undefined;
    };
    /** Whoever does something else in the meantime no longer waits for it. */
    const waitFor = (way: 'addEventListener' | 'removeEventListener') => {
      for (const name of ['pointerdown', 'keydown'] as const) document[way](name, end, true);
    };
    const listen = (way: 'addEventListener' | 'removeEventListener') => {
      document[way]('pointermove', onMove as EventListener);
      document[way]('pointerup', letGo);
      document[way]('pointercancel', letGo);
      document[way]('selectstart', onSelectStart);
      document[way]('mousedown', onMouseDown as EventListener, { capture: true });
    };
    listen('addEventListener');
    stop.current = end;
  };
  useEffect(() => () => stop.current?.(), []);

  useEffect(() => {
    const onChange = () => {
      const selection = getSelection();
      const ends = hasSelection() ? [selection?.anchorNode, selection?.focusNode] : [];
      const found = ends.flatMap((node) => {
        const element = node instanceof Element ? node : node?.parentElement;
        const number = element?.closest('.stage-page')?.getAttribute('data-number');
        return number == null ? [] : [Number(number)];
      });
      setKept((now) => (now.join() === found.join() ? now : found));
      const [first, last] = found;
      const { pages, reads } = latest.current;
      // The pages between are copied too, so their words are needed, which no element holds.
      const others = first === undefined || last === undefined ? [] : between(pages, first, last);
      void reads.hold(found, others);
    };
    const onCopy = (event: ClipboardEvent) => {
      if (event.target instanceof Element && event.target.closest('input, textarea') !== null)
        return;
      const text = selectedText(root.current, latest.current);
      if (text === undefined) return;
      event.clipboardData?.setData('text/plain', text);
      event.preventDefault();
    };
    document.addEventListener('selectionchange', onChange);
    document.addEventListener('copy', onCopy);
    return () => {
      document.removeEventListener('selectionchange', onChange);
      document.removeEventListener('copy', onCopy);
    };
  }, []);

  return {
    kept,
    onPointerDown,
    onClick: (event) => {
      const wasTaken = isTaken.current;
      isTaken.current = false;
      // The second click of two chose a word.
      const isKept = wasTaken || (event.detail > 1 && hasSelection());
      if (isKept) event.stopPropagation();
      // Not every device takes back what is selected when a finger taps on it.
      if (isKept && isTapped.current) getSelection()?.removeAllRanges();
      return isKept;
    },
  };
}

export const hasSelection = (): boolean => {
  const selection = getSelection();
  if (selection === null || selection.isCollapsed) return false;
  const { anchorNode: node } = selection;
  const element = node instanceof Element ? node : node?.parentElement;
  return element?.closest('[data-under]') != null;
};

/** The pages between two others, in their present order. */
function between({ items }: PagesState, first: number, last: number): number[] {
  const [from, to] = [first, last]
    .map((page) => items.findIndex((item) => item.page === page))
    .sort((one, other) => one - other) as [number, number];
  return items.slice(from + 1, to).map(({ page }) => page);
}

/** What is selected of a page: from a letter of its text up to another, or all of it. */
export interface SelectedPart {
  readonly page: number;
  readonly range?: readonly [from: number, to: number];
}

/** The pages with selected words, in their present order. Undefined if none of a page is selected. */
export function selectedParts(
  root: HTMLElement | null,
  { pages, reads }: Pick<Setup, 'pages' | 'reads'>,
): readonly SelectedPart[] | undefined {
  const selection = getSelection();
  if (root === null || selection === null || selection.isCollapsed) return undefined;
  const range = selection.getRangeAt(0);
  const parts = new Map<number, readonly [number, number]>();
  for (const sheet of root.querySelectorAll<HTMLElement>('.stage-page')) {
    if (!range.intersectsNode(sheet)) continue;
    const page = Number(sheet.dataset['number']);
    const read = reads.get(page);
    if (read === undefined) continue;
    let [from, to]: [number | undefined, number] = [undefined, 0];
    for (const span of sheet.querySelectorAll<HTMLElement>('[data-word]')) {
      const [node, word] = [span.firstChild, read.words[Number(span.dataset['word'])]];
      if (node === null || word === undefined || !range.intersectsNode(node)) continue;
      const start = node === range.startContainer ? range.startOffset : 0;
      const end = node === range.endContainer ? range.endOffset : word.text.length;
      const [first, last] = [start, end].map((at) => Math.min(at, word.text.length));
      if (first === undefined || last === undefined || first >= last) continue;
      from ??= word.from + first;
      to = word.from + last;
    }
    if (from !== undefined) parts.set(page, [from, to]);
  }
  const at = [...parts.keys()].map((page) => pages.items.findIndex((item) => item.page === page));
  if (at.length === 0) return undefined;
  return pages.items.slice(Math.min(...at), Math.max(...at) + 1).map(({ page }) => {
    const own = parts.get(page);
    return own === undefined ? { page } : { page, range: own };
  });
}

/** The selected words of all pages in reading order. Undefined if none of a page is selected. */
export function selectedText(
  root: HTMLElement | null,
  { pages, reads }: Pick<Setup, 'pages' | 'reads'>,
): string | undefined {
  return selectedParts(root, { pages, reads })
    ?.flatMap(({ page, range }) =>
      range === undefined
        ? (reads.held(page) ?? [])
        : (reads.get(page)?.written.slice(...range) ?? []),
    )
    .filter((text) => text !== '')
    .join('\n');
}
