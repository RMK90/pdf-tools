import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  dragBox,
  GRIPS,
  moveWithin,
  pinchWithin,
  resizeWithin,
  type BoxRules,
  type Grip,
  type Hold,
  type Point,
} from './box-drag.ts';
import { scrollAtEdge, scrollerAround } from './edge-scroll.ts';
import { placeStyle } from './page-stage.tsx';
import { isPenDown, registerHold, type Finger } from './pinch.ts';
import { heldByTwo } from './placed-geometry.ts';
import type { Box } from './placement.ts';

/** What is done with a box while it is held. */
interface Held {
  readonly box: Box;
  readonly onBox: (box: Box) => void;
  /** One pull is over. Not kept: the device took the pointer away, or a second finger came while drawing. */
  readonly onEnd?: ((isKept: boolean) => void) | undefined;
}
/** A place in the window, in pixels. */
interface Spot {
  readonly x: number;
  readonly y: number;
}
interface Started extends Held {
  readonly pointer: number;
  readonly type: string;
  readonly hold: Hold;
  readonly from: Point;
  readonly rules: BoxRules;
  readonly began: Spot;
  /** Where the pointer is, as last heard of. */
  at: Spot;
  /** What it is now. */
  now: Box;
  isMoved: boolean;
  frame: number;
  time: number;
}
interface Pinched extends Held {
  readonly rules: BoxRules;
  /** Counted from here: begins anew when a finger comes or goes. Undefined once one was lifted. */
  base: { readonly box: Box; readonly apart: number; readonly middle: Point } | undefined;
  now: Box;
  fingers: readonly Finger[];
  frame: number;
}

const apartOf = ([one, other]: readonly Finger[]) =>
  one === undefined || other === undefined
    ? 1
    : Math.max(1, Math.hypot(one.x - other.x, one.y - other.y));
const middleOf = ([one, other]: readonly Finger[]): Spot => ({
  x: ((one?.x ?? 0) + (other?.x ?? 0)) / 2,
  y: ((one?.y ?? 0) + (other?.y ?? 0)) / 2,
});

/**
 * Lets the pointer pull boxes on a layer that covers a page or a picture. The layer holds the pointer
 * from the press to the release and is never replaced meanwhile, so that no movement is lost. Once for each picture
 * of the screen the box is told anew. Near the edge of the view, the view goes on.
 *
 * Two fingers on the box that `chosen` names resize it. Beside it, or while something is drawn, they are for the page
 * (docs/tools/signing.md, "Handling").
 */
