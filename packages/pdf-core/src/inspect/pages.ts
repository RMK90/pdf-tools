import type * as mupdf from 'mupdf';
import { readPage, textOf, type Letter } from '@pdf-tools/reading';
import type { ShareBox } from '../engine.ts';
import { areaIn, type Area } from '../redact/shapes.ts';
import { isOn, placeOf, spotsOf, thick } from '../redact/spots.ts';
import { lent } from '../shade.ts';
import { uprightLetter } from '../text/letters.ts';
import type { Finding, PageText } from './things.ts';

type Mu = typeof mupdf;

/** Rounding when the same page is drawn twice. */
const SAME = 1;
/** A letter that changes a pixel by this much, of 255, is seen for sure, also when drawn small. */
const PLAIN = 60;
/** Below it people hardly see a letter. Chosen on public files, see docs/tools/inspect.md. */
const FAINT = 20;
/**
 * How much of its ink a letter may still show and count as hidden. The edge of a box or a frame often
 * leaves a line of a letter, which is neither read nor "very pale".
 */
const FRINGE = 0.2;
/** Under a box nobody reads what is left of a letter by its upper or lower half. */
const HALF = 0.5;
/** In a word that is mostly covered, only a letter that shows more than this stays. */
const PLAINLY = 0.75;
/** The size of letters, in points, that nobody can read. */
const TINY = 2.5;
/** Fewer letters than this in one place are a sign or a mistake, and no message. */
const LEAST_LETTERS = 3;
/** An older copy of a word lies this close at most, in shares of its size. */
const SHIFTED = 1;
/** Two copies of a text lie this close, in points. */
const NEAR = 2;
/** The share of a page that a picture covers when the page is one large picture. */
const WHOLE = 0.85;
/** Dots for each point: for a first look, and for letters that it did not find. */
const [QUICK, CLOSE] = [1, 3];
/** Large plans would fill the memory. */
const MOST_PIXELS = 12_000_000;
const MOST_TEXT = 2000;

interface Glyph {
  readonly letter: Letter;
  /** What it paints, in points of the page. */
  readonly ink: Area;
  /** The core of it, by which it is taken out. */
  readonly middle: Area;
  /** All that the engine takes for its place, up to the lines above and below. */
  readonly place: Area;
  readonly size: number;
  readonly hasShape: boolean;
  /** Its turn among all that the page draws. */
  readonly order: number;
}

/** Something that is painted, and may lie on a letter. */
interface Cover {
  readonly area: Area;
  readonly order: number;
}

/** A letter to take out: where to touch it, and what it still shows, which may then look different. */
export interface Going {
  readonly spot: Area;
  readonly ink?: Area;
}

/** What one page shows and does not show. */
export interface PageLook {
  /** The letters of everything that the findings name, by the kind of it. */
  readonly going: Readonly<Partial<Record<PageText, readonly Going[]>>>;
  readonly findings: readonly Finding[];
}

