import * as mupdf from 'mupdf';
import type { Letter } from '../../../packages/reading/src/letter.ts';
import { lettersOf } from '../../../packages/pdf-core/src/text/letters.ts';

/**
 * Finds the places of a page where somebody would write: cells, boxes to tick, lines, rows of dots, rows of small
 * cells for one letter each. A trial for docs/studies/forms.md, and no more than a few plain rules.
 *
 * The page is drawn without its letters. What has one colour and stands together is an area, and an area that is a
 * rectangle is a cell, whatever it was drawn with. Lines that stand alone come from the drawing instructions.
 */
export type Box = readonly [left: number, top: number, right: number, bottom: number];
export interface Found {
  readonly kind: 'text' | 'tick';
  readonly by: 'cell' | 'comb' | 'line' | 'dots' | 'box' | 'sign' | 'brackets';
  readonly box: Box;
  readonly label: string;
}

/** Dots of the picture for each point. */
const SCALE = 2;
/** In points. */
const TICK = { least: 5, most: 20, off: 1.45 };
const COMB = { widest: 27, highest: 34, gap: 4 };
const CELL = { width: 18, height: 8 };
const LINE = { least: 18, typed: 9, room: 9, touch: 1.5, join: 3 };
/** Lighter than this is paper, of 255. */
const LIGHT = 200;

const width = (box: Box) => box[2] - box[0];
const height = (box: Box) => box[3] - box[1];
const isIn = (x: number, y: number, box: Box, by = 0) =>
  x > box[0] - by && x < box[2] + by && y > box[1] - by && y < box[3] + by;
const shared = (a: Box, b: Box) =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
  Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

interface Word {
  readonly text: string;
  readonly box: Box;
  readonly size: number;
}

export function findFields(page: mupdf.PDFPage): Found[] {
  const [x0, y0, x1, y1] = page.getBounds();
  const size: Box = [0, 0, x1 - x0, y1 - y0];
  const letters = lettersOf(page).filter((letter) => letter.turn === 0);
  const words = wordsOf(letters);
  const { areas, level, upright } = drawingOf(page, [x0, y0], size);
  const isRtl =
    letters.filter(({ text }) => /\p{Script=Arabic}/u.test(text)).length * 2 >
    letters.filter(({ text }) => /\p{L}/u.test(text)).length;

  const signs = signsToTick(letters);
  const isSign = (box: Box) =>
    signs.some((sign) => shared(sign.box, box) > 0.5 * width(box) * height(box));
  const ticks = [
    ...boxesToTick(areas, words).filter(({ box }) => !isSign(box)),
    ...signs,
    ...brackets(letters),
  ];
  const isTaken = (box: Box, by: readonly { readonly box: Box }[]) =>
    by.some(
      (one) =>
        shared(one.box, box) >
        0.5 * Math.min(width(box) * height(box), width(one.box) * height(one.box)),
    );
  const combs = combsOf(
    areas.filter(
      ({ box }) =>
        !words.some((word) =>
          isIn((word.box[0] + word.box[2]) / 2, (word.box[1] + word.box[3]) / 2, box),
        ),
    ),
    ticks,
  );
  const free = ticks.filter((tick) => !isTaken(tick.box, combs));
  const cells = cellsOf(areas, words, size, isRtl).filter(
    (cell) =>
      !isTaken(cell.box, combs) &&
      !free.some((tick) =>
        isIn((tick.box[0] + tick.box[2]) / 2, (tick.box[1] + tick.box[3]) / 2, cell.box),
      ),
  );
  const blanks = [...dotsOf(letters), ...linesOf(level, upright, areas)];
  const lines = joined(blanks)
    .filter(({ box }) => hasRoom(box, words))
    .map(
      ({ box, by }) =>
        ({
          kind: 'text',
          by,
          box: [box[0], Math.max(0, box[3] - 14), box[2], box[3]] as Box,
        }) as const,
    )
    .filter(({ box }) => !isTaken(box, combs));
  // A cell with lines to write on is no answer itself, but the lines are.
  const whole = cells.filter(
    ({ box }) => !lines.some((line) => isIn((line.box[0] + line.box[2]) / 2, line.box[3], box)),
  );
  const all: Omit<Found, 'label'>[] = [...free, ...combs, ...whole, ...lines];
  return all
    .map((found) => ({ ...found, label: labelOf(found, words, isRtl) }))
    .sort((a, b) => a.box[1] - b.box[1] || a.box[0] - b.box[0]);
}