export function useBoxDrag(rules: BoxRules, chosen?: () => Held | undefined) {
  const layer = useRef<HTMLDivElement>(null);
  // Not in the state: a movement may come before what the last one changed is shown.
  const started = useRef<Started | undefined>(undefined);
  const pinched = useRef<Pinched | undefined>(undefined);
  const [isHeld, setIsHeld] = useState(false);
  const latest = useRef({ rules, chosen });
  latest.current = { rules, chosen };

  const placeAt = (at: Spot, { area: own }: BoxRules): Point => {
    const area = layer.current?.getBoundingClientRect();
    if (area === undefined || area.width === 0) return { x: 0, y: 0 };
    return {
      x: ((at.x - area.left) / area.width) * own.width,
      y: ((at.y - area.top) / area.height) * own.height,
    };
  };
  const placeOf = ({ clientX, clientY }: PointerEvent): Point =>
    placeAt({ x: clientX, y: clientY }, rules);

  const show = (drag: Started) => {
    const box = dragBox({
      ...{ ...drag.rules, hold: drag.hold, start: drag.box, from: drag.from },
      to: placeAt(drag.at, drag.rules),
    });
    if (box === undefined) return;
    drag.now = box;
    drag.onBox(box);
  };
  const step = (time: number) => {
    const drag = started.current;
    if (drag === undefined) return;
    drag.frame = 0;
    const passed = drag.time === 0 ? 0 : Math.min(time - drag.time, 50) / 1000;
    const goesOn = scrollAtEdge(scrollerAround(layer.current), drag.began, drag.at, passed);
    drag.time = goesOn ? time : 0;
    show(drag);
    if (goesOn) drag.frame = requestAnimationFrame(step);
  };
  const stop = (isKept: boolean) => {
    const drag = started.current;
    if (drag === undefined) return;
    started.current = undefined;
    cancelAnimationFrame(drag.frame);
    if (isKept && drag.isMoved) show(drag);
    setIsHeld(false);
    drag.onEnd?.(isKept);
  };
  const begin = (
    event: PointerEvent,
    hold: Hold,
    box: Box,
    onBox: (box: Box) => void,
    onEnd?: (isKept: boolean) => void,
  ) => {
    event.stopPropagation();
    if (event.button !== 0) return;
    // The hand that holds a pen may have touched the screen first. A second finger does not take over.
    if (event.pointerType === 'pen' && started.current?.type === 'touch') stop(false);
    if (started.current !== undefined || pinched.current !== undefined) return;
    if (event.pointerType === 'touch' && isPenDown()) return;
    layer.current?.setPointerCapture(event.pointerId);
    const at = { x: event.clientX, y: event.clientY };
    started.current = {
      ...{ pointer: event.pointerId, type: event.pointerType, hold, box, onBox, onEnd, rules },
      ...{ from: placeOf(event), began: at, at, now: box, isMoved: false, frame: 0, time: 0 },
    };
  };

  /** Two fingers on a box. */
  const showPinch = () => {
    const pinch = pinched.current;
    if (pinch === undefined) return;
    pinch.frame = 0;
    if (pinch.base === undefined) return;
    const { base, fingers } = pinch;
    pinch.now = pinchWithin(
      base.box,
      {
        scale: apartOf(fingers) / base.apart,
        from: base.middle,
        to: placeAt(middleOf(fingers), pinch.rules),
      },
      pinch.rules,
    );
    pinch.onBox(pinch.now);
  };
  const takes = (fingers: readonly Finger[], target: Element): boolean => {
    const [one, other] = fingers;
    const area = layer.current?.getBoundingClientRect();
    if (one === undefined || other === undefined || area === undefined) return false;
    if (layer.current?.contains(target) !== true) return false;
    const drag = started.current;
    const { rules: now } = latest.current;
    let held: Held | undefined;
    if (drag?.isMoved === true && drag.hold !== 'draw') {
      // What one finger began goes on with two, and stays one step.
      started.current = undefined;
      cancelAnimationFrame(drag.frame);
      held = { ...drag, box: drag.now };
    } else {
      stop(false);
      held = latest.current.chosen?.();
      if (held === undefined) return false;
      const scale = area.width / now.area.width;
      const { box } = held;
      const seen = {
        ...{ x: area.left + box.x * scale, y: area.top + box.y * scale },
        ...{ width: box.width * scale, height: box.height * scale },
      };
      const view = scrollerAround(layer.current)?.getBoundingClientRect() ?? area;
      // What fills most of the view leaves no room for two fingers beside it.
      const isLarge = seen.width * seen.height > (view.width * view.height) / 2;
      const things = [{ key: 0, box: seen }];
      if (isLarge || heldByTwo(things, [one, other], 0, view) === undefined) return false;
    }
    const { box, onBox, onEnd } = held;
    pinched.current = {
      box,
      onBox,
      onEnd,
      rules: now,
      base: undefined,
      now: box,
      fingers,
      frame: 0,
    };
    setIsHeld(true);
    return true;
  };
  const goOn = (fingers: readonly Finger[]): boolean => {
    const pinch = pinched.current;
    if (pinch === undefined) return false;
    if (pinch.frame !== 0) {
      cancelAnimationFrame(pinch.frame);
      showPinch();
    }
    pinch.fingers = fingers;
    // What remains of two fingers is not meant to move anything.
    pinch.base =
      fingers.length < 2
        ? undefined
        : {
            ...{ box: pinch.now, apart: apartOf(fingers) },
            middle: placeAt(middleOf(fingers), pinch.rules),
          };
    return true;
  };
  const acts = useRef({ takes, goOn, showPinch });
  acts.current = { takes, goOn, showPinch };
  const canPinch = chosen !== undefined;
  useEffect(() => {
    if (!canPinch) return undefined;
    return registerHold({
      layer: () => layer.current,
      takes: (fingers, target) => acts.current.takes(fingers, target),
      goOn: (fingers) => acts.current.goOn(fingers),
      move: (fingers) => {
        const pinch = pinched.current;
        if (pinch === undefined) return false;
        pinch.fingers = fingers;
        pinch.frame ||= requestAnimationFrame(() => {
          acts.current.showPinch();
        });
        return true;
      },
      letGo: (isKept) => {
        const pinch = pinched.current;
        if (pinch === undefined) return;
        cancelAnimationFrame(pinch.frame);
        // Both fingers can go at once, before the screen has shown where they came to.
        if (isKept && pinch.frame !== 0) acts.current.showPinch();
        pinched.current = undefined;
        setIsHeld(false);
        pinch.onEnd?.(isKept);
      },
    });
  }, [canPinch]);
  useEffect(
    () => () => {
      cancelAnimationFrame(started.current?.frame ?? 0);
      cancelAnimationFrame(pinched.current?.frame ?? 0);
    },
    [],
  );

  return {
    layer,
    placeOf,
    begin,
    /** A box is being moved or resized, or drawn. */
    isHeld,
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
        drag.at = { x: event.clientX, y: event.clientY };
        if (!drag.isMoved) {
          drag.isMoved = true;
          setIsHeld(true);
        }
        drag.frame ||= requestAnimationFrame(step);
      },
      onPointerUp: (event: PointerEvent) => {
        if (started.current?.pointer === event.pointerId) stop(true);
      },
      onPointerCancel: (event: PointerEvent) => {
        if (started.current?.pointer === event.pointerId) stop(false);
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
  const { begin, follows } = useBoxDrag(rules, () =>
    onBox === undefined ? undefined : { box, onBox, onEnd },
  );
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
