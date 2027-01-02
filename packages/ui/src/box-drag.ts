import type { Box } from './placement.ts';

/** What can be pulled: the corners and the edges. Left is left in every language here. */
export const GRIPS = [
  'top-left',
  'top',
  'top-right',
  'left',
  'right',
  'bottom-left',
  'bottom',
  'bottom-right',
] as const;
export type Grip = (typeof GRIPS)[number];
/** What a pointer that is down does. */
export type Hold = Grip | 'move' | 'draw';

export interface Point {
  readonly x: number;
  readonly y: number;
}
interface Size {
  readonly width: number;
  readonly height: number;
}

/** How boxes behave on a page or a picture. All sizes are in its own unit. */
export interface BoxRules {
  readonly area: Size;
  /** No box gets thinner, and a press that moves less than half of it draws nothing. */
  readonly least: number;
  /** Width by height. Undefined if any shape will do. */
  readonly ratio?: number | undefined;
  /** Whether a box begins and ends on whole numbers. */
  readonly isWhole?: boolean;
}

interface Drag extends BoxRules {
  readonly hold: Hold;
  /** The box as it was when the pointer went down. */
  readonly start: Box;
  readonly from: Point;
  readonly to: Point;
}

const between = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(value, most));

/** The box for where the pointer is now. Undefined for a drawing that is hardly anything. */
export function dragBox({ hold, start, from, to, ...rules }: Drag): Box | undefined {
  const { area } = rules;
  const by = { x: to.x - from.x, y: to.y - from.y };
  if (hold === 'move') return moveWithin(start, by, rules);
  if (hold === 'draw') return draw(from, to, rules);

  // The side across from the one that is pulled stays where it is.
  const [isLeft, isTop] = [hold.endsWith('left'), hold.startsWith('top')];
  const [pullsX, pullsY] = [isLeft || hold.endsWith('right'), isTop || hold.startsWith('bottom')];
  const [right, bottom] = [start.x + start.width, start.y + start.height];
  const room = {
    width: isLeft ? right : area.width - start.x,
    height: isTop ? bottom : area.height - start.y,
  };
  const wanted = {
    width: pullsX ? start.width + (isLeft ? -by.x : by.x) : start.width,
    height: pullsY ? start.height + (isTop ? -by.y : by.y) : start.height,
  };
  const { ratio, least } = rules;
  if (ratio === undefined) {
    const width = between(wanted.width, Math.min(least, room.width), room.width);
    const height = between(wanted.height, Math.min(least, room.height), room.height);
    return tidy(
      { x: isLeft ? right - width : start.x, y: isTop ? bottom - height : start.y, width, height },
      rules,
    );
  }
  // An edge changes the other direction too, around the middle and as far as the area goes.
  const most = {
    width: pullsX ? room.width : area.width,
    height: pullsY ? room.height : area.height,
  };
  const wide = pullsX && pullsY ? Math.max(wanted.width, wanted.height * ratio) : undefined;
  const width = between(
    wide ?? (pullsX ? wanted.width : wanted.height * ratio),
    Math.max(least, least * ratio),
    Math.min(most.width, most.height * ratio),
  );
  const height = width / ratio;
  const centred = (middle: number, size: number, whole: number) =>
    between(middle - size / 2, 0, whole - size);
  return tidy(
    {
      x: pullsX
        ? isLeft
          ? right - width
          : start.x
        : centred(start.x + start.width / 2, width, area.width),
      y: pullsY
        ? isTop
          ? bottom - height
          : start.y
        : centred(start.y + start.height / 2, height, area.height),
      width,
      height,
    },
    rules,
  );
}

/** From where the pointer went down to where it is, in any direction. */
function draw(from: Point, to: Point, rules: BoxRules): Box | undefined {
  const { area, least, ratio } = rules;
  const [x, y] = [between(from.x, 0, area.width), between(from.y, 0, area.height)];
  const [isLeft, isUp] = [to.x < x, to.y < y];
  const room = { width: isLeft ? x : area.width - x, height: isUp ? y : area.height - y };
  let width = Math.min(Math.abs(to.x - x), room.width);
  let height = Math.min(Math.abs(to.y - y), room.height);
  if (ratio !== undefined) {
    // The side that was drawn further decides, as far as there is room.
    width = Math.min(Math.max(width, height * ratio), room.width, room.height * ratio);
    height = width / ratio;
  }
  // Seen from the first movements. Someone who draws along a line would otherwise wait for it.
  if (Math.max(width, height) < least / 2) return undefined;
  if (ratio === undefined) {
    width = Math.max(width, least);
    height = Math.max(height, least);
  } else {
    width = Math.max(width, least, least * ratio);
    height = width / ratio;
  }
  // Next to an edge there may be less room than that.
  return tidy(
    {
      x: between(isLeft ? x - width : x, 0, area.width - width),
      y: between(isUp ? y - height : y, 0, area.height - height),
      width,
      height,
    },
    rules,
  );
}

/** Inside the area, whatever is asked. */
export function moveWithin(box: Box, by: Point, { area, isWhole }: BoxRules): Box {
  const place = (value: number) => (isWhole === true ? Math.round(value) : value);
  return {
    ...box,
    x: between(place(box.x + by.x), 0, area.width - box.width),
    y: between(place(box.y + by.y), 0, area.height - box.height),
  };
}

/** Two fingers: how far they went apart, and where the middle between them was and is. */
export interface Pinch {
  readonly scale: number;
  readonly from: Point;
  readonly to: Point;
}
/** Larger or smaller with its proportions. What lay between the fingers stays between them, as far as there is room. */
export function pinchWithin(box: Box, { scale, from, to }: Pinch, rules: BoxRules): Box {
  const { area, least } = rules;
  const ratio = box.height / box.width;
  const most = Math.min(area.width, area.height / ratio);
  const wanted = Math.min(box.width, least * Math.max(1, 1 / ratio));
  const width = between(box.width * scale, wanted, most);
  const height = width * ratio;
  const share = { x: (from.x - box.x) / box.width, y: (from.y - box.y) / box.height };
  const place = { x: to.x - share.x * width, y: to.y - share.y * height, width, height };
  return tidy(moveWithin(place, { x: 0, y: 0 }, { ...rules, isWhole: false }), rules);
}

/** Another size with the same top left corner, as the keys do it. */
export function resizeWithin(box: Box, by: Point, rules: BoxRules): Box {
  const { area, ratio } = rules;
  const [wide, high] = [area.width - box.x, area.height - box.y];
  if (ratio === undefined) {
    return {
      ...box,
      width: between(box.width + by.x, Math.min(rules.least, wide), wide),
      height: between(box.height + by.y, Math.min(rules.least, high), high),
    };
  }
  const width = between(box.width + by.x + by.y * ratio, 1, Math.min(wide, high * ratio));
  return tidy({ ...box, width, height: width / ratio }, rules);
}

function tidy(box: Box, { isWhole }: BoxRules): Box {
  if (isWhole !== true) return box;
  const [x, y] = [Math.round(box.x), Math.round(box.y)];
  return {
    x,
    y,
    width: Math.max(1, Math.round(box.width)),
    height: Math.max(1, Math.round(box.height)),
  };
}