/** Letters that follow each other on a line, without spaces and without the dots and strokes of a blank. */
function wordsOf(letters: readonly Letter[]): Word[] {
  const words: { text: string; box: Box; size: number }[] = [];
  let last: Letter | undefined;
  for (const letter of letters) {
    if (/^[\s_.…·-]*$/u.test(letter.text)) {
      last = /^[\s_]*$/u.test(letter.text) ? undefined : last;
      continue;
    }
    const gap =
      last === undefined
        ? Infinity
        : Math.min(Math.abs(letter.left - last.right), Math.abs(last.left - letter.right));
    const word = words.at(-1);
    const box: Box = [letter.left, letter.top, letter.right, letter.bottom];
    if (
      word === undefined ||
      letter.isFirst ||
      gap > letter.size * 0.25 ||
      Math.abs(letter.baseline - (last?.baseline ?? 0)) > letter.size * 0.3
    )
      words.push({ text: letter.text, box, size: letter.size });
    else {
      word.text += letter.text;
      word.box = around(word.box, box);
    }
    last = letter;
  }
  return words.filter(({ text }) => !/^[□☐❏❑❒○◯¨\uF000-\uF0FF]+$/u.test(text));
}

const around = (a: Box, b: Box): Box => [
  Math.min(a[0], b[0]),
  Math.min(a[1], b[1]),
  Math.max(a[2], b[2]),
  Math.max(a[3], b[3]),
];

interface Area {
  readonly box: Box;
  /** Of its box, how much it fills. */
  readonly share: number;
  readonly light: number;
}

