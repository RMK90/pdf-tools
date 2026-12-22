import { useId, useRef, useState } from 'preact/hooks';
import { Picture } from './file-list.tsx';
import type { Thumbnail } from './model.ts';
import { placeStyle } from './page-stage.tsx';
import type { PageShape } from './pages.ts';
import { moveBox, scaleBox, type Box } from './placement.ts';
import { useLanguage } from './text.tsx';

/** Something that lies on a page. */
export interface PlacedItem {
  readonly key: number;
  readonly box: Box;
  readonly picture: Thumbnail;
  /** Said by screen readers, for example "Signature 2". */
  readonly name: string;
}

interface Props {
  readonly items: readonly PlacedItem[];
  readonly page: PageShape;
  readonly selected: number | undefined;
  readonly onSelect: (key: number) => void;
  readonly onChange: (key: number, box: Box) => void;
  readonly onRemove: (key: number) => void;
}

interface Drag {
  readonly pointer: number;
  readonly key: number;
  readonly resizes: boolean;
  readonly x: number;
  readonly y: number;
  readonly from: Box;
}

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
export function PlacedItems({ items, page, selected, onSelect, onChange, onRemove }: Props) {
  const { t } = useLanguage();
  const keysId = useId();
  const layer = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag>();

  const onKeyDown = (event: KeyboardEvent, { key, box }: PlacedItem) => {
    const arrow = ARROWS[event.key];
    const step = event.shiftKey ? STRIDE : NUDGE;
    if (arrow !== undefined) {
      onChange(key, moveBox(box, { x: arrow[0] * step, y: arrow[1] * step }, page));
    } else if (event.key === '+' || event.key === '=') {
      onChange(key, scaleBox(box, box.width * GROWTH, page));
    } else if (event.key === '-') onChange(key, scaleBox(box, box.width / GROWTH, page));
    else if (event.key === 'Delete' || event.key === 'Backspace') onRemove(key);
    else return;
    event.preventDefault();
  };
  const begin = (event: PointerEvent, { key, box }: PlacedItem, resizes: boolean) => {
    if (event.button !== 0) return;
    event.stopPropagation();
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
    if (drag?.pointer === event.pointerId) setDrag(undefined);
  };
  return (
    <div
      ref={layer}
      class="placed-layer"
      onPointerMove={follow}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {items.map((item) => (
        <div
          key={item.key}
          class="placed"
          data-selected={item.key === selected}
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
            <Picture of={item.picture} />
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
      <span id={keysId} hidden>
        {t('stage.keys')}
      </span>
    </div>
  );
}