export function lookAtPage(mu: Mu, document: mupdf.PDFDocument, at: number): PageLook {
  const page = document.loadPage(at);
  const list = page.toDisplayList(true);
  try {
    const bounds = page.getBounds() as Area;
    let drawn = glyphsOf(mu, list, bounds);
    // A list is empty when nothing at all is seen on the page, also with text beyond its edge. The page has it.
    if (drawn.glyphs.length === 0) drawn = glyphsOf(mu, page, bounds);
    const { glyphs, covers, pictured } = drawn;
    if (glyphs.length === 0) return { going: {}, findings: [] };
    const { unread, shares, covered, faint } = unseenOf(mu, list, bounds, glyphs, covers);
    const tiny = glyphs.filter((glyph) => glyph.size < TINY && !unread.has(glyph));
    const outside = new Set(glyphs.filter(({ ink }) => !isOn(ink, bounds)));
    const overEdge = runsOver(glyphs, outside);
    const words = hiddenWords(glyphs, withoutCopies(glyphs, unread))
      .filter((word) => !isRepeated(word, glyphs, unread))
      .map((word) => word.filter((glyph) => !overEdge.has(glyph)))
      .filter((word) => word.length > 0);
    const isUnder = (word: readonly Glyph[]) =>
      word.filter((glyph) => covered.has(glyph)).length * 2 > word.length;
    const isScan = pictured >= WHOLE;
    const told: readonly (readonly [PageText, readonly Glyph[]])[] = isScan
      ? [['scan-text', words.flat()]]
      : [
          ['covered-text', words.filter(isUnder).flat()],
          ['hidden-text', words.filter((word) => !isUnder(word)).flat()],
        ];
    const going: Partial<Record<PageText, readonly Going[]>> = {};
    const findings: Finding[] = [];
    for (const [thing, some] of told) {
      const found = finding(thing, some, at, bounds);
      // What the report does not name stays.
      if (found.length === 0) continue;
      findings.push(...found);
      const gone = some.filter((glyph) => (shares.get(glyph) ?? 1) <= PLAINLY);
      const goes = new Set(gone);
      const spots = spotsOf(
        gone,
        glyphs.filter((glyph) => !goes.has(glyph)),
      );
      going[thing] = gone.map((glyph, index) => ({
        spot: spots[index] ?? glyph.middle,
        ...((shares.get(glyph) ?? 0) > 0 ? { ink: glyph.ink } : {}),
      }));
    }
    const inWords = new Set(words.flat());
    for (const [thing, all] of [
      ['faint-text', faint],
      ['tiny-text', tiny],
    ] as const) {
      const some = all.filter((glyph) => !inWords.has(glyph));
      const found = finding(thing, some, at, bounds);
      if (found.length === 0) continue;
      findings.push(...found);
      going[thing] = some.map(({ middle, ink }) => ({ spot: middle, ink }));
    }
    return { going, findings };
  } finally {
    list.destroy();
    page.destroy();
  }
}

/** The words of these letters in reading order, and a box around each line. */
function finding(
  thing: Finding['thing'],
  glyphs: readonly Glyph[],
  page: number,
  [x0, y0, x1, y1]: Area,
): Finding[] {
  if (glyphs.filter(({ letter }) => /[\p{L}\p{N}]/u.test(letter.text)).length < LEAST_LETTERS)
    return [];
  const read = readPage(glyphs.map(({ letter }) => letter));
  const [width, height] = [x1 - x0, y1 - y0];
  const boxes = read.lines.map(({ cells }): ShareBox => {
    const words = cells.flat().map(({ box }) => box);
    const [left, top] = [0, 1].map((side) => Math.min(...words.map((box) => box[side] ?? 0)));
    const [right, bottom] = [2, 3].map((side) => Math.max(...words.map((box) => box[side] ?? 0)));
    const within = (value: number) => Math.min(1, Math.max(0, value));
    const [x, y] = [within(((left ?? 0) - x0) / width), within(((top ?? 0) - y0) / height)];
    return {
      x,
      y,
      width: within(((right ?? 0) - x0) / width) - x,
      height: within(((bottom ?? 0) - y0) / height) - y,
    };
  });
  return [
    {
      thing,
      text: textOf(read).slice(0, MOST_TEXT),
      page,
      // Beyond the edge there is no place to show.
      boxes: boxes.filter((box) => box.width > 0 && box.height > 0).slice(0, 200),
    },
  ];
}

/** Some programs draw a text twice, one on the other. The one below tells nothing new. */
function withoutCopies(glyphs: readonly Glyph[], hidden: ReadonlySet<Glyph>): Set<Glyph> {
  const place = ({ letter: { text, left, baseline } }: Glyph, across = 0, down = 0) =>
    `${text} ${String(Math.round(left / NEAR) + across)} ${String(Math.round(baseline / NEAR) + down)}`;
  const seen = new Set(glyphs.filter((glyph) => !hidden.has(glyph)).map((glyph) => place(glyph)));
  const isCopy = (glyph: Glyph) =>
    [-1, 0, 1].some((across) => [-1, 0, 1].some((down) => seen.has(place(glyph, across, down))));
  return new Set([...hidden].filter((glyph) => !isCopy(glyph)));
}

/**
 * An older chart often lies under the new one, a little lower or higher. A word that is seen again whole,
 * less than a line away, tells nothing new, and the engine could not take the one without the other.
 */