/** The page without its letters: as areas of one colour, and as straight lines. */
function drawingOf(page: mupdf.PDFPage, [left, top]: readonly [number, number], size: Box) {
  const [across, down] = [Math.ceil(size[2] * SCALE), Math.ceil(size[3] * SCALE)];
  const picture = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, across, down], false);
  picture.clear(255);
  const draw = new mupdf.DrawDevice(mupdf.Matrix.identity, picture);
  const level: Box[] = [];
  const upright: Box[] = [];
  /** Where a round corner begins and ends. */
  const corners: (readonly [number, number])[] = [];
  const straight = (path: mupdf.Path, matrix: mupdf.Matrix, isFilled: boolean) => {
    const to = (x: number, y: number) =>
      [
        (matrix[0] * x + matrix[2] * y + matrix[4]) / SCALE,
        (matrix[1] * x + matrix[3] * y + matrix[5]) / SCALE,
      ] as const;
    let start: readonly [number, number] = [0, 0];
    let at = start;
    let box: Box | undefined;
    let isRound = false;
    let own: { level: Box[]; upright: Box[] } = { level: [], upright: [] };
    const end = () => {
      // A line can be a thin shape that is filled.
      if (isFilled && box !== undefined) {
        if (height(box) < 2 && width(box) > 4) own.level.push(box);
        else if (width(box) < 2 && height(box) > 4) own.upright.push(box);
      }
      // The straight parts of a frame with round corners are no lines to write on.
      if (!isRound) {
        level.push(...own.level);
        upright.push(...own.upright);
      }
      box = undefined;
      isRound = false;
      own = { level: [], upright: [] };
    };
    const line = (next: readonly [number, number]) => {
      const part: Box = [
        Math.min(at[0], next[0]),
        Math.min(at[1], next[1]),
        Math.max(at[0], next[0]),
        Math.max(at[1], next[1]),
      ];
      if (!isFilled) {
        if (height(part) < 0.7 && width(part) > 1) own.level.push(part);
        else if (width(part) < 0.7 && height(part) > 1) own.upright.push(part);
      }
      box = box === undefined ? part : around(box, part);
      at = next;
    };
    path.walk({
      moveTo(x, y) {
        end();
        start = at = to(x, y);
      },
      lineTo(x, y) {
        line(to(x, y));
      },
      curveTo(_a, _b, _c, _d, x, y) {
        isRound = true;
        if (!isFilled) corners.push(at, to(x, y));
        at = to(x, y);
      },
      closePath() {
        line(start);
      },
    });
    end();
  };
  const device = new mupdf.Device({
    fillPath(path, evenOdd, matrix, space, colour, alpha) {
      draw.fillPath(path, evenOdd, matrix, space, colour as mupdf.Color, alpha);
      straight(path, matrix, true);
    },
    strokePath(path, stroke, matrix, space, colour, alpha) {
      draw.strokePath(path, stroke, matrix, space, colour as mupdf.Color, alpha);
      straight(path, matrix, false);
    },
    clipPath(path, evenOdd, matrix) {
      draw.clipPath(path, evenOdd, matrix);
    },
    clipStrokePath(path, stroke, matrix) {
      draw.clipStrokePath(path, stroke, matrix);
    },
    // A sign that stands at a number of its own font can be a box. Only its drawing says so.
    fillText(text, matrix, space, colour, alpha) {
      const signs = new mupdf.Text();
      let count = 0;
      text.walk({
        showGlyph(font, place, glyph, letter) {
          if (letter < 0xe000 || letter > 0xf8ff) return;
          signs.showGlyph(font, place, glyph, letter, 0);
          count++;
        },
      });
      if (count > 0) draw.fillText(signs, matrix, space, colour as mupdf.Color, alpha);
    },
    // A cut by letters is ended like every other, so something has to begin it.
    clipText() {
      draw.clipPath(whole(size), false, mupdf.Matrix.scale(SCALE, SCALE));
    },
    clipStrokeText() {
      draw.clipPath(whole(size), false, mupdf.Matrix.scale(SCALE, SCALE));
    },
    fillImage(image, matrix, alpha) {
      draw.fillImage(image, matrix, alpha);
    },
    fillShade(shade, matrix, alpha) {
      draw.fillShade(shade, matrix, alpha);
    },
    clipImageMask(image, matrix) {
      draw.clipImageMask(image, matrix);
    },
    fillImageMask(image, matrix, space, colour, alpha) {
      draw.fillImageMask(image, matrix, space, colour as mupdf.Color, alpha);
    },
    popClip() {
      draw.popClip();
    },
  });
  page.run(
    device,
    mupdf.Matrix.concat(mupdf.Matrix.translate(-left, -top), mupdf.Matrix.scale(SCALE, SCALE)),
  );
  device.close();
  draw.close();
  const areas = areasOf(picture.getPixels(), picture.getStride(), across, down);
  picture.destroy();
  const meetsCorner = ([x0, y0, x1, y1]: Box) =>
    corners.some(
      ([x, y]) => Math.abs(y - (y0 + y1) / 2) < 1 && (Math.abs(x - x0) < 1 || Math.abs(x - x1) < 1),
    );
  return { areas, level: level.filter((line) => !meetsCorner(line)), upright };
}

function whole([, , right, bottom]: Box): mupdf.Path {
  const path = new mupdf.Path();
  path.rect(0, 0, right, bottom);
  return path;
}

/** What has one colour and hangs together. */
function areasOf(pixels: Uint8ClampedArray, stride: number, across: number, down: number): Area[] {
  const colours = new Int32Array(across * down);
  for (let y = 0; y < down; y++)
    for (let x = 0; x < across; x++) {
      const at = y * stride + x * 3;
      // Coarse, so that the soft edge of a line and a faint shade do not part one area.
      colours[y * across + x] =
        ((pixels[at] ?? 0) >> 4) * 256 +
        ((pixels[at + 1] ?? 0) >> 4) * 16 +
        ((pixels[at + 2] ?? 0) >> 4);
    }
  const seen = new Uint8Array(across * down);
  const queue = new Int32Array(across * down);
  const areas: Area[] = [];
  for (let first = 0; first < seen.length; first++) {
    if (seen[first] === 1) continue;
    const colour = colours[first] ?? 0;
    let [head, tail] = [0, 1];
    queue[0] = first;
    seen[first] = 1;
    let [left, top, right, bottom] = [across, down, 0, 0];
    while (head < tail) {
      const at = queue[head++] ?? 0;
      const [x, y] = [at % across, Math.floor(at / across)];
      [left, top, right, bottom] = [
        Math.min(left, x),
        Math.min(top, y),
        Math.max(right, x),
        Math.max(bottom, y),
      ];
      for (const next of [
        x > 0 ? at - 1 : -1,
        x < across - 1 ? at + 1 : -1,
        at - across,
        at + across,
      ]) {
        if (next < 0 || next >= seen.length || seen[next] === 1 || colours[next] !== colour)
          continue;
        seen[next] = 1;
        queue[tail++] = next;
      }
    }
    if (tail < 40) continue;
    const box: Box = [left / SCALE, top / SCALE, (right + 1) / SCALE, (bottom + 1) / SCALE];
    const light = (((colour >> 8) + ((colour >> 4) & 15) + (colour & 15)) / 45) * 255;
    areas.push({ box, share: tail / ((right - left + 1) * (bottom - top + 1)), light });
  }
  return areas;
}

