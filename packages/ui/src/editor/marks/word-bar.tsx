import { locales } from '@pdf-tools/i18n/words';
import type { RefObject } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icon, type IconName } from '../../icon.tsx';
import { useMedia } from '../../media.ts';
import { useLanguage } from '../../text.tsx';
import { hasSelection } from '../selecting.ts';
import { placeBar, type Place } from './bar-place.ts';
import { selectByKey } from './word-keys.ts';

export const WORD_ACTIONS = {
  highlight: ['highlight', 'markHighlight'],
  underline: ['underline', 'markUnderline'],
  strike: ['strike', 'markStrike'],
  note: ['note', 'markNote'],
  copy: ['copy', 'markCopy'],
} as const satisfies Record<string, readonly [icon: IconName, label: string]>;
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
}

/**
 * What can be done with selected words, near them, but never over them. It is there as soon as the selection
 * rests. With the keyboard, Tab goes to it and Escape back to the words.
 */
export function WordBar({ root, says, onAct }: Props) {
  const room = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const { dir } = locales[useLanguage().locale];
  const isFinger = useMedia('(pointer: coarse)');
  /** Counts up whenever it has to look for its place again. Undefined while nothing is selected. */
  const [turn, setTurn] = useState<number>();
  const [place, setPlace] = useState<Place>();
  const isShown = turn !== undefined;
  /** A press on the bar, which a phone may answer by taking the selection back before the click. */
  const isPressed = useRef(false);

  useEffect(() => {
    let [timer, isDown] = [0, false];
    const look = () => {
      if (isPressed.current || isDown) return;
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
    const view = root.current;
    const observer = new ResizeObserver(soon);
    if (room.current !== null) observer.observe(room.current);
    document.addEventListener('selectionchange', soon);
    document.addEventListener('pointerdown', onDown, { capture: true });
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    document.addEventListener('keydown', onKeyDown);
    // Scrolling does not bubble.
    view?.addEventListener('scroll', soon, { capture: true });
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener('selectionchange', soon);
      document.removeEventListener('pointerdown', onDown, { capture: true });
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      document.removeEventListener('keydown', onKeyDown);
      view?.removeEventListener('scroll', soon, { capture: true });
    };
  }, []);

  useLayoutEffect(() => {
    const [own, around] = [bar.current, room.current?.getBoundingClientRect()];
    const range = hasSelection() ? getSelection()?.getRangeAt(0) : undefined;
    if (own === null || around === undefined || range === undefined) return;
    const words = Array.from(root.current?.querySelectorAll('[data-word]') ?? [])
      .filter((word) => range.intersectsNode(word))
      .map((word) => word.getBoundingClientRect())
      .filter(({ top, bottom }) => bottom > around.top && top < around.bottom)
      .map(({ left, top, right, bottom }) => ({
        left: left - around.left,
        top: top - around.top,
        right: right - around.left,
        bottom: bottom - around.top,
      }));
    const size = { width: own.offsetWidth, height: own.offsetHeight };
    setPlace(placeBar(words, size, around, isFinger ? { space: HANDLES, atEdge: true } : {}));
  }, [turn, isFinger]);

  const onKeyDown = (event: KeyboardEvent) => {
    const buttons = Array.from(bar.current?.querySelectorAll('button') ?? []);
    const at = buttons.indexOf(event.target as HTMLButtonElement);
    const onwards = dir === 'rtl' ? -1 : 1;
    const by = { ArrowRight: onwards, ArrowLeft: -onwards }[event.key];
    if (by !== undefined) {
      focusBeside(buttons[(at + by + buttons.length) % buttons.length]);
    } else if (event.key === 'Escape') {
      focusBeside(root.current?.querySelector<HTMLElement>('.stage-scroller'));
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };
  return (
    <div ref={room} class="word-bar-room" dir="ltr">
      {isShown && (
        <div
          ref={bar}
          class="word-bar"
          style={
            place === undefined
              ? { visibility: 'hidden' }
              : {
                  insetInlineStart: `${String(place.left)}px`,
                  insetBlockStart: `${String(place.top)}px`,
                }
          }
          onKeyDown={onKeyDown}
          onPointerDown={() => {
            isPressed.current = true;
          }}
          onMouseDown={(event) => {
            // The words stay selected.
            event.preventDefault();
          }}
        >
          <div role="toolbar" aria-label={says('markBar')} dir={dir}>
            {names.map((name, at) => {
              const [icon, label] = WORD_ACTIONS[name];
              return (
                <button
                  key={name}
                  type="button"
                  data-words={name}
                  tabIndex={at === 0 ? 0 : -1}
                  aria-label={says(label)}
                  title={says(label)}
                  onClick={() => {
                    onAct(name);
                    isPressed.current = false;
                    setTurn(undefined);
                  }}
                >
                  <Icon name={icon} />
                  <span>{says(label)}</span>
                </button>
              );
            })}
          </div>
        </div>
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