function isRepeated(
  word: readonly Glyph[],
  glyphs: readonly Glyph[],
  hidden: ReadonlySet<Glyph>,
): boolean {
  const [first] = word;
  if (first === undefined) return false;
  // On the page and not along the line: words on a curve turn with every letter.
  const from = ({ middle: one }: Glyph, { middle: other }: Glyph) =>
    [
      (one[0] + one[2] - other[0] - other[2]) / 2,
      (one[1] + one[3] - other[1] - other[3]) / 2,
    ] as const;
  const seen = glyphs.filter((glyph) => !hidden.has(glyph));
  return seen
    .filter(({ letter }) => letter.text === first.letter.text)
    .map((glyph) => from(glyph, first))
    .filter(([across, down]) => Math.hypot(across, down) <= first.size * SHIFTED)
    .some(([across, down]) =>
      word.every((glyph) =>
        seen.some((other) => {
          if (other.letter.text !== glyph.letter.text) return false;
          const [x, y] = from(other, glyph);
          return Math.hypot(x - across, y - down) < glyph.size * 0.3;
        }),
      ),
    );
}

/**
 * A thin letter under another one can seem unseen. A word is, when more than half of it is, and then all
 * of its letters are named.
 */
function hiddenWords(glyphs: readonly Glyph[], hidden: ReadonlySet<Glyph>): Glyph[][] {
  const found: Glyph[][] = [];
  let word: Glyph[] = [];
  const end = () => {
    if (word.filter((glyph) => hidden.has(glyph)).length * 2 > word.length) found.push(word);
    word = [];
  };
  for (const glyph of glyphs) {
    const last = word.at(-1)?.letter;
    const { letter, size } = glyph;
    const isApart =
      last !== undefined &&
      (Math.abs(last.baseline - letter.baseline) > size * 0.5 ||
        letter.left - last.right > size * 0.25 ||
        last.left - letter.right > size * 0.25);
    if (isApart || letter.text.trim() === '') end();
    if (letter.text.trim() !== '') word.push(glyph);
  }
  end();
  return found;
}

/** Letters beyond the edge that go on from a word that begins on the page. */
function runsOver(glyphs: readonly Glyph[], outside: ReadonlySet<Glyph>): Set<Glyph> {
  const over = new Set<Glyph>();
  if (outside.size === 0) return over;
  const reach = ({ size }: Glyph) => size * 1.2;
  let edge = glyphs.filter((glyph) => !outside.has(glyph));
  const waiting = new Set(outside);
  while (edge.length > 0 && waiting.size > 0) {
    const next: Glyph[] = [];
    for (const glyph of waiting) {
      const isNext = edge.some(
        ({ letter }) =>
          letter.turn === glyph.letter.turn &&
          Math.abs(letter.baseline - glyph.letter.baseline) < 0.5 &&
          letter.left < glyph.letter.right + reach(glyph) &&
          letter.right > glyph.letter.left - reach(glyph),
      );
      if (isNext) next.push(glyph);
    }
    for (const glyph of next) {
      waiting.delete(glyph);
      over.add(glyph);
    }
    edge = next;
  }
  return over;
}

