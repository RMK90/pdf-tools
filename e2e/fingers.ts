import type { Frame, Locator, Page } from '@playwright/test';

/**
 * Fingers on the glass, for tests with `hasTouch`. In Chromium they are real touches of the browser (CDP), so that it
 * scrolls, zooms and takes a gesture away as on a phone. Firefox and WebKit have no such way. There the events of a
 * touch are made in the page: pointer events and touch events, with capture, to what lies under each finger. So in
 * those two nothing scrolls by itself, and `touch-action` is not tried. Say so where a test depends on it.
 */

/** In pixels of the browser's window, also for what is in the tool frame. */
export interface Spot {
  readonly x: number;
  readonly y: number;
}

/** The middle of something, or a place in it from its upper left corner. */
export async function spotOn(what: Locator, inside?: Spot): Promise<Spot> {
  const box = await what.boundingBox();
  if (box === null) throw new Error('There is nothing to put a finger on');
  return inside === undefined
    ? { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    : { x: box.x + inside.x, y: box.y + inside.y };
}

export interface Fingers {
  /** Puts a finger down, or moves the one that is down. */
  readonly put: (id: number, at: Spot) => Promise<void>;
  /** Several at once, as the glass reports them. */
  readonly putAll: (at: Readonly<Record<number, Spot>>) => Promise<void>;
  /** One of several. Real ones can only be lifted together, so that needs `isMade`. */
  readonly lift: (id: number) => Promise<void>;
  readonly liftAll: () => Promise<void>;
  /** The phone takes the gesture away, as when a call comes in. */
  readonly cancel: () => Promise<void>;
}

/** With `isMade`, Chromium gets made events as well. */
export async function fingersOn(
  page: Page,
  { isMade = false }: { readonly isMade?: boolean } = {},
): Promise<Fingers> {
  const engine = page.context().browser()?.browserType().name();
  return engine === 'chromium' && !isMade ? realFingers(page) : madeFingers(page);
}

async function realFingers(page: Page): Promise<Fingers> {
  const session = await page.context().newCDPSession(page);
  const down = new Map<number, Spot>();
  const points = () => Array.from(down, ([id, { x, y }]) => ({ id, x, y }));
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel') =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchCancel' ? [] : points(),
    });
  const putAll: Fingers['putAll'] = async (at) => {
    const all = Object.entries(at).map(([id, spot]) => [Number(id), spot] as const);
    for (const isNew of [false, true]) {
      const some = all.filter(([id]) => down.has(id) !== isNew);
      if (some.length === 0) continue;
      for (const [id, spot] of some) down.set(id, spot);
      await send(isNew ? 'touchStart' : 'touchMove');
    }
  };
  return {
    putAll,
    put: (id, at) => putAll({ [id]: at }),
    lift: async (id) => {
      down.delete(id);
      if (down.size > 0) throw new Error('Real fingers are lifted together. Use "isMade".');
      await send('touchEnd');
    },
    liftAll: async () => {
      down.clear();
      await send('touchEnd');
    },
    cancel: async () => {
      down.clear();
      await send('touchCancel');
    },
  };
}

type Made = {
  readonly type: 'put' | 'lift' | 'cancel';
  readonly at: Readonly<Record<number, Spot>>;
};

/** The frame that lies under a place, and the place in it. */
async function frameAt(page: Page, at: Spot): Promise<{ frame: Frame; from: Spot }> {
  for (const frame of page.frames()) {
    if (frame.parentFrame() !== page.mainFrame()) continue;
    const box = await (await frame.frameElement()).boundingBox();
    if (box === null) continue;
    const isIn =
      at.x >= box.x && at.x < box.x + box.width && at.y >= box.y && at.y < box.y + box.height;
    if (!isIn) continue;
    // Its border is not part of the page in it.
    const inner = await (
      await frame.frameElement()
    ).evaluate((element) => {
      const { clientLeft, clientTop } = element as HTMLElement;
      return { x: clientLeft, y: clientTop };
    });
    return { frame, from: { x: box.x + inner.x, y: box.y + inner.y } };
  }
  return { frame: page.mainFrame(), from: { x: 0, y: 0 } };
}

