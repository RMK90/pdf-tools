import type { ComponentChildren } from 'preact';
import { useId, useRef, useState } from 'preact/hooks';
import { TurnedPicture } from './picture.tsx';
import type { Thumbnail } from './model.ts';
import { placeStyle } from './page-stage.tsx';
import type { PageShape, Rotation } from './pages.ts';
import { moveBox, scaleBox, type Box } from './placement.ts';
import { useLanguage } from './text.tsx';

/** Something that lies on a page. */
export interface PlacedItem {
  readonly key: number;
  readonly box: Box;
  /** How far its page was turned since it was put there, clockwise. */
  readonly turn?: Rotation;
  /** Undefined until it is drawn, or when it cannot be. */
  readonly picture: Thumbnail | undefined;
  /** In place of a picture: lines, which lie below what is taken hold of, so that they can be held themselves. */
  readonly drawing?: ComponentChildren;
  /** Until it is chosen, only its lines can be taken hold of, and what lies between them stays free. */
  readonly isHollow?: boolean;
  /** Its corner changes the proportions as well. */
  readonly isFree?: boolean;
  /** It keeps its size, or stays where it is: what belongs to words, which a press goes through. */
  readonly stays?: 'size' | 'place';
  /** What is below it stays as dark as it is. */
  readonly isInk?: boolean;
  /** Marked as something to look at. */
  readonly hasProblem?: boolean;
  /** Said by screen readers, for example "Signature 2". */
  readonly name: string;
}

export interface PlacedProps {
  readonly items: readonly PlacedItem[];
  readonly page: PageShape;
  readonly selected: number | undefined;
  readonly onSelect: (key: number) => void;
  readonly onChange: (key: number, box: Box) => void;
  readonly onRemove: (key: number) => void;
  /** For things that can be changed: Enter, a double click, or a click on the chosen one. */
  readonly onOpen?: (key: number) => void;
  /** A click on the page itself, in points. */
  readonly onBlank?: (at: { readonly x: number; readonly y: number }) => void;
  /** After a drag. What follows is another action. */
  readonly onSettle?: () => void;
  /** What else the keyboard does. */
  readonly hint?: string;
  /** Lies below all things, such as the words of the page. A click there is one on the page. */
  readonly under?: ComponentChildren;
  /** The page is not the one that is open: nothing on it can be used. */
  readonly isStill?: boolean;
}

interface Drag {
  readonly pointer: number;
  readonly key: number;
  readonly resizes: boolean;
  readonly isFree: boolean;
  readonly x: number;
  readonly y: number;
  readonly from: Box;
}

