import type { RefObject } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { PageShape } from './pages.ts';
import { moveBox, type Box } from './placement.ts';
import { edgeSpeed, pinchBox, pullBox, type Handle, type Limits } from './placed-geometry.ts';
import { isPenDown, registerHold, type Finger } from './pinch.ts';
import { coveredIn } from './scroll-box.ts';

/** What a hand changed. */
export interface Change {
  /** It was put down on another page, and the box counts from that one. */
  readonly page?: number;
  /** Only its width was pulled, at a side: text breaks its lines anew instead of growing. */
  readonly isWidth?: boolean;
}

/** What can be held. */
export interface Holdable extends Omit<Limits, 'page'> {
  readonly key: number;
  readonly box: Box;
  /** Shown anew with every step, since its lines stay as thick as they are. Everything else is only stretched. */
  readonly isRedrawn?: boolean;
  /** It keeps its size. */
  readonly keepsSize?: boolean;
  /** It does not leave its page. */
  readonly staysOnPage?: boolean;
}

interface Hold {
  readonly thing: Holdable;
  readonly handle: Handle | undefined;
  /** Of the mouse or a pen. Fingers have their own way in, see "pinch.ts". */
  readonly pointer: number | undefined;
  /** As it was when it was taken hold of, and is still in the state of the tool. */
  readonly drawn: Box;
  /** Where the page was on the screen then, in pixels, and how far the view was scrolled. */
  readonly sheet: { readonly left: number; readonly top: number; readonly width: number };
  readonly scroller: HTMLElement | null;
  readonly scrolled: { readonly left: number; readonly top: number };
  readonly parts: readonly HTMLElement[];
  /** From here on the fingers count. Begins anew when one comes or goes. */
  base: {
    readonly box: Box;
    readonly at: readonly Finger[];
    readonly left: number;
    readonly top: number;
  };
  now: readonly Finger[];
  /** Where it would be put down. */
  box: Box;
  page: number | undefined;
  /** The same counted from its own page, which it may have left. */
  free: Box;
  /** A press that hardly moves is a click. */
  slack: number;
  isMoved: boolean;
  frame: number;
  time: number;
}

/** In pixels: what the mouse may move during a click, and a finger during a tap or after another one was lifted. */
const [CLICK, TAP] = [4, 8];

export interface Holding {
  /** For the mouse and a pen, on the press. */
  readonly begin: (event: PointerEvent, thing: Holdable, handle?: Handle) => void;
  /** For the layer, which takes the pointer. */
  readonly follows: Readonly<
    Record<'onPointerMove' | 'onPointerUp' | 'onPointerCancel', (event: PointerEvent) => void>
  >;
  /** The thing that is moving now, and for one that is drawn anew its box. */
  readonly held:
    { readonly key: number; readonly box?: Box; readonly isWidth: boolean } | undefined;
  /** Whether the last press became more than a click. */
  readonly hasMoved: () => boolean;
}

interface Setup {
  readonly layer: RefObject<HTMLElement | null>;
  readonly page: PageShape;
  readonly isStill: boolean;
  /** The thing that these fingers are on, if they may hold it. It is chosen then. */
  readonly takenBy: (
    fingers: readonly Finger[],
    target: Element,
  ) => { readonly thing: Holdable; readonly handle?: Handle | undefined } | undefined;
  /** The shape of another page as it is seen, for things that are dragged there. */
  readonly shapeOf: ((page: number) => PageShape | undefined) | undefined;
  readonly onChange: (key: number, box: Box, how: Change) => void;
  readonly onSettle: (() => void) | undefined;
  readonly onHold: ((isHeld: boolean) => void) | undefined;
}

/**
 * Moving and resizing things on a page, by mouse, pen or fingers (docs/tools/signing.md, "Handling"). While a hand
 * moves something, it is only shown elsewhere, once for each frame. The tool hears of it when the hand lets go, so
 * that one movement is one step for undo, and nothing else is drawn meanwhile.
 */
