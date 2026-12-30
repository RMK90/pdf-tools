import type { Border } from '../blocks.ts';
import type { Box } from '../letter.ts';
import type { Shape } from './parts.ts';

/** A drawn line, or a side of a drawn box. */
export interface DrawnLine {
  readonly isAcross: boolean;
  /** Its height on the page, or how far from the left it stands. */
  readonly at: number;
  readonly from: number;
  readonly to: number;
  readonly width: number;
  readonly colour: string;
  readonly style?: 'dashed' | 'dotted';
}
interface Fill {
  readonly box: Box;
  readonly colour: string;
  /** Pictures that are drawn over it later. */
  readonly covers: readonly Box[];
}
/** The side of a line or of a shade, along which a row or a column can end. */
export interface Edge {
  readonly at: number;
  readonly from: number;
  readonly to: number;
  /** On which side of it the shade lies. Undefined for a line. */
  readonly shade?: 'before' | 'after';
}

/** In points. */
const THIN = 2.5;
/** The box around a drawn line is twice as wide as the line. */
const THIN_LINE = 6;
/** Of a drawn box, whose lines nobody measured. */
const USUAL = 0.5;
export const WHITE = 'ffffff';

const isIn = ([left, top, right, bottom]: Box, x: number, y: number) =>
  x >= left && x <= right && y >= top && y <= bottom;
const isWhite = (colour: string) =>
  [0, 2, 4].every((at) => Number.parseInt(colour.slice(at, at + 2), 16) > 250);

/** What is drawn behind and around the text of a page: shades, and lines with their colours. */
export class Ground {
  readonly lines: DrawnLine[] = [];
  readonly fills: Fill[] = [];
  readonly #used = new Set<DrawnLine>();
  readonly #tables: Box[] = [];

  constructor(shapes: readonly Shape[], pictures: readonly Box[] = []) {
    for (const [at, shape] of shapes.entries()) {
      const { box, colour, isLine, isRectangle, picturesBefore } = shape;
      const style = shape.style === undefined ? {} : { style: shape.style };
      const [left, top, right, bottom] = box;
      const [width, height] = [right - left, bottom - top];
      const thin = isLine ? THIN_LINE : THIN;
      if (Math.min(width, height) <= thin) {
        const isAcross = width >= height;
        const own = Math.min(width, height) / (isLine ? 2 : 1);
        this.lines.push({
          isAcross,
          at: isAcross ? (top + bottom) / 2 : (left + right) / 2,
          from: (isAcross ? left : top) + (isLine ? own : 0),
          to: (isAcross ? right : bottom) - (isLine ? own : 0),
          width: Math.max(own, 0.25),
          ...{ colour, ...style },
        });
      } else if (!isLine) this.fills.push({ box, colour, covers: pictures.slice(picturesBefore) });
      else if (isRectangle) {
        // Where the same box was filled before, that shows how wide the line is.
        const inner = shapes[at - 1];
        const out = inner === undefined || inner.isLine ? 0 : inner.box[0] - left;
        const own = out > 0.05 && out < THIN_LINE ? out : USUAL;
        const [l, t, r, b] = [left + own, top + own, right - own, bottom - own];
        const side = (isAcross: boolean, place: number, from: number, to: number) =>
          this.lines.push({ isAcross, at: place, from, to, width: own, colour, ...style });
        side(true, t, l, r);
        side(true, b, l, r);
        side(false, l, t, b);
        side(false, r, t, b);
      }
    }
  }