function boxesToTick(areas: readonly Area[], words: readonly Word[]): Omit<Found, 'label'>[] {
  return areas
    .filter(({ box, share, light }) => {
      const [w, h] = [width(box), height(box)];
      const isSquare =
        Math.max(w, h) <= TICK.most &&
        Math.min(w, h) >= TICK.least &&
        Math.max(w / h, h / w) < TICK.off;
      // A circle fills 0.79 of its box.
      return (
        isSquare &&
        light > LIGHT &&
        share > 0.75 &&
        !words.some((word) => shared(word.box, box) > 0.15 * w * h)
      );
    })
    .map(({ box }) => ({ kind: 'tick', by: 'box', box }));
}

/** Boxes that are letters of a font: of Unicode, or of the fonts of signs that Word uses. */
function signsToTick(letters: readonly Letter[]): Omit<Found, 'label'>[] {
  return letters
    .filter(({ text }) => /^[□☐❏❑❒○◯\uF06F\uF0A8\uF071\uF072\uF0A1]$/u.test(text))
    .map(({ left, top, right, bottom, size }) => ({
      kind: 'tick',
      by: 'sign',
      box: [left, Math.max(top, bottom - size * 1.1), right, bottom],
    }));
}

/** "( )" with room for a cross. With more room it is a blank for a number. */
function brackets(letters: readonly Letter[]): Omit<Found, 'label'>[] {
  const found: Omit<Found, 'label'>[] = [];
  const own = letters.filter(({ text }) => text.trim() !== '');
  for (const [at, one] of own.entries()) {
    const next = own[at + 1];
    if (
      next === undefined ||
      !'()'.includes(one.text) ||
      !'()'.includes(next.text) ||
      one.text === next.text
    )
      continue;
    if (Math.abs(one.baseline - next.baseline) > 1) continue;
    // Of two brackets one after the other, ")" and "(", the room between them is a space.
    if (one.left < next.left && one.text === ')') continue;
    const [left, right] = one.left < next.left ? [one, next] : [next, one];
    const gap = right.left - left.right;
    if (gap < one.size * 0.2) continue;
    const isTick = gap < one.size * 1.6;
    found.push({
      kind: isTick ? 'tick' : 'text',
      by: 'brackets',
      box: [left.right, one.top, right.left, one.bottom],
    });
  }
  return found;
}

/** Small cells in a row, each for one letter of the same answer. */
function combsOf(
  areas: readonly Area[],
  ticks: readonly { readonly box: Box }[],
): Omit<Found, 'label'>[] {
  const small = areas
    .filter(
      ({ box, share, light }) =>
        width(box) <= COMB.widest &&
        width(box) >= 5 &&
        height(box) >= 7 &&
        height(box) <= COMB.highest &&
        share > 0.9 &&
        light > LIGHT,
    )
    .map(({ box }) => box)
    .sort((a, b) => a[0] - b[0]);
  const rows: Box[][] = [];
  for (const box of small) {
    const row = rows.find((one) => {
      const last = one.at(-1);
      return (
        last !== undefined &&
        Math.abs(last[1] - box[1]) < 2 &&
        Math.abs(last[3] - box[3]) < 2 &&
        box[0] - last[2] < COMB.gap &&
        box[0] > last[0]
      );
    });
    if (row === undefined) rows.push([box]);
    else row.push(box);
  }
  return rows
    .filter(
      (row) =>
        row.length >= 2 || !ticks.some((tick) => shared(tick.box, row[0] ?? [0, 0, 0, 0]) > 0),
    )
    .filter((row) => row.length >= 2)
    .map((row) => ({ kind: 'text', by: 'comb', box: row.reduce(around) }));
}

