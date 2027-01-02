import { Fragment, type ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef } from 'preact/hooks';
import { TurnedPicture } from './picture.tsx';
import type { Thumbnail } from './model.ts';
import { placeStyle } from './page-stage.tsx';
import type { PageShape, Rotation } from './pages.ts';
import {
  CORNERS,
  growBox,
  heldByTwo,
  pressed,
  SIDES,
  type Handle,
  type Reachable,
} from './placed-geometry.ts';
import { moveBox, type Box } from './placement.ts';
import { useLanguage } from './text.tsx';
import { useHolding, type Change, type Holdable } from './use-holding.ts';

/** Something that lies on a page. */
export interface PlacedItem {
  readonly key: number;
  readonly box: Box;
  /** How far its page was turned since it was put there, clockwise. */
  readonly turn?: Rotation;
  /** Undefined until it is drawn, or when it cannot be. */
  readonly picture: Thumbnail | undefined;
  /** Where the picture is, on the page, if it does not fill the box. */
  readonly pictureBox?: Box | undefined;
  /**
   * In place of a picture: lines, which lie below what is taken hold of, so that they can be held themselves. As a
   * function they are drawn anew for every box while a hand changes it.
   */
  readonly drawing?: ComponentChildren | ((box: Box) => ComponentChildren);
  /** Until it is chosen, only its lines can be taken hold of, and what lies between them stays free. */
  readonly isHollow?: boolean;
  /** Its corners change the proportions as well. */
  readonly isFree?: boolean;
  /** For what cannot be used when it is smaller. */
  readonly leastWidth?: number | undefined;
  /** It can be made wider and narrower at its sides too. Shows how it looks while that is done. */
  readonly widened?: ((box: Box) => ComponentChildren) | undefined;
  /** It keeps its size, or stays where it is: what belongs to words, which a press goes through. */
  readonly stays?: 'size' | 'place';
  /** It belongs to its page, and cannot be put down on another one. */
  readonly staysOnPage?: boolean;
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
  /** It was moved or resized. While a hand does it, nothing is said: one movement is one call. */
  readonly onChange: (key: number, box: Box, how: Change) => void;
  readonly onRemove: (key: number) => void;
  /** Another one like it, beside it. */
  readonly onDuplicate?: (key: number) => void;
  /** For things that can be changed: Enter, a double click, or a click on the chosen one. */
  readonly onOpen?: (key: number) => void;
  /** A click on the page itself, in points. */
  readonly onBlank?: (at: { readonly x: number; readonly y: number }) => void;
  /** Enter on the page: for those without a pointer, something is put where there is room in view. */
  readonly onPlace?: () => void;
  /** After a movement. What follows is another action. */
  readonly onSettle?: () => void;
  /** A hand moves or resizes something now. What floats beside it is in the way meanwhile. */
  readonly onHold?: (isHeld: boolean) => void;
  /** The shape of another page as it is seen. With it, things can be dragged to the pages around this one. */
  readonly shapeOf?: (page: number) => PageShape | undefined;
  /** What else the keyboard does. */
  readonly hint?: string;
  /** Lies below all things, such as the words of the page. A click there is one on the page. */
  readonly under?: ComponentChildren;
  /** The page is not the one that is open: nothing on it can be used. */
  readonly isStill?: boolean;
}