  /** The colour behind most of a box. Undefined where the page shows, or a white box. */
  fillAt([left, top, right, bottom]: Box): string | undefined {
    const counts = new Map<string | undefined, number>();
    const over = this.fills.filter(
      ({ box }) => box[0] < right && box[2] > left && box[1] < bottom && box[3] > top,
    );
    if (over.length === 0) return undefined;
    for (const across of [0.08, 0.3, 0.5, 0.7, 0.92])
      for (const down of [0.2, 0.5, 0.8]) {
        const [x, y] = [left + (right - left) * across, top + (bottom - top) * down];
        const own = over.findLast(({ box }) => isIn(box, x, y));
        const seen = own?.covers.some((cover) => isIn(cover, x, y)) === true ? undefined : own;
        const colour = seen === undefined || isWhite(seen.colour) ? undefined : seen.colour;
        counts.set(colour, (counts.get(colour) ?? 0) + 1);
      }
    return [...counts].toSorted(([, a], [, b]) => b - a)[0]?.[0];
  }

  /** The shade that a text stands on. */
  shadeUnder([left, top, right, bottom]: Box): Fill | undefined {
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    const own = this.fills.findLast(({ box }) => isIn(box, x, y));
    const isCovered = own?.covers.some((cover) => isIn(cover, x, y)) === true;
    return own === undefined || isCovered || isWhite(own.colour) ? undefined : own;
  }

  /** The line along the side of a cell, if it is drawn along most of it. */
  borderAt(isAcross: boolean, at: number, from: number, to: number, near = 2): Border | undefined {
    const own = this.lines.filter(
      (line) =>
        line.isAcross === isAcross &&
        Math.abs(line.at - at) <= near + line.width / 2 &&
        line.from < to - 1 &&
        line.to > from + 1,
    );
    if (own.length === 0) return undefined;
    const long = (line: DrawnLine) => Math.min(line.to, to) - Math.max(line.from, from);
    // Lines can lie over each other, so that no part counts twice.
    let [covered, end, pieces] = [0, from, 0];
    for (const line of own.toSorted((a, b) => a.from - b.from)) {
      const [start, stop] = [Math.max(line.from, end), Math.min(line.to, to)];
      if (stop <= start) continue;
      if (start > end + 0.5) pieces++;
      [covered, end] = [covered + stop - start, stop];
    }
    // Small pieces with room between them make a line of dots or dashes.
    const isBroken = pieces >= 4 && covered > (to - from) * 0.25;
    if (covered < (to - from) * 0.6 && !isBroken) return undefined;
    for (const line of own) this.#used.add(line);
    const [main] = own.toSorted((a, b) => long(b) - long(a));
    if (main === undefined) return undefined;
    const style = isBroken
      ? long(main) > main.width * 2.5
        ? 'dashed'
        : 'dotted'
      : (main.style ?? 'solid');
    return { width: round(main.width), colour: main.colour, style };
  }

  /** Where rows can end, in this part of the page, or columns. */
  edges(isAcross: boolean, [left, top, right, bottom]: Box): Edge[] {
    const [from, to] = isAcross ? [left, right] : [top, bottom];
    const out: Edge[] = this.lines
      .filter((line) => line.isAcross === isAcross && line.from < to && line.to > from)
      .map(({ at, from: start, to: end }) => ({ at, from: start, to: end }));
    for (const { box, colour } of this.fills) {
      const [start, end] = isAcross ? [box[0], box[2]] : [box[1], box[3]];
      if (start >= to || end <= from || isWhite(colour)) continue;
      out.push(
        { at: isAcross ? box[1] : box[0], from: start, to: end, shade: 'after' },
        { at: isAcross ? box[3] : box[2], from: start, to: end, shade: 'before' },
      );
    }
    return out;
  }

  /** Those lines are part of something else than a rule. */
  use(isUsed: (line: DrawnLine) => boolean): void {
    for (const line of this.lines) if (isUsed(line)) this.#used.add(line);
  }
  /** Shades in it are those of its cells. */
  addTable(box: Box): void {
    this.#tables.push(box);
  }
  isInTable([left, top, right, bottom]: Box): boolean {
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    return this.#tables.some(
      (box) => x >= box[0] && x <= box[2] && y >= box[1] - 1 && y <= box[3] + 1,
    );
  }
  get unused(): readonly DrawnLine[] {
    return this.lines.filter((line) => !this.#used.has(line));
  }
}
export const round = (value: number) => Math.round(value * 100) / 100;