function madeFingers(page: Page): Fingers {
  let place: { frame: Frame; from: Spot } | undefined;
  const ids = new Set<number>();
  const send = async (type: Made['type'], at: Readonly<Record<number, Spot>>) => {
    const first = Object.values(at)[0];
    if (place === undefined && first !== undefined) place = await frameAt(page, first);
    if (place === undefined) return;
    const { frame, from } = place;
    const inFrame = Object.fromEntries(
      Object.entries(at).map(([id, { x, y }]) => [id, { x: x - from.x, y: y - from.y }]),
    );
    await frame.evaluate(dispatch, { type, at: inFrame });
  };
  const putAll: Fingers['putAll'] = async (at) => {
    for (const id of Object.keys(at)) ids.add(Number(id));
    await send('put', at);
  };
  return {
    putAll,
    put: (id, at) => putAll({ [id]: at }),
    lift: async (id) => {
      ids.delete(id);
      await send('lift', { [id]: { x: 0, y: 0 } });
      if (ids.size === 0) place = undefined;
    },
    liftAll: async () => {
      await send('lift', Object.fromEntries([...ids].map((id) => [id, { x: 0, y: 0 }])));
      ids.clear();
      place = undefined;
    },
    cancel: async () => {
      await send('cancel', {});
      ids.clear();
      place = undefined;
    },
  };
}

/** Runs in the page. What is down is kept there from one call to the next. */
function dispatch({ type, at }: Made): void {
  interface Finger {
    x: number;
    y: number;
    readonly target: Element;
    readonly id: number;
  }
  interface Glass {
    readonly fingers: Map<number, Finger>;
    readonly held: Map<number, Element>;
  }
  type Capture<Result> = (this: Element, pointer: number) => Result;
  const home = globalThis as unknown as { madeGlass?: Glass };
  // Not a number that a real pointer of these browsers has.
  const pointerOf = (id: number) => 9000 + id;
  if (home.madeGlass === undefined) {
    const held = new Map<number, Element>();
    home.madeGlass = { fingers: new Map(), held };
    // The browser knows nothing of these pointers, and would refuse to capture them.
    const own = Element.prototype;
    const setPointerCapture = Reflect.get(own, 'setPointerCapture') as Capture<void>;
    const releasePointerCapture = Reflect.get(own, 'releasePointerCapture') as Capture<void>;
    const hasPointerCapture = Reflect.get(own, 'hasPointerCapture') as Capture<boolean>;
    own.setPointerCapture = function (pointer) {
      if (pointer >= 9000) held.set(pointer, this);
      else setPointerCapture.call(this, pointer);
    };
    own.releasePointerCapture = function (pointer) {
      if (pointer >= 9000) held.delete(pointer);
      else releasePointerCapture.call(this, pointer);
    };
    own.hasPointerCapture = function (pointer) {
      return pointer >= 9000 ? held.get(pointer) === this : hasPointerCapture.call(this, pointer);
    };
  }
  const { fingers, held } = home.madeGlass;

  const sendPointer = (name: string, { id, x, y, target }: Finger) => {
    const captured = held.get(pointerOf(id));
    const to = captured?.isConnected === true ? captured : target;
    to.dispatchEvent(
      new PointerEvent(name, {
        bubbles: true,
        cancelable: true,
        composed: true,
        pointerId: pointerOf(id),
        pointerType: 'touch',
        isPrimary: [...fingers.keys()][0] === id,
        clientX: x,
        clientY: y,
        button: name === 'pointermove' ? -1 : 0,
        buttons: name === 'pointerup' || name === 'pointercancel' ? 0 : 1,
        pressure: name === 'pointerup' ? 0 : 0.5,
        width: 24,
        height: 24,
      }),
    );
  };
  const touchOf = ({ id, x, y, target }: Finger) => ({
    identifier: id,
    target,
    clientX: x,
    clientY: y,
    pageX: x + scrollX,
    pageY: y + scrollY,
    screenX: x,
    screenY: y,
  });
  const sendTouch = (name: string, changed: readonly Finger[]) => {
    const now = [...fingers.values()];
    for (const target of new Set(changed.map((finger) => finger.target))) {
      // Desktop WebKit has no constructor for touches, so the lists are put onto a plain event.
      const event = new Event(name, { bubbles: true, cancelable: true, composed: true });
      const lists = {
        touches: now.map(touchOf),
        targetTouches: now.filter((finger) => finger.target === target).map(touchOf),
        changedTouches: changed.filter((finger) => finger.target === target).map(touchOf),
      };
      for (const [list, value] of Object.entries(lists))
        Object.defineProperty(event, list, { value });
      target.dispatchEvent(event);
    }
  };

  if (type === 'put') {
    const [moved, fresh]: [Finger[], Finger[]] = [[], []];
    for (const [key, { x, y }] of Object.entries(at)) {
      const id = Number(key);
      const old = fingers.get(id);
      if (old !== undefined) {
        old.x = x;
        old.y = y;
        moved.push(old);
      } else {
        const target = document.elementFromPoint(x, y) ?? document.documentElement;
        const finger = { id, x, y, target };
        fingers.set(id, finger);
        fresh.push(finger);
      }
    }
    for (const finger of moved) sendPointer('pointermove', finger);
    if (moved.length > 0) sendTouch('touchmove', moved);
    for (const finger of fresh) sendPointer('pointerdown', finger);
    if (fresh.length > 0) sendTouch('touchstart', fresh);
  } else {
    const isCancel = type === 'cancel';
    const gone = [...fingers.values()].filter(({ id }) => isCancel || id in at);
    for (const finger of gone) {
      sendPointer(isCancel ? 'pointercancel' : 'pointerup', finger);
      held.delete(pointerOf(finger.id));
    }
    for (const { id } of gone) fingers.delete(id);
    if (gone.length > 0) sendTouch(isCancel ? 'touchcancel' : 'touchend', gone);
  }
}

