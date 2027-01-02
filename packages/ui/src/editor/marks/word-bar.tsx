import type { RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useMedia } from '../../media.ts';
import { FloatingBar, useIsPhone, type PartIconName } from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';
import { hasSelection, type Marker } from '../selecting.ts';
import { placeBar } from './bar-place.ts';
import { selectByKey } from './word-keys.ts';

export const WORD_ACTIONS = {
  highlight: ['highlight', 'markHighlight'],
  underline: ['underline', 'markUnderline'],
  strike: ['strike', 'markStrike'],
  note: ['note', 'markNote'],
  copy: ['copy', 'markCopy'],
} as const satisfies Record<string, readonly [icon: PartIconName, label: string]>;
export type WordAction = keyof typeof WORD_ACTIONS;
const names = Object.keys(WORD_ACTIONS) as readonly WordAction[];

/** In ms, after the last change of a selection that is pulled with a finger or by keys. */
const REST = 120;
/** In pixels, above and below the words: the handles of a phone's own selection hang there. */
const HANDLES = 32;

interface Props {
  readonly root: RefObject<HTMLElement | null>;
  readonly says: (name: string) => string;
  readonly onAct: (action: WordAction) => void;
  /** What is pulled over gets marked at once, so that there is nothing to choose. */
  readonly marker: Marker | undefined;
}

/**
 * What can be done with selected words, near them, but never over them. It is there as soon as the selection
 * rests. With the keyboard, Tab goes to it and Escape back to the words.
 */
export function WordBar({ root, says, onAct, marker }: Props) {
  const room = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();
  const isPhone = useIsPhone();
  const isFinger = useMedia('(pointer: coarse)');
  /** Counts up whenever other words are selected. Undefined while none are. */
  const [turn, setTurn] = useState<number>();
  const held = useRef(marker);
  held.current = marker;
  /** The selected words, and where they were when they were measured. All of them move alike when the pages scroll. */
  const words = useRef<{ readonly boxes: readonly DOMRect[]; readonly first: Element }>(undefined);
  /** A press on the bar, which a phone may answer by taking the selection back before the click. */
  const isPressed = useRef(false);

  useEffect(() => {
    let [timer, isDown] = [0, false];
    const look = () => {
      if (isPressed.current || isDown || held.current?.isHeld === true) return;
      // They are measured when the bar asks where it stands, which is before any effect of this component.
      words.current = undefined;
      setTurn((now) => (hasSelection() ? (now ?? 0) + 1 : undefined));
    };
    const soon = () => {
      clearTimeout(timer);
      if (!hasSelection()) look();
      else timer = window.setTimeout(look, REST);
    };
    const onDown = (event: PointerEvent) => {
      if (bar.current?.contains(event.target as Node) === true) return;
      isPressed.current = false;
      isDown = event.pointerType !== 'touch' && event.button === 0;
    };
    const onUp = () => {
      isDown = false;
      soon();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const { activeElement: active } = document;
      const scroller = root.current?.querySelector('.stage-scroller');
      const isOnPages = active === scroller || active === document.body;
      if (isOnPages && event.key === 'Tab' && !event.shiftKey && bar.current !== null) {
        event.preventDefault();
        focusBeside(bar.current.querySelector('button'));
      } else if (isOnPages && event.shiftKey && scroller && selectByKey(scroller, event.key)) {
        event.preventDefault();
      }
    };
    document.addEventListener('selectionchange', soon);
    document.addEventListener('pointerdown', onDown, { capture: true });
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('selectionchange', soon);
      document.removeEventListener('pointerdown', onDown, { capture: true });
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const measure = () => {
    const range = hasSelection() ? getSelection()?.getRangeAt(0) : undefined;
    const all = Array.from(root.current?.querySelectorAll('[data-word]') ?? []);
    const own = range === undefined ? [] : all.filter((word) => range.intersectsNode(word));
    const [first] = own;
    words.current = first && { first, boxes: own.map((word) => word.getBoundingClientRect()) };
  };
  /** A line as wide as the bar, which stands right under it. */
  const at = () => {
    const [own, around] = [bar.current, room.current?.getBoundingClientRect()];
    const [was, now] = [
      words.current?.boxes[0],
      words.current?.first.isConnected === true
        ? words.current.first.getBoundingClientRect()
        : undefined,
    ];
    // Their page was drawn anew, or is larger now.
    if (was === undefined || now === undefined || Math.abs(was.width - now.width) > 0.5) measure();
    const [measured, first] = [words.current, words.current?.first.getBoundingClientRect()];
    const begin = measured?.boxes[0];
    if (own === null || around === undefined || !measured || !first || !begin) return undefined;
    const by = { x: first.left - begin.left - around.left, y: first.top - begin.top - around.top };
    const seen = measured.boxes
      .map(({ left, top, right, bottom }) => ({
        ...{ left: left + by.x, right: right + by.x },
        ...{ top: top + by.y, bottom: bottom + by.y },
      }))
      .filter(({ top, bottom }) => bottom > 0 && top < around.height);
    const size = { width: own.offsetWidth, height: own.offsetHeight };
    const place = placeBar(seen, size, around, isFinger ? { space: HANDLES, atEdge: true } : {});
    if (place === undefined) return undefined;
    const [left, bottom] = [around.left + place.left, around.top + place.top];
    return { left, right: left + size.width, top: bottom - 1, bottom };
  };
  return (
    <div
      ref={room}
      class="word-bar-room"
      onPointerDownCapture={() => {
        isPressed.current = true;
      }}
    >
      {turn !== undefined && (
        <FloatingBar
          place={bar}
          label={says('markBar')}
          at={at}
          within={room}
          side="below"
          gap={0}
          actions={names.map((name) => ({
            id: name,
            label: says(WORD_ACTIONS[name][1]),
            icon: WORD_ACTIONS[name][0],
            isIconOnly: isPhone,
            startsGroup: name === 'note',
            isKept: name === 'highlight',
            onPress: () => {
              isPressed.current = false;
              onAct(name);
              setTurn(undefined);
            },
          }))}
          moreLabel={t('thing.more')}
          onLeave={() => {
            focusBeside(root.current?.querySelector<HTMLElement>('.stage-scroller'));
          }}
        />
      )}
    </div>
  );
}

/** Safari takes the selection back when something else gets the focus. */
function focusBeside(element: HTMLElement | null | undefined): void {
  const selection = getSelection();
  const { anchorNode, anchorOffset, focusNode, focusOffset } = selection ?? {};
  element?.focus({ preventScroll: true });
  if (selection?.isCollapsed === true && anchorNode && focusNode)
    selection.setBaseAndExtent(anchorNode, anchorOffset ?? 0, focusNode, focusOffset ?? 0);
}
