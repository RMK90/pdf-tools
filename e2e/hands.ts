import type { Frame, Page } from '@playwright/test';

/** Fingers and pens on a page, in every browser. Places are those of the window, as "boundingBox" gives them. */
export interface Spot {
  readonly x: number;
  readonly y: number;
}
export interface Finger extends Spot {
  readonly id: number;
}
type Fingers = (now: readonly Finger[]) => Promise<void>;

/**
 * Says which fingers are on the screen now. Those that were not there before are put down, and those that are
 * missing are lifted. Chromium gets real ones. The others have no such input for tests, so they get the events, and
 * so does Chromium with `isMade`: from a test it can lift only all fingers at once.
 */
export async function fingers(
  page: Page,
  frame: Frame,
  { isMade = false }: { readonly isMade?: boolean } = {},
): Promise<Fingers> {
  let before: readonly Finger[] = [];
  const isChromium = page.context().browser()?.browserType().name() === 'chromium';
  const cdp = isChromium && !isMade ? await page.context().newCDPSession(page) : undefined;
  const send = async (kind: 'start' | 'move' | 'end', now: readonly Finger[]) => {
    if (cdp !== undefined) {
      const type = { start: 'touchStart', move: 'touchMove', end: 'touchEnd' } as const;
      if (kind === 'end' && now.length > 0) throw new Error('Lift one of them with "isMade".');
      await cdp.send('Input.dispatchTouchEvent', {
        type: type[kind],
        touchPoints: now.map(({ id, x, y }) => ({ id, x, y })),
      });
      return;
    }
    const around = await (await frame.frameElement()).boundingBox();
    const [left, top] = [around?.x ?? 0, around?.y ?? 0];
    await frame.evaluate(dispatch, {
      kind,
      now: now.map(({ id, x, y }) => ({ id, x: x - left, y: y - top })),
    });
  };
  return async (now) => {
    const stays = before.filter(({ id }) => now.some((one) => one.id === id));
    if (stays.length < before.length) await send('end', stays);
    // One after the other, as a hand puts them down.
    const known = now.filter(({ id }) => stays.some((one) => one.id === id));
    if (known.length > 0) await send('move', known);
    const down = [...known];
    for (const one of now.filter((finger) => !known.includes(finger))) {
      down.push(one);
      await send('start', down);
    }
    before = now;
  };
}

/** Runs in the frame. A finger belongs to what it was put down on until it is lifted. */
function dispatch({ kind, now }: { kind: 'start' | 'move' | 'end'; now: readonly Finger[] }): void {
  // WebKit on a computer has no such thing to make. What listens reads the same from a plain one.
  let hasTouch = true;
  try {
    new Touch({ identifier: 0, target: document.body });
  } catch {
    hasTouch = false;
  }
  const store = window as unknown as { fingersDown?: Map<number, Touch> };
  const before = (store.fingersDown ??= new Map<number, Touch>());
  const after = new Map<number, Touch>();
  for (const { id, x, y } of now) {
    const target = before.get(id)?.target ?? document.elementFromPoint(x, y) ?? document.body;
    const at = { clientX: x, clientY: y, screenX: x, screenY: y, pageX: x, pageY: y };
    const touch = { identifier: id, target, ...at };
    after.set(id, (hasTouch ? new Touch(touch) : touch) as Touch);
  }
  const changed =
    kind === 'start'
      ? [...after].filter(([id]) => !before.has(id)).map(([, one]) => one)
      : kind === 'end'
        ? [...before].filter(([id]) => !after.has(id)).map(([, one]) => one)
        : [...after.values()];
  store.fingersDown = after;
  const touches = [...after.values()];
  const pointer = { start: 'pointerdown', move: 'pointermove', end: 'pointerup' }[kind];
  for (const one of changed) {
    const { target, identifier, clientX, clientY } = one;
    const same = { bubbles: true, cancelable: true, composed: true };
    target.dispatchEvent(
      new PointerEvent(pointer, {
        ...{ ...same, clientX, clientY, pointerId: 100 + identifier, pointerType: 'touch' },
        ...{ isPrimary: identifier === 0, button: kind === 'move' ? -1 : 0 },
        buttons: kind === 'end' ? 0 : 1,
      }),
    );
  }
  const [first] = changed;
  if (first === undefined) return;
  const same = { bubbles: true, cancelable: true, composed: true };
  const lists = {
    ...{ touches, changedTouches: changed },
    targetTouches: touches.filter(({ target }) => target === first.target),
  };
  first.target.dispatchEvent(
    hasTouch
      ? new TouchEvent(`touch${kind}`, { ...same, ...lists })
      : Object.assign(new Event(`touch${kind}`, same), lists),
  );
}

/** Some steps between two places, the last one included. */
export const way = (from: Spot, to: Spot, steps = 6): Spot[] =>
  Array.from({ length: steps }, (_, at) => ({
    x: from.x + ((to.x - from.x) * (at + 1)) / steps,
    y: from.y + ((to.y - from.y) * (at + 1)) / steps,
  }));

/** One finger from one place to another. */
export async function dragFinger(page: Page, frame: Frame, from: Spot, to: Spot) {
  const hand = await fingers(page, frame);
  await hand([{ id: 0, ...from }]);
  for (const at of way(from, to)) await hand([{ id: 0, ...at }]);
  await hand([]);
}

/** Two fingers, each from one place to another. */
export async function pinch(
  page: Page,
  frame: Frame,
  from: readonly [Spot, Spot],
  to: readonly [Spot, Spot],
) {
  const hand = await fingers(page, frame);
  const both = (one: Spot, other: Spot) => [
    { id: 0, ...one },
    { id: 1, ...other },
  ];
  await hand(both(...from));
  const [first, second] = [way(from[0], to[0]), way(from[1], to[1])];
  for (const [at, one] of first.entries()) await hand(both(one, second[at] ?? to[1]));
  await hand([]);
}

/** Two places with a middle between them, this far apart on a slant. */
export const around = ({ x, y }: Spot, apart: number): readonly [Spot, Spot] => {
  const by = apart / 2 / Math.SQRT2;
  return [
    { x: x - by, y: y - by },
    { x: x + by, y: y + by },
  ];
};
