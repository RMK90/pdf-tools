import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import {
  dragBox,
  GRIPS,
  moveWithin,
  resizeWithin,
  type BoxRules,
  type Grip,
  type Hold,
  type Point,
} from './box-drag.ts';
import { placeStyle } from './page-stage.tsx';
import type { Box } from './placement.ts';

interface Started {
  readonly pointer: number;
  readonly hold: Hold;
  readonly start: Box;
  readonly from: Point;
  readonly rules: BoxRules;
  readonly onBox: (box: Box) => void;
  readonly onEnd: ((isKept: boolean) => void) | undefined;
}

/**
 * Lets the pointer pull boxes on a layer that covers a page or a picture. The layer holds the pointer
 * from the press to the release and is never replaced meanwhile, so that no movement is lost.
 */
export function useBoxDrag(rules: BoxRules) {
  const layer = useRef<HTMLDivElement>(null);
  // Not in the state: a movement may come before what the last one changed is shown.
  const started = useRef<Started | undefined>(undefined);

  const placeOf = (event: PointerEvent): Point => {
    const area = layer.current?.getBoundingClientRect();
    if (area === undefined || area.width === 0) return { x: 0, y: 0 };
    return {
      x: ((event.clientX - area.left) / area.width) * rules.area.width,
      y: ((event.clientY - area.top) / area.height) * rules.area.height,
    };
  };
  const begin = (
    event: PointerEvent,
    hold: Hold,
    start: Box,
    onBox: (box: Box) => void,
    onEnd?: (isKept: boolean) => void,
  ) => {
    event.stopPropagation();
    // A second finger does not take over.
    if (event.button !== 0 || started.current !== undefined) return;
    layer.current?.setPointerCapture(event.pointerId);
    const from = placeOf(event);
    started.current = { pointer: event.pointerId, hold, start, from, rules, onBox, onEnd };
  };
  const end = (event: PointerEvent, isKept: boolean) => {
    const drag = started.current;
    if (drag?.pointer !== event.pointerId) return;
    started.current = undefined;
    drag.onEnd?.(isKept);
  };
  return {
    layer,
    placeOf,
    begin,
    /** For the layer. */
    follows: {
      ref: layer,
      // A press would start dragging the picture or choosing text, which takes the pointer away.
      onMouseDown: (event: MouseEvent) => {
        event.preventDefault();
      },
      onPointerMove: (event: PointerEvent) => {
        const drag = started.current;
        if (drag?.pointer !== event.pointerId) return;
        const box = dragBox({ ...drag.rules, ...drag, to: placeOf(event) });
        if (box !== undefined) drag.onBox(box);
      },
      onPointerUp: (event: PointerEvent) => {
        end(event, true);
      },
      onPointerCancel: (event: PointerEvent) => {
        end(event, false);
      },
    },
  };
}

/** The corners and edges of a box, to pull at. Keys do the same on the box itself. */
export function Grips({ onHold }: { readonly onHold: (event: PointerEvent, grip: Grip) => void }) {
  return (
    <>
      {GRIPS.map((grip) => (
        <span key={grip} class="knob" data-knob={grip} />
      ))}
      {GRIPS.map((grip) => (
        <span
          key={grip}
          class="grip"
          data-grip={grip}
          onPointerDown={(event) => {
            onHold(event, grip);
          }}
        />
      ))}
    </>
  );
}

const ARROWS: Readonly<Record<string, Point>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
/** Share of the longer side that one press of an arrow key goes. */
const KEY_STEP = 0.01;

interface Props extends BoxRules {
  readonly box: Box;
  readonly label: string;
  /** Id of the text that says how it is used. */
  readonly describedBy: string;
  readonly isRound?: boolean;
  /** Undefined if it only shows something. */
  readonly onBox?: ((box: Box) => void) | undefined;
  /** One pull at it, or one press of a key, is over. */
  readonly onEnd?: () => void;
  /** Drawn in the box, over the picture. */
  readonly children?: ComponentChildren;
}

/**
 * The part that stays, with all the rest darkened. Pull its corners or edges, drag it, or draw a new
 * one beside it. The arrow keys move it, and change its size with Shift.
 */
export function CropBox({
  box,
  label,
  describedBy,
  isRound,
  onBox,
  onEnd,
  children,
  ...rules
}: Props) {
  const { begin, follows } = useBoxDrag(rules);
  const own = useRef<HTMLDivElement>(null);
  const { width, height } = rules.area;
  const hold = (event: PointerEvent, how: Hold) => {
    if (onBox === undefined) return;
    // The press itself gives no focus, see above. What was typed elsewhere counts from now.
    own.current?.focus({ preventScroll: true });
    begin(event, how, box, onBox, onEnd);
  };
  const isWhole = box.width >= width && box.height >= height;
  const drawNew = (event: PointerEvent) => {
    // Enlarged, or one below the other, a finger moves the pages instead. The parts to pull still work.
    const isMoving =
      event.pointerType === 'touch' &&
      follows.ref.current?.closest('[data-enlarged=true], [data-editor]') !== null;
    if (!isMoving) hold(event, 'draw');
  };
  const pressKey = (event: KeyboardEvent) => {
    const way = ARROWS[event.key];
    if (way === undefined || onBox === undefined) return;
    event.preventDefault();
    const step = Math.max(1, Math.round(Math.max(width, height) * KEY_STEP));
    const by = { x: way.x * step, y: way.y * step };
    onBox((event.shiftKey ? resizeWithin : moveWithin)(box, by, rules));
  };
  const place = placeStyle(box, rules.area);
  return (
    <div class="box-layer" data-draws={onBox !== undefined} onPointerDown={drawNew} {...follows}>
      <div class="box-rest">
        <div style={place} data-round={isRound} />
      </div>
      <div
        ref={own}
        class="box-kept"
        data-box=""
        data-whole={isWhole || undefined}
        data-round={isRound}
        style={place}
        {...(onBox === undefined
          ? {}
          : {
              tabIndex: 0,
              role: 'group',
              'aria-label': label,
              'aria-describedby': describedBy,
              onKeyDown: pressKey,
              onKeyUp: ({ key }: KeyboardEvent) => {
                if (key in ARROWS) onEnd?.();
              },
              onPointerDown: (event: PointerEvent) => {
                // Over everything, it cannot move, and leaves no room beside it to draw.
                if (isWhole) drawNew(event);
                else hold(event, 'move');
              },
            })}
      >
        {children}
        {onBox !== undefined && <Grips onHold={hold} />}
      </div>
    </div>
  );
}
