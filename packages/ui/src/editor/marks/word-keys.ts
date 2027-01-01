import { isRtlWord } from '../search.ts';

/**
 * Selecting words with the keyboard alone: Shift with the arrows, from the match of a search or else from the first
 * word in view. Browsers do this only where a caret is, and the pages have none.
 */
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

const wordOf = (node: Node | null): HTMLElement | null =>
  (node instanceof Element ? node : (node?.parentElement ?? null))?.closest<HTMLElement>(
    '[data-word]',
  ) ?? null;
/** Without the space or the break behind it. */
const endOf = (word: HTMLElement) => word.textContent.trimEnd().length;

/** Whether the key did something. */
export function selectByKey(view: Element, key: string): boolean {
  if (!KEYS.includes(key)) return false;
  const selection = getSelection();
  if (selection === null) return false;
  const words = Array.from(view.querySelectorAll<HTMLElement>('[data-word]'));
  const indexOf = (node: Node | null) => {
    const word = wordOf(node);
    return word === null ? -1 : words.indexOf(word);
  };
  const at = selection.isCollapsed ? -1 : indexOf(selection.focusNode);
  const now = words[at];
  if (now === undefined) {
    const word = firstOf(view, words);
    if (word?.firstChild == null) return false;
    selection.setBaseAndExtent(word.firstChild, 0, word.firstChild, endOf(word));
    return true;
  }
  const from = indexOf(selection.anchorNode);
  const to =
    key === 'ArrowUp' || key === 'ArrowDown'
      ? beside(words, at, key === 'ArrowDown' ? 1 : -1)
      : at + ((key === 'ArrowRight') === isRtlWord(now.textContent) ? -1 : 1);
  const [start, end] = [words[from], words[Math.min(Math.max(to, 0), words.length - 1)]];
  if (start?.firstChild == null || end?.firstChild == null) return true;
  // The word that it began with stays whole, whichever way it goes.
  const isBack = words.indexOf(end) < from;
  const [begins, ends] = isBack ? [endOf(start), 0] : [0, endOf(end)];
  selection.setBaseAndExtent(start.firstChild, begins, end.firstChild, ends);
  end.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  return true;
}

function firstOf(view: Element, words: readonly HTMLElement[]): HTMLElement | undefined {
  const match = view.querySelector('.page-found[data-now=true]')?.getBoundingClientRect();
  const { top, bottom } = view.getBoundingClientRect();
  const isIn = (word: HTMLElement) => {
    const box = word.getBoundingClientRect();
    if (match === undefined) return box.top >= top && box.bottom <= bottom;
    const [x, y] = [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
    return x >= match.left && x <= match.right && y >= match.top && y <= match.bottom;
  };
  return words.find(isIn) ?? (match === undefined ? undefined : firstPart(words, match));
}
/** A match can be shorter than its word. */
const firstPart = (words: readonly HTMLElement[], match: DOMRect) =>
  words.find((word) => {
    const box = word.getBoundingClientRect();
    return (
      box.left <= match.left + 1 &&
      box.right >= match.right - 1 &&
      Math.abs(box.top - match.top) < match.height / 2
    );
  });

/** The word of the line above or below that is nearest. */
function beside(words: readonly HTMLElement[], at: number, by: 1 | -1): number {
  const own = words[at]?.getBoundingClientRect();
  if (own === undefined) return at;
  const middle = (own.left + own.right) / 2;
  let best: { readonly at: number; readonly top: number; readonly far: number } | undefined;
  for (let next = at + by; next >= 0 && next < words.length; next += by) {
    const box = words[next]?.getBoundingClientRect();
    if (box === undefined) break;
    const isOther =
      by > 0 ? box.top >= own.bottom - own.height / 2 : box.bottom <= own.top + own.height / 2;
    if (!isOther && best === undefined) continue;
    // That line has ended.
    if (best !== undefined && Math.abs(box.top - best.top) > own.height / 2) break;
    const far = Math.abs((box.left + box.right) / 2 - middle);
    if (best === undefined || far < best.far) best = { at: next, top: box.top, far };
  }
  return best?.at ?? (by > 0 ? words.length - 1 : 0);
}