/** Every letter that the page draws, whether it can be seen or not, and how much of it is picture. */
function glyphsOf(
  mu: Mu,
  from: Pick<mupdf.DisplayList | mupdf.PDFPage, 'run'>,
  bounds: Area,
): { readonly glyphs: Glyph[]; readonly covers: Cover[]; readonly pictured: number } {
  const glyphs: Glyph[] = [];
  const covers: Cover[] = [];
  let order = 0;
  const inks = new Map<string, Area | null>();
  const cells = new Uint8Array(400);
  const onText = (run: mupdf.Text, matrix: mupdf.Matrix) => {
    const own = order++;
    let isFirst = true;
    run.walk({
      showGlyph(font, placed, glyph, unicode) {
        const last = glyphs.at(-1);
        const text = unicode > 0 ? String.fromCodePoint(unicode) : '\uFFFD';
        if (glyph < 0) {
          // The second letter of a shape that stands for two.
          if (last !== undefined && !isFirst && unicode > 0)
            glyphs[glyphs.length - 1] = {
              ...last,
              letter: { ...last.letter, text: last.letter.text + text },
            };
          return;
        }
        const key = `${String((font as unknown as { pointer: number }).pointer)} ${String(glyph)}`;
        let shape = inks.get(key);
        if (shape === undefined) inks.set(key, (shape = inkOf(mu, font, glyph)));
        // Programs that read scans write letters without a shape. Spaces have none either.
        if (shape === null && !/[\p{L}\p{N}]/u.test(text)) return;
        const toPage = mu.Matrix.concat(placed, matrix);
        const width = font.advanceGlyph(glyph);
        const size = Math.sqrt(Math.abs(toPage[0] * toPage[3] - toPage[1] * toPage[2]));
        glyphs.push({
          letter: uprightLetter(text, cornersOf(width, toPage), [toPage[4], toPage[5]], size, {
            isFirst,
            before: last?.letter.turn ?? 0,
          }),
          ink: areaIn(shape ?? [width * 0.3, 0.2, width * 0.7, 0.3], toPage),
          hasShape: shape !== null,
          place: placeOf(width, toPage),
          middle: thick(areaIn([width * 0.3, 0.2, width * 0.7, 0.3], toPage)),
          size,
          order: own,
        });
        isFirst = false;
      },
    });
    run.destroy();
  };
  const onStroked = (run: mupdf.Text, stroke: mupdf.StrokeState, matrix: mupdf.Matrix) => {
    stroke.destroy();
    onText(run, matrix);
  };
  const onImage = (image: mupdf.Image, matrix: mupdf.Matrix) => {
    image.destroy();
    const area = areaIn([0, 0, 1, 1], matrix);
    covers.push({ area, order: order++ });
    for (let at = 0; at < cells.length; at++) {
      const x = bounds[0] + (((at % 20) + 0.5) / 20) * (bounds[2] - bounds[0]);
      const y = bounds[1] + ((Math.floor(at / 20) + 0.5) / 20) * (bounds[3] - bounds[1]);
      if (x > area[0] && x < area[2] && y > area[1] && y < area[3]) cells[at] = 1;
    }
  };
  const onPath = (path: mupdf.Path, stroke: mupdf.StrokeState | null, matrix: mupdf.Matrix) => {
    // The engine takes null for no stroke, which its types do not say.
    covers.push({ area: path.getBounds(stroke as mupdf.StrokeState, matrix), order: order++ });
    path.destroy();
    stroke?.destroy();
  };
  const device = new mu.Device({
    fillPath: (path, _evenOdd, matrix) => {
      onPath(path, null, matrix);
    },
    strokePath: (path, stroke, matrix) => {
      onPath(path, stroke, matrix);
    },
    fillShade: (shade, matrix) => {
      covers.push({ area: areaIn(lent(shade).getBounds(), matrix), order: order++ });
    },
    fillText: onText,
    strokeText: onStroked,
    clipText: onText,
    clipStrokeText: onStroked,
    ignoreText: onText,
    fillImage: onImage,
    fillImageMask: onImage,
  });
  try {
    from.run(device, mu.Matrix.identity);
    device.close();
  } finally {
    device.destroy();
  }
  return { glyphs, covers, pictured: cells.reduce((sum, cell) => sum + cell, 0) / cells.length };
}

/** From the line up to the height of a capital, and a little below it. */
const cornersOf = (width: number, [a, b, c, d, e, f]: mupdf.Matrix) =>
  [
    [0, 0.8],
    [width, 0.8],
    [0, -0.2],
    [width, -0.2],
  ].flatMap(([x = 0, y = 0]) => [a * x + c * y + e, b * x + d * y + f]);

/** The engine adds a point to every side of what it measures, so it measures something large. */
const ZOOM = 1000;

/** The shape of a letter of size 1. Null when it paints nothing. */
function inkOf(mu: Mu, font: mupdf.Font, glyph: number): Area | null {
  const alone = new mu.Text();
  try {
    alone.showGlyph(font, mu.Matrix.identity, glyph, 0);
    // The engine takes null for no stroke, which its types do not say.
    const none = null as unknown as mupdf.StrokeState;
    const [x0, y0, x1, y1] = alone.getBounds(none, mu.Matrix.scale(ZOOM, ZOOM));
    // Two points of its own, and some rounding.
    if (x1 - x0 <= 4 || y1 - y0 <= 4) return null;
    return [(x0 + 1) / ZOOM, (y0 + 1) / ZOOM, (x1 - 1) / ZOOM, (y1 - 1) / ZOOM];
  } finally {
    alone.destroy();
  }
}