export function useHolding(setup: Setup): Holding {
  const latest = useRef(setup);
  latest.current = setup;
  const hold = useRef<Hold | undefined>(undefined);
  const wasMoved = useRef(false);
  const [held, setHeld] = useState<Holding['held']>();

  const start = (
    thing: Holdable,
    handle: Handle | undefined,
    pointer: number | undefined,
    at: readonly Finger[],
  ) => {
    const layer = latest.current.layer.current;
    if (layer === null) return;
    const { left, top, width } = layer.getBoundingClientRect();
    if (width === 0) return;
    const scroller = scrollerAround(layer);
    const scrolled = { left: scroller?.scrollLeft ?? 0, top: scroller?.scrollTop ?? 0 };
    wasMoved.current = false;
    hold.current = {
      ...{ thing, handle, pointer, drawn: thing.box, sheet: { left, top, width } },
      ...{ scroller, scrolled, box: thing.box, free: thing.box, page: undefined },
      parts: Array.from(layer.querySelectorAll<HTMLElement>(`[data-at="${String(thing.key)}"]`)),
      base: { box: thing.box, at, ...scrolled },
      ...{ now: at, slack: pointer === undefined ? TAP : CLICK, isMoved: false, frame: 0, time: 0 },
    };
  };

  /** How far the view has moved since the hold began. */
  const driftOf = ({ scroller, scrolled }: Hold) => ({
    x: (scroller?.scrollLeft ?? 0) - scrolled.left,
    y: (scroller?.scrollTop ?? 0) - scrolled.top,
  });

  /** Works out where it is now. */
  const work = (one: Hold) => {
    const { page, shapeOf } = latest.current;
    const { thing, handle, base, now, sheet } = one;
    const limits: Limits = { ...thing, page };
    const points = page.width / sheet.width;
    const moved = {
      x: (one.scroller?.scrollLeft ?? 0) - base.left,
      y: (one.scroller?.scrollTop ?? 0) - base.top,
    };
    const [from, to] = [base.at[0], now[0]];
    if (from === undefined || to === undefined) return;
    const [from2, to2] = [base.at[1], now[1]];
    one.page = undefined;
    if (from2 !== undefined && to2 !== undefined) {
      const apart = (a: Finger, b: Finger) => Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      // On the page as it lay on the screen at the base, so that a scrolled view counts.
      const drift = driftOf(one);
      const spot = (a: Finger, b: Finger, by: { readonly x: number; readonly y: number }) => ({
        x: ((a.x + b.x) / 2 - sheet.left + by.x) * points,
        y: ((a.y + b.y) / 2 - sheet.top + by.y) * points,
      });
      const before = { x: drift.x - moved.x, y: drift.y - moved.y };
      one.box = pinchBox(
        base.box,
        {
          scale: thing.keepsSize === true ? 1 : apart(to, to2) / apart(from, from2),
          from: spot(from, from2, before),
          to: spot(to, to2, drift),
        },
        limits,
      );
      return;
    }
    const by = { x: (to.x - from.x + moved.x) * points, y: (to.y - from.y + moved.y) * points };
    if (handle !== undefined) {
      one.box = pullBox(base.box, handle, by, limits);
      return;
    }
    one.free = { ...base.box, x: base.box.x + by.x, y: base.box.y + by.y };
    const other =
      shapeOf === undefined || thing.staysOnPage === true ? undefined : otherPage(one, to);
    if (other === undefined) {
      one.box = moveBox(base.box, by, page);
      return;
    }
    const shape = shapeOf?.(other.number);
    if (shape === undefined) return;
    const drift = driftOf(one);
    const there = shape.width / other.box.width;
    const { box } = base;
    // No larger than that page, which can be a smaller one.
    const fits = Math.min(1, shape.width / box.width, shape.height / box.height);
    const wanted = {
      x: (sheet.left - drift.x + (box.x + by.x) / points - other.box.left) * there,
      y: (sheet.top - drift.y + (box.y + by.y) / points - other.box.top) * there,
      ...{ width: box.width * fits, height: box.height * fits },
    };
    one.box = moveBox(wanted, { x: 0, y: 0 }, shape);
    one.page = other.number;
  };

  /** The page under the pointer, if it is not the one on which the thing lies. Between two, the nearer one. */
  const otherPage = ({ sheet, ...one }: Hold, { y }: Finger) => {
    const { page, layer } = latest.current;
    const own = layer.current?.closest<HTMLElement>('.stage-page');
    const top = sheet.top - driftOf({ sheet, ...one }).y;
    const bottom = top + (sheet.width * page.height) / page.width;
    if (!own || (y >= top && y <= bottom)) return undefined;
    const far = (from: number, to: number) => Math.max(from - y, 0, y - to);
    let best = { far: far(top, bottom), sheet: own, box: own.getBoundingClientRect() };
    for (const sheet of one.scroller?.querySelectorAll<HTMLElement>('.stage-page') ?? []) {
      if (sheet === own) continue;
      const box = sheet.getBoundingClientRect();
      if (far(box.top, box.bottom) < best.far) best = { far: far(box.top, box.bottom), sheet, box };
    }
    const number = Number(best.sheet.dataset['number']);
    return best.sheet === own || Number.isNaN(number) ? undefined : { number, box: best.box };
  };

  /** Shows it there, without a word to the tool. */
  const show = (one: Hold) => {
    const { page, layer } = latest.current;
    const { thing, drawn, box, sheet } = one;
    if (thing.isRedrawn === true || isSide(one.handle)) {
      const isWidth = isSide(one.handle);
      if (one.page === undefined) {
        for (const part of one.parts) part.style.transform = '';
        setHeld({ key: thing.key, box, isWidth });
        return;
      }
    }
    const pixels = sheet.width / page.width;
    let place = { x: box.x * pixels, y: box.y * pixels, width: box.width * pixels };
    if (one.page !== undefined) {
      const there = one.scroller
        ?.querySelector(`.stage-page[data-number="${String(one.page)}"]`)
        ?.getBoundingClientRect();
      const shape = latest.current.shapeOf?.(one.page);
      const own = layer.current?.getBoundingClientRect();
      if (there === undefined || shape === undefined || own === undefined) return;
      const other = there.width / shape.width;
      place = {
        x: there.left - own.left + box.x * other,
        y: there.top - own.top + box.y * other,
        width: box.width * other,
      };
      if (thing.isRedrawn === true) setHeld({ key: thing.key, isWidth: false });
    }
    const scale = place.width / (drawn.width * pixels);
    const [x, y] = [place.x - drawn.x * pixels, place.y - drawn.y * pixels];
    for (const part of one.parts) {
      part.style.transform = `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)})`;
      // What belongs to the hand and not to the thing keeps its size.
      part.style.setProperty('--held-scale', String(scale));
    }
  };

  const step = (time: number) => {
    const one = hold.current;
    if (one === undefined) return;
    one.frame = 0;
    const passed = one.time === 0 ? 0 : Math.min(time - one.time, 50) / 1000;
    one.time = time;
    const isScrolling = scrollAtEdge(one, passed);
    work(one);
    show(one);
    if (isScrolling) one.frame = requestAnimationFrame(step);
    else one.time = 0;
  };
  /** Whether the view goes on by itself. */
  const scrollAtEdge = ({ scroller, base, now }: Hold, passed: number) => {
    const [from, to] = [base.at[0], now[0]];
    if (scroller === null || from === undefined || to === undefined || now.length > 1) return false;
    const { left, top, right, bottom } = scroller.getBoundingClientRect();
    const covered = coveredIn(scroller);
    const down = edgeSpeed(to.y, from.y, top + covered.start, bottom - covered.end);
    const across = edgeSpeed(to.x, from.x, left, right);
    const before = [scroller.scrollLeft, scroller.scrollTop] as const;
    const canScroll =
      (down < 0 && before[1] > 0) ||
      (down > 0 && before[1] < scroller.scrollHeight - scroller.clientHeight - 1) ||
      (across < 0 && before[0] > 0) ||
      (across > 0 && before[0] < scroller.scrollWidth - scroller.clientWidth - 1);
    if (!canScroll) return false;
    // Whole pixels, since some browsers forget the rest of one.
    const whole = (speed: number) => Math.sign(speed) * Math.ceil(Math.abs(speed) * passed);
    if (down !== 0) scroller.scrollTop += whole(down);
    if (across !== 0) scroller.scrollLeft += whole(across);
    return true;
  };
  const isFar = ({ base, now, slack }: Hold) =>
    now.some(({ x, y }, at) => {
      const from = base.at[at];
      return from !== undefined && Math.hypot(x - from.x, y - from.y) >= slack;
    });
  /** Whether it moves now. */
  const moveTo = (one: Hold, now: readonly Finger[]): boolean => {
    one.now = now;
    if (one.slack > 0) {
      if (!isFar(one)) return one.isMoved;
      one.slack = 0;
    }
    if (!one.isMoved) {
      one.isMoved = true;
      wasMoved.current = true;
      setHeld({ key: one.thing.key, isWidth: isSide(one.handle) });
      latest.current.onHold?.(true);
      // Whoever pulls something has no words in mind.
      getSelection()?.removeAllRanges();
    }
    one.frame ||= requestAnimationFrame(step);
    return true;
  };
  const stop = (isKept: boolean) => {
    const one = hold.current;
    if (one === undefined) return;
    hold.current = undefined;
    cancelAnimationFrame(one.frame);
    if (!one.isMoved) return;
    if (isKept) work(one);
    const { onChange, onSettle, onHold } = latest.current;
    for (const part of one.parts) {
      part.style.transform = '';
      part.style.removeProperty('--held-scale');
    }
    setHeld(undefined);
    onHold?.(false);
    if (!isKept) return;
    const { box, drawn, page, thing, handle } = one;
    const isSame = page === undefined && SIDES_OF_BOX.every((side) => box[side] === drawn[side]);
    if (!isSame) {
      onChange(thing.key, box, {
        ...(page === undefined ? {} : { page }),
        ...(isSide(handle) ? { isWidth: true } : {}),
      });
    }
    onSettle?.();
  };

  // Registered once, and always up to date through this.
  const acts = useRef({ start, moveTo, stop });
  acts.current = { start, moveTo, stop };
  useLayoutEffect(() => {
    if (setup.isStill) return undefined;
    return registerHold({
      layer: () => latest.current.layer.current,
      takes: (fingers, target) => {
        // The mouse has it.
        if (hold.current !== undefined) return false;
        const taken = latest.current.takenBy(fingers, target);
        if (taken === undefined) return false;
        acts.current.start(taken.thing, taken.handle, undefined, fingers);
        return true;
      },
      goOn: (fingers) => {
        const one = hold.current;
        if (one === undefined) return;
        const { scroller, isMoved, base } = one;
        const isLike = (finger: Finger, at: number) => finger.id === base.at[at]?.id;
        if (fingers.length === base.at.length && fingers.every(isLike)) return;
        // Over another page, a second finger waits until the first one has put the thing down.
        if (one.page !== undefined && fingers[0]?.id === base.at[0]?.id) return;
        one.base = {
          ...{ box: one.page === undefined ? one.box : one.free, at: fingers },
          ...{ left: scroller?.scrollLeft ?? 0, top: scroller?.scrollTop ?? 0 },
        };
        one.now = fingers;
        // Two fingers are never lifted at once, and what remains of them is not meant to move anything.
        one.slack = isMoved && fingers.length > 1 ? 0 : TAP;
      },
      move: (fingers) => {
        const one = hold.current;
        return one !== undefined && acts.current.moveTo(one, fingers);
      },
      letGo: (isKept) => {
        if (hold.current?.pointer === undefined) acts.current.stop(isKept);
      },
    });
  }, [setup.isStill]);

  const isHeld = held !== undefined;
  // Before the next picture: Escape can follow at once.
  useLayoutEffect(() => {
    if (!isHeld) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      acts.current.stop(false);
    };
    // A wheel can turn while something is held, and the thing stays under the pointer.
    const onScroll = () => {
      const one = hold.current;
      if (one?.isMoved === true) one.frame ||= requestAnimationFrame(step);
    };
    document.addEventListener('keydown', onKeyDown, { capture: true });
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener('keydown', onKeyDown, { capture: true });
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [isHeld]);
  useEffect(
    () => () => {
      cancelAnimationFrame(hold.current?.frame ?? 0);
      hold.current = undefined;
    },
    [],
  );

  const fingerOf = ({ pointerId, clientX, clientY }: PointerEvent): Finger => ({
    ...{ id: pointerId, x: clientX, y: clientY },
  });
  const isOwn = (event: PointerEvent) =>
    hold.current?.pointer !== undefined && hold.current.pointer === event.pointerId;
  return {
    begin: (event, thing, handle) => {
      if (hold.current !== undefined) stop(false);
      // A pen can have been lifted over another window.
      if (event.pointerType === 'mouse' && isPenDown()) return;
      setup.layer.current?.setPointerCapture(event.pointerId);
      start(thing, handle, event.pointerId, [fingerOf(event)]);
    },
    follows: {
      onPointerMove: (event) => {
        if (isOwn(event) && hold.current !== undefined) moveTo(hold.current, [fingerOf(event)]);
      },
      onPointerUp: (event) => {
        if (!isOwn(event) || hold.current === undefined) return;
        if (hold.current.isMoved) hold.current.now = [fingerOf(event)];
        stop(true);
      },
      onPointerCancel: (event) => {
        if (isOwn(event)) stop(false);
      },
    },
    held,
    hasMoved: () => wasMoved.current,
  };
}

const SIDES_OF_BOX = ['x', 'y', 'width', 'height'] as const;
const isSide = (handle: Handle | undefined) => handle === 'left' || handle === 'right';

/** What moves the page when it is scrolled. The page of the tool as a whole never does that under a hand. */
const scrollerAround = (layer: HTMLElement): HTMLElement | null =>
  layer.closest<HTMLElement>('.stage-scroller');
