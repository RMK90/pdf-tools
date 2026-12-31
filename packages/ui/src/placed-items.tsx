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
  readonly x: number;
  readonly y: number;
  readonly from: Box;
}

/** A press that moves less than this, in pixels, is a click. */
const CLICK = 4;
/** How far an arrow key moves something, in points: a little, and with Shift more. */
const [NUDGE, STRIDE] = [2, 20];
const GROWTH = 1.1;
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

  const onKeyDown = (event: KeyboardEvent, { key, box }: PlacedItem) => {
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
  const begin = (event: PointerEvent, { key, box }: PlacedItem, resizes: boolean) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    press.current = { opens: !resizes && key === selected ? key : undefined, moved: false };
    layer.current?.setPointerCapture(event.pointerId);
    onSelect(key);
    setDrag({
      pointer: event.pointerId,
      key,
      resizes,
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
          {/* By keyboard, plus and minus do the same. */}
          {item.key === selected && (
            <span
              class="placed-corner"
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