interface Seen {
  /** Letters that nobody reads, because next to nothing of their ink is seen. */
  readonly unread: ReadonlySet<Glyph>;
  /** How much of its ink is seen, from 0 to 1, of every letter that was looked at closely. */
  readonly shares: ReadonlyMap<Glyph, number>;
  /** Those of them that lie under something. */
  readonly covered: ReadonlySet<Glyph>;
  readonly faint: readonly Glyph[];
}

function unseenOf(
  mu: Mu,
  list: mupdf.DisplayList,
  bounds: Area,
  glyphs: readonly Glyph[],
  covers: readonly Cover[],
): Seen {
  const quick = twice(mu, list, bounds, QUICK);
  const mayBeUnder = lastOn(covers, bounds);
  // Whole pixels that nothing beside the letter reaches into. The edge of a box can leave some of them.
  const doubtful = glyphs.filter(
    (glyph) => !glyph.hasShape || mayBeUnder(glyph) || changeIn(quick, glyph.ink, 'inside') < PLAIN,
  );
  const unread = new Set<Glyph>();
  const shares = new Map<Glyph, number>();
  const covered = new Set<Glyph>();
  const faint: Glyph[] = [];
  if (doubtful.length === 0) return { unread, shares, covered, faint };
  const inside = doubtful.filter(({ ink }) => isOn(ink, bounds));
  const around: Area =
    inside.length === 0
      ? bounds
      : [
          Math.max(bounds[0], Math.min(...inside.map(({ ink }) => ink[0])) - 1),
          Math.max(bounds[1], Math.min(...inside.map(({ ink }) => ink[1])) - 1),
          Math.min(bounds[2], Math.max(...inside.map(({ ink }) => ink[2])) + 1),
          Math.min(bounds[3], Math.max(...inside.map(({ ink }) => ink[3])) + 1),
        ];
  const close = inside.length === 0 ? undefined : twice(mu, list, around, CLOSE, true);
  for (const glyph of doubtful) {
    if (close === undefined || !glyph.hasShape || !isOn(glyph.ink, bounds)) {
      unread.add(glyph);
      shares.set(glyph, 0);
      continue;
    }
    const change = changeIn(close, glyph.ink, 'around');
    const share = change <= SAME ? 0 : shareIn(close, glyph.ink);
    shares.set(glyph, share);
    if (share > HALF) {
      if (change < FAINT) faint.push(glyph);
      continue;
    }
    const isUnder =
      mayBeUnder(glyph) &&
      covers.some(({ area, order }) => order > glyph.order && isOn(area, glyph.middle)) &&
      // White words under a box would not be seen without it either.
      coloursIn(close, glyph.ink) >= FAINT;
    if (isUnder) covered.add(glyph);
    if (isUnder || share <= FRINGE) unread.add(glyph);
    else if (change < FAINT) faint.push(glyph);
  }
  return { unread, shares, covered, faint };
}

/** Whether something may be painted over a letter after it. Coarse, and quick with many shapes. */
function lastOn(covers: readonly Cover[], [x0, y0, x1, y1]: Area): (glyph: Glyph) => boolean {
  const CELLS = 64;
  const last = new Int32Array(CELLS * CELLS).fill(-1);
  const cell = (value: number, from: number, to: number) =>
    Math.min(CELLS - 1, Math.max(0, Math.floor(((value - from) / (to - from)) * CELLS)));
  const each = ([left, top, right, bottom]: Area, work: (at: number) => void) => {
    const [from, to] = [cell(left, x0, x1), cell(right, x0, x1)];
    for (let row = cell(top, y0, y1); row <= cell(bottom, y0, y1); row++)
      for (let column = from; column <= to; column++) work(row * CELLS + column);
  };
  for (const { area, order } of covers)
    if (isOn(area, [x0, y0, x1, y1]))
      each(area, (at) => {
        last[at] = Math.max(last[at] ?? -1, order);
      });
  return ({ ink, order }) => {
    let isLater = false;
    each(ink, (at) => {
      isLater ||= (last[at] ?? -1) > order;
    });
    return isLater;
  };
}