/** A share of the way from one place to another. */
export const between = (from: Spot, to: Spot, share: number): Spot => ({
  x: from.x + (to.x - from.x) * share,
  y: from.y + (to.y - from.y) * share,
});

/** One finger from here to there. `hold` is how long it rests first, in ms, and `rest` before it is lifted. */
export async function dragTouch(
  page: Page,
  from: Spot,
  to: Spot,
  { steps = 10, hold = 0, rest = 0 } = {},
): Promise<void> {
  const fingers = await fingersOn(page);
  await fingers.put(0, from);
  if (hold > 0) await page.waitForTimeout(hold);
  for (let step = 1; step <= steps; step++) await fingers.put(0, between(from, to, step / steps));
  if (rest > 0) await page.waitForTimeout(rest);
  await fingers.lift(0);
}

/**
 * Two fingers around a place, `from` pixels apart, and then `to`. The place stays between them. `angle` in degrees: 0
 * lies along a line of text.
 */
export async function pinch(
  page: Page,
  {
    on,
    from,
    to,
    angle = 0,
    steps = 12,
  }: {
    readonly on: Spot;
    readonly from: number;
    readonly to: number;
    readonly angle?: number;
    readonly steps?: number;
  },
): Promise<void> {
  const fingers = await fingersOn(page);
  const turn = (angle * Math.PI) / 180;
  const at = (apart: number) => {
    const by = { x: (Math.cos(turn) * apart) / 2, y: (Math.sin(turn) * apart) / 2 };
    return { 0: { x: on.x - by.x, y: on.y - by.y }, 1: { x: on.x + by.x, y: on.y + by.y } };
  };
  await fingers.putAll(at(from));
  for (let step = 1; step <= steps; step++)
    await fingers.putAll(at(from + ((to - from) * step) / steps));
  await fingers.liftAll();
}

/** Two fingers, each from one place to another: a pinch that wanders, or two that scroll. */
export async function slideTwo(
  page: Page,
  from: readonly [Spot, Spot],
  to: readonly [Spot, Spot],
  steps = 8,
): Promise<void> {
  const fingers = await fingersOn(page);
  await fingers.putAll({ 0: from[0], 1: from[1] });
  for (let step = 1; step <= steps; step++)
    await fingers.putAll({
      0: between(from[0], to[0], step / steps),
      1: between(from[1], to[1], step / steps),
    });
  await fingers.liftAll();
}

/** Rests on one place, and may then go on to another before it is lifted. */
export async function longPress(
  page: Page,
  at: Spot,
  { ms = 700, to }: { readonly ms?: number; readonly to?: Spot } = {},
): Promise<void> {
  await dragTouch(page, at, to ?? at, { hold: ms, steps: to === undefined ? 0 : 10 });
}

/** Two taps in one place, as quick as a hand makes them. Real ones in every engine. */
export async function doubleTap(page: Page, at: Spot): Promise<void> {
  await page.touchscreen.tap(at.x, at.y);
  await page.touchscreen.tap(at.x, at.y);
}