function cellsOf(
  areas: readonly Area[],
  words: readonly Word[],
  page: Box,
  isRtl: boolean,
): Omit<Found, 'label'>[] {
  const cells = areas.filter(
    ({ box, share, light }) =>
      share > 0.9 &&
      light > LIGHT &&
      width(box) >= CELL.width &&
      height(box) >= CELL.height &&
      width(box) * height(box) < 0.35 * page[2] * page[3],
  );
  const holds = cells.map(({ box }) =>
    words.filter((word) =>
      isIn((word.box[0] + word.box[2]) / 2, (word.box[1] + word.box[3]) / 2, box),
    ),
  );
  /** The cell beside it, in the direction of reading, or below it, which is empty: then its own words are a label. */
  const isLabel = (at: number) => {
    const own = cells[at]?.box ?? page;
    return cells.some(({ box }, other) => {
      if (other === at || (holds[other]?.length ?? 0) > 0) return false;
      const isLevel =
        Math.min(own[3], box[3]) - Math.max(own[1], box[1]) >
        0.6 * Math.min(height(own), height(box));
      const gap = isRtl ? own[0] - box[2] : box[0] - own[2];
      const isBeside = isLevel && gap > -1 && gap < 4;
      const isBelow =
        box[1] - own[3] > -1 &&
        box[1] - own[3] < 4 &&
        Math.abs(own[0] - box[0]) < 3 &&
        Math.abs(own[2] - box[2]) < 3;
      return isBeside || isBelow;
    });
  };
  return cells.flatMap(({ box }, at) => {
    const own = holds[at] ?? [];
    if (own.length === 0) return [{ kind: 'text', by: 'cell', box } as const];
    if (isLabel(at)) return [];
    const text = own.map((word) => word.box).reduce(around);
    const size = Math.max(...own.map((word) => word.size));
    // Below the words, if a line has room there.
    if (box[3] - text[3] > Math.max(9, size * 0.9))
      return [{ kind: 'text', by: 'cell', box: [box[0], text[3], box[2], box[3]] } as const];
    // Or after them, on their last line. A heading in the middle of its cell has as much room on both sides.
    const last = own
      .filter((word) => word.box[3] > text[3] - size * 0.5)
      .map((word) => word.box)
      .reduce(around);
    const [before, after] = isRtl
      ? [box[2] - last[2], last[0] - box[0]]
      : [last[0] - box[0], box[2] - last[2]];
    // A paragraph that ends in the middle of a line leaves room too, and asks for nothing.
    if (text[3] - text[1] > size * 3) return [];
    if (after < 18 || after < 0.25 * width(box) || before > 0.5 * after) return [];
    return [
      {
        kind: 'text',
        by: 'cell',
        box: isRtl ? [box[0], box[1], last[0], box[3]] : [last[2], box[1], box[2], box[3]],
      } as const,
    ];
  });
}

interface Blank {
  readonly by: 'line' | 'dots';
  readonly box: Box;
}

/** Strokes, dots and hyphens that are typed to make a line. */
function dotsOf(letters: readonly Letter[]): Blank[] {
  const found: { by: 'dots'; box: Box; count: number; sign: string; baseline: number }[] = [];
  for (const { text, left, right, bottom, baseline, size } of letters) {
    const sign = /^_+$/u.test(text)
      ? '_'
      : /^[.…·]+$/u.test(text)
        ? '.'
        : /^-+$/u.test(text)
          ? '-'
          : undefined;
    if (sign === undefined) continue;
    const count = text === '…' ? 3 : text.length;
    const box: Box = [left, baseline - 1, right, Math.min(bottom, baseline + 1)];
    const last = found.findLast(
      (one) =>
        one.sign === sign &&
        Math.abs(one.baseline - baseline) < 1.5 &&
        Math.min(Math.abs(one.box[2] - left), Math.abs(right - one.box[0])) < size * 0.6,
    );
    if (last === undefined) found.push({ by: 'dots', box, count, sign, baseline });
    else {
      last.box = around(last.box, box);
      last.count += count;
    }
  }
  // One stroke alone can be the piece between two lines that are drawn.
  return found.filter(({ count, sign }) => count >= (sign === '_' ? 1 : sign === '.' ? 6 : 9));
}