interface Pictures {
  readonly scale: number;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly stride: number;
  readonly all: Uint8ClampedArray;
  readonly none: Uint8ClampedArray;
  /** The text alone on white: all in black, and in its own colours. */
  readonly ink?: Uint8ClampedArray;
  readonly own?: Uint8ClampedArray;
  readonly white?: Uint8ClampedArray;
}

/** Part of the page with its text and without it. */
function twice(
  mu: Mu,
  list: mupdf.DisplayList,
  part: Area,
  wanted: number,
  isClose = false,
): Pictures {
  const [x0, y0, x1, y1] = part;
  const scale = Math.min(wanted, Math.sqrt(MOST_PIXELS / Math.max(1, (x1 - x0) * (y1 - y0))));
  const box: mupdf.Rect = [
    Math.floor(x0 * scale),
    Math.floor(y0 * scale),
    Math.ceil(x1 * scale),
    Math.ceil(y1 * scale),
  ];
  const matrix = mu.Matrix.scale(scale, scale);
  const draw = (run: (target: mupdf.DrawDevice) => void) => {
    const pixmap = new mu.Pixmap(mu.ColorSpace.DeviceRGB, box, false);
    try {
      pixmap.clear(255);
      const target = new mu.DrawDevice(mu.Matrix.identity, pixmap);
      try {
        run(target);
        target.close();
      } finally {
        target.destroy();
      }
      return { pixels: pixmap.getPixels().slice(), stride: pixmap.getStride() };
    } finally {
      pixmap.destroy();
    }
  };
  const { pixels: all, stride } = draw((target) => {
    list.run(target, matrix);
  });
  const through = (device: mupdf.Device) => {
    try {
      list.run(device, matrix);
      device.close();
    } finally {
      device.destroy();
    }
  };
  const { pixels: none } = draw((target) => {
    through(withoutText(mu, target));
  });
  const [left, top, right, bottom] = box;
  const found = { scale, left, top, right, bottom, stride, all, none };
  if (!isClose) return found;
  const { pixels: ink } = draw((target) => {
    through(onlyText(mu, target, true));
  });
  const { pixels: own } = draw((target) => {
    through(onlyText(mu, target, false));
  });
  return { ...found, ink, own, white: new Uint8ClampedArray(own.length).fill(255) };
}

/** Passes on all that is drawn but letters. What is painted only inside of letters goes with them. */
function withoutText(mu: Mu, to: mupdf.DrawDevice): mupdf.Device {
  const nothing = new mu.Path();
  const free = (...used: readonly { destroy: () => void }[]) => {
    for (const one of used) one.destroy();
  };
  const clipToNothing = () => {
    to.clipPath(nothing, false, mu.Matrix.identity);
  };
  return new mu.Device({
    drop: () => {
      nothing.destroy();
    },
    fillText: (text, _matrix, space) => {
      free(text, space);
    },
    clipText: (text) => {
      free(text);
      clipToNothing();
    },
    strokeText: (text, stroke, _matrix, space) => {
      free(text, stroke, space);
    },
    clipStrokeText: (text, stroke) => {
      free(text, stroke);
      clipToNothing();
    },
    fillPath: (path, evenOdd, matrix, space, colour, alpha) => {
      to.fillPath(path, evenOdd, matrix, space, colour as mupdf.Color, alpha);
      free(path, space);
    },
    clipPath: (path, evenOdd, matrix) => {
      to.clipPath(path, evenOdd, matrix);
      free(path);
    },
    strokePath: (path, stroke, matrix, space, colour, alpha) => {
      to.strokePath(path, stroke, matrix, space, colour as mupdf.Color, alpha);
      free(path, stroke, space);
    },
    clipStrokePath: (path, stroke, matrix) => {
      to.clipStrokePath(path, stroke, matrix);
      free(path, stroke);
    },
    fillShade: (shade, matrix, alpha) => {
      to.fillShade(lent(shade), matrix, alpha);
    },
    fillImage: (image, matrix, alpha) => {
      to.fillImage(image, matrix, alpha);
      free(image);
    },
    fillImageMask: (image, matrix, space, colour, alpha) => {
      to.fillImageMask(image, matrix, space, colour as mupdf.Color, alpha);
      free(image, space);
    },
    clipImageMask: (image, matrix) => {
      to.clipImageMask(image, matrix);
      free(image);
    },
    popClip: () => {
      to.popClip();
    },
    beginMask: (box, isLuminosity, space, colour) => {
      to.beginMask(box, isLuminosity, space, colour as mupdf.Color);
      free(space);
    },
    endMask: () => {
      to.endMask();
    },
    beginGroup: (box, space, isolated, knockout, blend, alpha) => {
      to.beginGroup(box, space, isolated, knockout, blend, alpha);
      free(space);
    },
    endGroup: () => {
      to.endGroup();
    },
    beginTile: (area, view, across, down, matrix, id, own) =>
      to.beginTile(area, view, across, down, matrix, id, own),
    endTile: () => {
      to.endTile();
    },
  });
}