/** A press that moves less than this, in pixels, is a click. */
const CLICK = 4;
/** How far an arrow key moves something, in points: a little, and with Shift more. */
const [NUDGE, STRIDE] = [2, 20];
const GROWTH = 1.1;
/** No side gets shorter by the corner, in points. */
const LEAST_SIDE = 12;
/** Directions on the page, which are the same in every language. */
const ARROWS: Readonly<Record<string, readonly [x: number, y: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Things on a page that can be dragged, resized and removed, by pointer or keyboard. */
export function PlacedItems({
  items,
  page,
  selected,
  onSelect,
  onChange,
  onRemove,
  onOpen,
  onBlank,
  onSettle,
  hint,
  under,
  isStill = false,
}: PlacedProps) {
  const { t } = useLanguage();
  const keysId = useId();
  const layer = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag>();
  /**
   * What the last press was on. The click after it can arrive at the whole layer, because the layer
   * takes the pointer for a drag.
   */
  const press = useRef<{ readonly opens: number | undefined; moved: boolean }>(undefined);

  const onKeyDown = (event: KeyboardEvent, { key, box, stays }: PlacedItem) => {
    // The page moves then, as with nothing chosen.
    if (stays === 'place' && event.key in ARROWS) return;
    if (stays !== undefined && ['+', '=', '-'].includes(event.key)) return;
    // With Ctrl they are about the size of the page, and not of what lies on it.
    if ((event.ctrlKey || event.metaKey) && '+=-'.includes(event.key)) return;
    const arrow = ARROWS[event.key];
    const step = event.shiftKey ? STRIDE : NUDGE;
    if (arrow !== undefined) {
      onChange(key, moveBox(box, { x: arrow[0] * step, y: arrow[1] * step }, page));
    } else if (event.key === '+' || event.key === '=') {
      onChange(key, scaleBox(box, box.width * GROWTH, page));
    } else if (event.key === '-') onChange(key, scaleBox(box, box.width / GROWTH, page));
    else if (event.key === 'Enter' && onOpen !== undefined) onOpen(key);
    else if (event.key === 'Delete' || event.key === 'Backspace') onRemove(key);
    else return;
    event.preventDefault();
  };
  const begin = (
    event: PointerEvent,
    { key, box, isFree = false }: PlacedItem,
    resizes: boolean,
  ) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    press.current = { opens: !resizes && key === selected ? key : undefined, moved: false };
    layer.current?.setPointerCapture(event.pointerId);
    onSelect(key);
    setDrag({
      pointer: event.pointerId,
      key,
      resizes,
      isFree,
      x: event.clientX,
      y: event.clientY,
      from: box,
    });
  };
  const follow = (event: PointerEvent) => {
    if (drag?.pointer !== event.pointerId) return;
    const width = layer.current?.getBoundingClientRect().width ?? 0;
    if (width === 0) return;
    const distance = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
    if (press.current?.moved !== true && distance < CLICK && onOpen !== undefined) return;
    if (press.current !== undefined) press.current.moved = true;
    const points = page.width / width;
    const by = { x: (event.clientX - drag.x) * points, y: (event.clientY - drag.y) * points };
    const { from } = drag;
    if (drag.resizes && drag.isFree) {
      const side = (length: number, start: number, whole: number) =>
        Math.min(Math.max(length, LEAST_SIDE), Math.max(LEAST_SIDE, whole - start));
      const across = side(from.width + by.x, from.x, page.width);
      const down = side(from.height + by.y, from.y, page.height);
      onChange(drag.key, { ...from, width: across, height: down });
      return;
    }
    // The corner follows the pointer along the diagonal, whichever way the hand goes.
    const growth = Math.max(by.x, (by.y * from.width) / from.height);
    onChange(
      drag.key,
      drag.resizes ? scaleBox(from, from.width + growth, page) : moveBox(from, by, page),
    );
  };
  const end = (event: PointerEvent) => {
    if (drag?.pointer !== event.pointerId) return;
    setDrag(undefined);
    onSettle?.();
  };
  const onClick = (event: MouseEvent) => {
    const pressed = press.current;
    press.current = undefined;
    if (pressed !== undefined) {
      if (!pressed.moved && pressed.opens !== undefined) onOpen?.(pressed.opens);
      return;
    }
    const item = (event.target as Element).closest('[data-placed]');
    // A screen reader clicks without a pointer.
    if (item !== null) onOpen?.(Number(item.getAttribute('data-placed')));
    if (layer.current === null) return;
    const isOnPage =
      event.target === layer.current || (event.target as Element).closest('[data-under]') !== null;
    if (!isOnPage) return;
    const { left, top, width } = layer.current.getBoundingClientRect();
    const points = page.width / width;
    onBlank?.({ x: (event.clientX - left) * points, y: (event.clientY - top) * points });
  };
  return (
    <div
      ref={layer}
      class={isStill ? 'still-layer' : 'placed-layer'}
      data-adds={onBlank !== undefined}
      onPointerDown={() => {
        press.current = undefined;
      }}
      onClick={onClick}
      onPointerMove={follow}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {under}
      {items.map((item) => (
        <div
          key={item.key}
          class="placed"
          data-selected={item.key === selected}
          data-problem={item.hasProblem}
          data-hollow={item.isHollow}
          data-stays={item.stays}
          data-ink={item.isInk}
          style={placeStyle(item.box, page)}
        >
          <button
            type="button"
            class="placed-item"
            data-placed={item.key}
            aria-label={item.name}
            aria-describedby={keysId}
            aria-pressed={item.key === selected}
            onPointerDown={(event) => {
              begin(event, item, false);
            }}
            onFocus={() => {
              onSelect(item.key);
            }}
            onKeyDown={(event) => {
              onKeyDown(event, item);
            }}
          >
            {item.picture !== undefined && (
              <TurnedPicture of={item.picture} turn={item.turn ?? 0} box={item.box} />
            )}
          </button>
          {item.drawing !== undefined && (
            <div
              class="placed-drawing"
              onMouseDown={(event) => {
                // The focus goes to the button above, which the keys work on.
                event.preventDefault();
              }}
              onPointerDown={(event) => {
                begin(event, item, false);
                event.currentTarget.parentElement?.querySelector('button')?.focus();
              }}
            >
              {item.drawing}
            </div>
          )}
          {/* By keyboard, plus and minus do the same. */}
          {item.key === selected && item.stays === undefined && (
            <span
              class="placed-corner"
              // The keys go on with the thing. And Chrome gives the press of a finger to what is made for clicks:
              // without this it took the button beside the corner, and moved the thing.
              onMouseDown={(event) => {
                event.preventDefault();
              }}
              onPointerDown={(event) => {
                begin(event, item, true);
              }}
            />
          )}
        </div>
      ))}
      {!isStill && (
        <span id={keysId} hidden>
          {t('stage.keys')} {hint}
        </span>
      )}
    </div>
  );
}

/** The same on a page that is not open. The picture alone. */
export function StillItems({ items, page }: Pick<PlacedProps, 'items' | 'page'>) {
  return items.map(({ key, box, turn, picture }) => (
    <div key={key} class="still-item" style={placeStyle(box, page)}>
      {picture !== undefined && <TurnedPicture of={picture} turn={turn ?? 0} box={box} />}
    </div>
  ));
}

/** What can be done to the chosen item. The room is there all the time, so that the page stays. */
export function ItemTools({
  isShown,
  children,
}: {
  readonly isShown: boolean;
  readonly children: ComponentChildren;
}) {
  const { t } = useLanguage();
  return (
    <div class="item-tools">
      {isShown && (
        <div class="stage-tools" role="group" aria-label={t('sign.chosen')}>
          {children}
        </div>
      )}
    </div>
  );
}