/** Level lines that no upright one meets, and that are not the edge of an area. */
function linesOf(level: readonly Box[], upright: readonly Box[], areas: readonly Area[]): Blank[] {
  const rows = joined(level.map((box) => ({ by: 'line', box })));
  return rows.filter(({ box }) => {
    const [left, top, right, bottom] = box;
    const meets = upright.some(
      ([x0, y0, x1, y1]) =>
        x1 > left - LINE.touch &&
        x0 < right + LINE.touch &&
        y1 > top - LINE.touch &&
        y0 < bottom + LINE.touch,
    );
    if (meets) return false;
    return !areas.some(
      ({ box: area, share, light }) =>
        share > 0.9 &&
        light < 250 &&
        height(area) > 4 &&
        Math.abs(area[0] - left) < 2 &&
        Math.abs(area[2] - right) < 2 &&
        (Math.abs(area[1] - top) < 2 || Math.abs(area[3] - bottom) < 2),
    );
  });
}

/** Pieces of the same line, one after another. */
function joined(blanks: readonly Blank[]): Blank[] {
  const rows: Blank[] = [];
  for (const blank of [...blanks].sort((a, b) => a.box[0] - b.box[0])) {
    const at = rows.findIndex(
      ({ box }) => Math.abs(box[3] - blank.box[3]) < 2.5 && blank.box[0] - box[2] < LINE.join,
    );
    const row = rows[at];
    if (row === undefined) rows.push(blank);
    else rows[at] = { by: row.by, box: around(row.box, blank.box) };
  }
  return rows.filter(({ by, box }) => width(box) >= (by === 'dots' ? LINE.typed : LINE.least));
}

/** Nothing may stand on the line, or it is drawn under words. */
function hasRoom([left, , right, bottom]: Box, words: readonly Word[]): boolean {
  const over = words.filter(
    ({ box }) =>
      box[3] > bottom - LINE.room &&
      box[1] < bottom - 2 &&
      Math.min(box[2], right) - Math.max(box[0], left) > 1,
  );
  const taken = over.reduce(
    (sum, { box }) => sum + Math.min(box[2], right) - Math.max(box[0], left),
    0,
  );
  return taken < 0.1 * (right - left);
}

/** The words that name a place: after a box to tick, before a blank, or else above it. */
function labelOf(
  { kind, box }: Pick<Found, 'kind' | 'box'>,
  words: readonly Word[],
  isRtl: boolean,
): string {
  const middle = (box[1] + box[3]) / 2;
  const level = words.filter(
    (word) =>
      word.box[1] < Math.max(middle, box[3] - 1) &&
      word.box[3] > Math.min(middle, box[1] + 1) &&
      Math.abs((word.box[1] + word.box[3]) / 2 - Math.max(middle, box[3] - 6)) < 9,
  );
  const sideOf = (after: boolean) => {
    // Right of it, or left of it.
    const isRight = after !== isRtl;
    const near = level
      .filter((word) => (isRight ? word.box[0] > box[2] - 2 : word.box[2] < box[0] + 2))
      .sort((a, b) => (isRight ? a.box[0] - b.box[0] : b.box[2] - a.box[2]));
    const taken: Word[] = [];
    let edge = isRight ? box[2] : box[0];
    for (const word of near) {
      const gap = isRight ? word.box[0] - edge : edge - word.box[2];
      if (gap > (taken.length === 0 ? 40 : word.size * 0.9)) break;
      taken.push(word);
      edge = isRight ? word.box[2] : word.box[0];
    }
    return (isRight === isRtl ? taken.reverse() : isRight ? taken : taken.reverse())
      .map(({ text }) => text)
      .join(' ');
  };
  const beside = sideOf(kind === 'tick') || (kind === 'tick' ? sideOf(false) : '');
  if (beside !== '') return beside;
  const above = words
    .filter(
      (word) =>
        word.box[3] < box[1] + 4 &&
        box[1] - word.box[3] < 16 &&
        word.box[0] < box[2] &&
        word.box[2] > box[0],
    )
    .sort((a, b) => a.box[1] - b.box[1] || (isRtl ? b.box[0] - a.box[0] : a.box[0] - b.box[0]));
  return above.map(({ text }) => text).join(' ');
}