/** Passes on the letters alone, wherever they would be cut off: all in black, or in their own colours. */
function onlyText(mu: Mu, to: mupdf.DrawDevice, isBlack: boolean): mupdf.Device {
  const [black, solid] = [mu.ColorSpace.DeviceGray, [0] as mupdf.Color];
  const plain = (text: mupdf.Text, matrix: mupdf.Matrix) => {
    if (isBlack) to.fillText(text, matrix, black, solid, 1);
    text.destroy();
  };
  return new mu.Device({
    fillText: (text, matrix, space, colour, alpha) => {
      if (isBlack) to.fillText(text, matrix, black, solid, 1);
      else to.fillText(text, matrix, space, colour as mupdf.Color, alpha);
      text.destroy();
      space.destroy();
    },
    strokeText: (text, stroke, matrix, space, colour, alpha) => {
      if (isBlack) to.strokeText(text, stroke, matrix, black, solid, 1);
      else to.strokeText(text, stroke, matrix, space, colour as mupdf.Color, alpha);
      text.destroy();
      stroke.destroy();
      space.destroy();
    },
    clipText: plain,
    clipStrokeText: (text, stroke, matrix) => {
      stroke.destroy();
      plain(text, matrix);
    },
    ignoreText: plain,
  });
}

/** How much of the ink in a place changes what is seen there, from 0 to 1. */
function shareIn(
  { scale, left, top, right, bottom, stride, all, none, ink }: Pictures,
  [x0, y0, x1, y1]: Area,
): number {
  let [whole, seen] = [0, 0];
  for (
    let y = Math.max(top, Math.floor(y0 * scale));
    y < Math.min(bottom, Math.ceil(y1 * scale));
    y++
  )
    for (
      let x = Math.max(left, Math.floor(x0 * scale));
      x < Math.min(right, Math.ceil(x1 * scale));
      x++
    ) {
      const at = (y - top) * stride + (x - left) * 3;
      const amount = 255 - (ink?.[at] ?? 255);
      if (amount === 0) continue;
      whole += amount;
      const change = Math.max(
        Math.abs((all[at] ?? 0) - (none[at] ?? 0)),
        Math.abs((all[at + 1] ?? 0) - (none[at + 1] ?? 0)),
        Math.abs((all[at + 2] ?? 0) - (none[at + 2] ?? 0)),
      );
      if (change > SAME) seen += amount;
    }
  // Without any ink of its own, what changes there is not this letter.
  return whole === 0 ? 1 : seen / whole;
}

/** How far the letters in a place are from white. */
const coloursIn = ({ own, white, ...rest }: Pictures, place: Area): number =>
  own === undefined ? 0 : changeIn({ ...rest, all: own, none: white ?? own }, place, 'around');

/** The largest difference in a part of the two pictures, of 255. */
function changeIn(
  { scale, left, top, right, bottom, stride, all, none }: Pictures,
  [x0, y0, x1, y1]: Area,
  which: 'inside' | 'around',
): number {
  const [down, up] = which === 'inside' ? [Math.ceil, Math.floor] : [Math.floor, Math.ceil];
  let most = 0;
  for (let y = Math.max(top, down(y0 * scale)); y < Math.min(bottom, up(y1 * scale)); y++)
    for (let x = Math.max(left, down(x0 * scale)); x < Math.min(right, up(x1 * scale)); x++) {
      const at = (y - top) * stride + (x - left) * 3;
      for (let part = at; part < at + 3; part++)
        most = Math.max(most, Math.abs((all[part] ?? 0) - (none[part] ?? 0)));
      if (which === 'inside' && most >= PLAIN) return most;
    }
  return most;
}