/** A pixel of the screen at 100 %, in points. An arrow key goes so far, and with Shift ten times that. */
const PIXEL = 0.75;
const STRIDE = 10;
const GROWTH = 1.1;
/** Directions on the page, which are the same in every language. */
const ARROWS: Readonly<Record<string, readonly [x: number, y: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const holdableOf = (item: PlacedItem): Holdable => {
  const { key, box, isFree, leastWidth, stays, staysOnPage = false, drawing } = item;
  return {
    ...{ key, box, isFree, leastWidth, staysOnPage },
    isRedrawn: typeof drawing === 'function',
    keepsSize: stays === 'size',
  };
};

/**
 * Things on a page that can be moved, resized and removed, by mouse, pen, fingers or keyboard
 * (docs/tools/signing.md, "Handling").
 */
export function PlacedItems({
  items,
  page,
  selected,
  onSelect,
  onChange,
  onRemove,
  onDuplicate,
  onOpen,
  onBlank,
  onPlace,
  onSettle,
  onHold,
  shapeOf,
  hint,
  under,
  isStill = false,
}: PlacedProps) {
  const { t } = useLanguage();
  const keysId = useId();
  const layer = useRef<HTMLDivElement>(null);
  /**
   * What the last press was on. The click after it can arrive at the whole layer, because the layer
   * takes the pointer for a drag.
   */
  const press = useRef<{ readonly key: number; readonly opens: boolean }>(undefined);
  const itemOf = (key: number | undefined) => items.find((item) => item.key === key);

  /** Everything on the page, in pixels of the screen. */
  const inReach = () => {
    const { left = 0, top = 0, width = 0 } = layer.current?.getBoundingClientRect() ?? {};
    const pixels = width / page.width;
    return items
      .filter(({ stays }) => stays !== 'place')
      .map(({ key, box, isHollow }): Reachable => ({
        ...{ key, isHollow },
        box: {
          ...{ x: left + box.x * pixels, y: top + box.y * pixels },
          ...{ width: box.width * pixels, height: box.height * pixels },
        },
      }));
  };
  /** What was pressed: a thing, or a corner of the chosen one. */
  const foundAt = (target: Element, at: { readonly x: number; readonly y: number }) => {
    const part = target.closest<HTMLElement>('[data-at]');
    if (part === null || layer.current?.contains(part) !== true) return undefined;
    const handle = target.closest<HTMLElement>('[data-handle]')?.dataset['handle'];
    const found = { key: Number(part.dataset['at']), handle: handle as Handle | undefined };
    return pressed(inReach(), at, found);
  };
  const focusOn = (key: number) => {
    layer.current
      ?.querySelector<HTMLElement>(`[data-placed="${String(key)}"]`)
      ?.focus({ preventScroll: true });
  };
  const choose = (key: number) => {
    onSelect(key);
    // Safari gives a button that is pressed no focus, and the keys go to what has it.
    focusOn(key);
  };

  const { begin, follows, held, hasMoved } = useHolding({
    ...{ layer, page, isStill, shapeOf, onChange, onSettle, onHold },
    takenBy: (fingers, target) => {
      const [one, other] = fingers;
      if (one === undefined) return undefined;
      if (other === undefined) {
        // On any other thing a finger scrolls, so that a page full of them can still be read.
        const found = foundAt(target, one);
        const item = itemOf(found?.key);
        if (item === undefined || item.key !== selected || item.stays === 'place') return undefined;
        return { thing: holdableOf(item), handle: found?.handle };
      }
      if (layer.current?.contains(target) !== true) return undefined;
      const view = layer.current.closest('.stage-scroller')?.getBoundingClientRect();
      const item = itemOf(
        heldByTwo(inReach(), [one, other], selected, view ?? { width: 0, height: 0 }),
      );
      if (item === undefined) return undefined;
      if (item.key !== selected) choose(item.key);
      return { thing: holdableOf(item) };
    },
  });

  const onKeyDown = (event: KeyboardEvent, item: PlacedItem) => {
    const { key, box, stays } = item;
    // The page moves then, as with nothing chosen.
    if (stays === 'place' && event.key in ARROWS) return;
    if (stays !== undefined && ['+', '=', '-'].includes(event.key)) return;
    const isCommand = event.ctrlKey || event.metaKey;
    if (isCommand && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'd') {
      if (onDuplicate === undefined || stays === 'place') return;
      // Or the browser would make a bookmark.
      event.preventDefault();
      if (!event.repeat) onDuplicate(key);
      return;
    }
    // With Ctrl they are about the size of the page, and not of what lies on it.
    if (isCommand && '+=-'.includes(event.key)) return;
    const arrow = ARROWS[event.key];
    const step = event.shiftKey ? PIXEL * STRIDE : PIXEL;
    const limits = { ...holdableOf(item), page };
    if (arrow !== undefined) {
      onChange(key, moveBox(box, { x: arrow[0] * step, y: arrow[1] * step }, page), {});
    } else if (event.key === '+' || event.key === '=') {
      onChange(key, growBox(box, GROWTH, limits), {});
    } else if (event.key === '-') onChange(key, growBox(box, 1 / GROWTH, limits), {});
    else if (event.key === 'Enter' && onOpen !== undefined) onOpen(key);
    else if (event.key === 'Delete' || event.key === 'Backspace') onRemove(key);
    else return;
    event.preventDefault();
  };
  const onPointerDown = (event: PointerEvent) => {
    press.current = undefined;
    if (isStill || event.button !== 0) return;
    const at = { x: event.clientX, y: event.clientY };
    const found = foundAt(event.target as Element, at);
    const item = itemOf(found?.key);
    if (found === undefined || item === undefined) return;
    event.stopPropagation();
    const isChosen = item.key === selected;
    press.current = { key: item.key, opens: isChosen && found.handle === undefined };
    // Fingers are followed in "pinch.ts". They and a pen choose with a tap, and scroll until something is chosen.
    if (event.pointerType === 'touch' || (event.pointerType === 'pen' && !isChosen)) return;
    choose(item.key);
    begin(event, holdableOf(item), found.handle);
  };
  const onClick = (event: MouseEvent) => {
    const last = press.current;
    press.current = undefined;
    if (last !== undefined) {
      if (hasMoved()) return;
      if (last.opens) onOpen?.(last.key);
      else if (last.key !== selected) choose(last.key);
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

  const place = useRef(onPlace);
  place.current = onPlace;
  const canPlace = onPlace !== undefined && !isStill;
  useEffect(() => {
    const scroller = layer.current?.closest<HTMLElement>('.stage-scroller');
    if (!canPlace || !scroller) return undefined;
    const onEnter = (event: KeyboardEvent) => {
      const isPlain = !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
      if (event.key !== 'Enter' || event.target !== scroller || event.repeat || !isPlain) return;
      event.preventDefault();
      place.current?.();
    };
    scroller.addEventListener('keydown', onEnter);
    return () => {
      scroller.removeEventListener('keydown', onEnter);
    };
  }, [canPlace]);

  const isWidening = (key: number) => held?.key === key && held.isWidth;
  // Text gets higher while it gets narrower, and only the browser knows by how much.
  useLayoutEffect(() => {
    if (held?.isWidth !== true || layer.current === null) return undefined;
    const parts = layer.current.querySelectorAll<HTMLElement>(`[data-at="${String(held.key)}"]`);
    const height = layer.current.querySelector<HTMLElement>('[data-held] .words')?.offsetHeight;
    for (const part of parts) part.style.setProperty('--words-height', `${String(height)}px`);
    return () => {
      for (const part of parts) part.style.removeProperty('--words-height');
    };
  }, [held]);
  const chosen = isStill ? undefined : itemOf(selected);
  const boxNow = (item: PlacedItem) => (held?.key === item.key ? held.box : undefined) ?? item.box;
  return (
    <div
      ref={layer}
      class={isStill ? 'still-layer' : 'placed-layer'}
      data-adds={onPlace !== undefined}
      data-holds={held !== undefined || undefined}
      onPointerDown={onPointerDown}
      onMouseDown={(event) => {
        // The focus goes to the button of what was pressed, which the keys work on.
        if ((event.target as Element).closest('[data-at]') !== null) event.preventDefault();
      }}
      onClick={onClick}
      {...follows}
    >
      {under}
      {items.map((item) => (
        <div
          key={item.key}
          class="placed"
          data-at={item.key}
          data-selected={item.key === selected}
          data-held={held?.key === item.key || undefined}
          data-widens={isWidening(item.key) || undefined}
          data-problem={item.hasProblem}
          data-hollow={item.isHollow}
          data-stays={item.stays}
          data-ink={item.isInk}
          style={placeStyle(boxNow(item), page)}
        >
          <button
            type="button"
            class="placed-item"
            data-placed={item.key}
            aria-label={item.name}
            aria-describedby={keysId}
            aria-pressed={item.key === selected}
            onFocus={() => {
              onSelect(item.key);
            }}
            onKeyDown={(event) => {
              onKeyDown(event, item);
            }}
          >
            {item.widened !== undefined && (item.picture === undefined || isWidening(item.key))
              ? item.widened(boxNow(item))
              : pictureOf(item)}
          </button>
          {item.drawing !== undefined && (
            <div class="placed-drawing">
              {typeof item.drawing === 'function' ? item.drawing(boxNow(item)) : item.drawing}
            </div>
          )}
        </div>
      ))}
      {/* Above all things, as what is chosen can lie below another one. */}
      {chosen !== undefined && (
        <Frame
          key={chosen.key}
          item={chosen}
          box={boxNow(chosen)}
          page={page}
          isHeld={held?.key === chosen.key}
          isWidening={isWidening(chosen.key)}
        />
      )}
      {!isStill && (
        <span id={keysId} hidden>
          {t('stage.keys')} {hint}
        </span>
      )}
    </div>
  );
}

const HANDLES: Readonly<Record<'corners' | 'sides', readonly Handle[]>> = {
  corners: CORNERS,
  sides: [...SIDES, ...CORNERS],
};

/** The line around what is chosen, and what it is resized by. The keys plus and minus do the same. */
function Frame({
  item: { key, stays, widened },
  box,
  page,
  isHeld,
  isWidening,
}: {
  readonly item: PlacedItem;
  readonly box: Box;
  readonly page: PageShape;
  readonly isHeld: boolean;
  readonly isWidening: boolean;
}) {
  return (
    <div
      class="placed-frame"
      data-at={key}
      data-held={isHeld || undefined}
      data-widens={isWidening || undefined}
      style={placeStyle(box, page)}
      aria-hidden="true"
    >
      {stays === undefined &&
        HANDLES[widened === undefined ? 'corners' : 'sides'].map((handle) => (
          <Fragment key={handle}>
            <span class="placed-knob" data-knob={handle} />
            <span class="placed-handle" data-handle={handle} />
          </Fragment>
        ))}
    </div>
  );
}

/** Of a box that is wider than its words, the picture takes only a part. */
function pictureOf({ picture, pictureBox, turn = 0, box }: PlacedItem) {
  if (picture === undefined) return false;
  if (pictureBox === undefined) return <TurnedPicture of={picture} turn={turn} box={box} />;
  const inside = { ...pictureBox, x: pictureBox.x - box.x, y: pictureBox.y - box.y };
  return (
    <div class="placed-part" style={placeStyle(inside, box)}>
      <TurnedPicture of={picture} turn={turn} box={pictureBox} />
    </div>
  );
}

/** The same on a page that is not open. The picture alone. */
export function StillItems({ items, page }: Pick<PlacedProps, 'items' | 'page'>) {
  return items.map((item) => (
    <div key={item.key} class="still-item" style={placeStyle(item.box, page)}>
      {pictureOf(item)}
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
