import { letterOf } from '../../history-tools.tsx';
import type { PageItem } from '../../pages.ts';

export type PageKey =
  | { readonly act: 'rotate' | 'rotate-left' | 'duplicate' | 'delete' | 'all' | 'none' }
  /** So many places on, or back. */
  | { readonly act: 'move'; readonly by: number };

type Pressed = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>;

/** What a key does with pages. Undefined for the keys that go from page to page, and for all others. */
export function pageKeyOf(
  event: Pressed,
  { columns, isRtl }: { readonly columns: number; readonly isRtl: boolean },
): PageKey | undefined {
  const { key, altKey, shiftKey } = event;
  const isCommand = event.ctrlKey || event.metaKey;
  if (altKey) {
    const onwards = isRtl ? -1 : 1;
    const by = {
      ...{ ArrowRight: onwards, ArrowLeft: -onwards, ArrowDown: columns, ArrowUp: -columns },
    }[key];
    return by === undefined ? undefined : { act: 'move', by };
  }
  if (key === 'Delete' || key === 'Backspace') return { act: 'delete' };
  if (key === 'Escape') return { act: 'none' };
  const letter = letterOf(event as KeyboardEvent);
  if (isCommand) {
    if (letter === 'a') return { act: 'all' };
    return letter === 'd' ? { act: 'duplicate' } : undefined;
  }
  if (letter === 'r') return { act: shiftKey ? 'rotate-left' : 'rotate' };
  return undefined;
}

/** The gap that pages go to as a group, so many places on or back. */
export function gapBeside(
  items: readonly PageItem[],
  pages: readonly number[],
  by: number,
): number {
  const places = items.flatMap(({ page }, at) => (pages.includes(page) ? [at] : []));
  const [first = 0, last = 0] = [places[0], places.at(-1)];
  const gap = by > 0 ? last + 1 + by : first + by;
  return Math.min(Math.max(gap, 0), items.length);
}
