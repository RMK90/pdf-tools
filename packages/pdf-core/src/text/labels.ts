import type * as mupdf from 'mupdf';
import { nameOf, readOperators, stringBytes, type Token } from '../redact/content.ts';
import { widthOf } from '../redact/fonts.ts';
import { bytesOf, contentOf } from '../redact/walk.ts';
import { labelIn } from '../repair-arabic/labels.ts';
import { saysNothing } from '../repair-arabic/letters.ts';
import type { Drawn } from './letters.ts';

type PDFObject = mupdf.PDFObject;
type Point = readonly [x: number, y: number];

/** A sign as the page draws it. */
interface Sign {
  readonly glyph: number;
  readonly key: string;
  /** What the table of its font says. */
  readonly text: string;
  readonly at: Point;
  /** From where it stands to where the next one would. */
  readonly step: Point;
}

/** A label, and which signs of the page it stands around, counted in the order in which they are drawn. */
interface Label {
  readonly letters: string;
  readonly from: number;
  to: number;
}

/** Forms can draw forms, and files that go round in circles exist. */
const DEEPEST = 12;

/**
 * A program can put a label for copying, `ActualText`, around signs, with the letters they stand for. It
 * counts only where the table of the font says nothing of the signs that need it: a font that draws ب as a
 * shape and a dot uses the shape for ت and ن too, so no table can name it. A label never overrules a table.
 * See docs/tools/pdf-to-text.md, "Labels for copying".
 */
export function withLabels(
  mu: typeof mupdf,
  page: mupdf.PDFPage,
  lines: readonly Drawn[][],
): readonly Drawn[][] {
  const isUnknown = ({ text }: Pick<Drawn, 'text'>) => saysNothing(text);
  if (!lines.some((line) => line.some(isUnknown))) return lines;
  const found = labelsOf(page.getObject());
  if (found.labels.length === 0) return lines;
  const signs = signsOf(mu, page);
  // The engine leaves out what is on a hidden layer. Then nobody can say which sign has which label.
  if (signs.length !== found.count) return lines;

  const names = new Map<string, { readonly name: string; readonly signs: readonly Sign[] }>();
  const hidden = new Set<string>();
  const rooms: Sign[] = [];
  for (const { letters, from, to } of found.labels) {
    const { name, signs: own } = unnamedPart(letters, signs.slice(from, to));
    const [first, ...others] = own;
    if (first === undefined || saysNothing(name) || !own.every(isUnknown)) continue;
    names.set(first.key, { name, signs: own });
    for (const { key } of others) hidden.add(key);
    rooms.push(...own);
  }
  if (names.size === 0) return lines;
  // The engine takes two unknown signs near each other for one, and a space for the room of the other.
  const drawn = new Set(signs.map(({ key, text }) => `${key} ${text}`));
  const isInvented = ({ text, origin, quad, size }: Drawn) => {
    if (text !== ' ' || drawn.has(`${keyOf(origin)}  `)) return false;
    const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = quad;
    const middle: Point = [origin[0] + (x1 - x0) / 2, origin[1] + (y1 - y0) / 2];
    return rooms.some((room) => isInRoom(room, middle, size));
  };
  return lines.map((line) =>
    line.flatMap((letter) => {
      if (!isUnknown(letter)) return isInvented(letter) ? [] : [letter];
      const key = keyOf(letter.origin);
      const own = names.get(key);
      if (own !== undefined) return [named(letter, own.name, own.signs)];
      return hidden.has(key) ? [] : [letter];
    }),
  );
}

/**
 * What the label says and the tables do not: both without what they have in common at either end. A label
 * is in reading order and Arabic signs are often drawn from the left, so each end is compared with both.
 */
function unnamedPart(letters: string, signs: readonly Sign[]) {
  let [name, own] = [letters, signs];
  for (;;) {
    const known = [own[0], own.at(-1)].find((sign) => {
      const text = sign && plain(sign.text);
      return text !== undefined && (name.startsWith(text) || name.endsWith(text));
    });
    if (known === undefined) return { name, signs: own };
    const text = plain(known.text);
    name = name.startsWith(text) ? name.slice(text.length) : name.slice(0, -text.length);
    own = own.filter((sign) => sign !== known);
  }
}

/** Tables often name the shape that a letter has in its word. Unicode gives a mark alone a space to stand on. */
const plain = (text: string) => text.normalize('NFKC').trim() || text;

/** One letter in the room of all these signs. Dots stand off the line, so the widest sign says where it is. */
function named({ quad, origin, size }: Drawn, text: string, signs: readonly Sign[]): Drawn {
  const lengthOf = ({ step }: Sign) => Math.hypot(...step);
  const main = signs.reduce((one, other) => (lengthOf(other) > lengthOf(one) ? other : one));
  const length = lengthOf(main);
  if (length === 0) return { quad, origin, size, text };
  const [ux, uy] = [main.step[0] / length, main.step[1] / length];
  let [from, to] = [0, length];
  for (const sign of signs) {
    if (lengthOf(sign) === 0) continue;
    const start = (sign.at[0] - main.at[0]) * ux + (sign.at[1] - main.at[1]) * uy;
    [from, to] = [Math.min(from, start), Math.max(to, start + lengthOf(sign))];
  }
  const [ulx = 0, uly = 0, , , llx = 0, lly = 0] = quad;
  const [dx, dy] = [main.at[0] - origin[0], main.at[1] - origin[1]];
  const moved = (x: number, y: number, along: number): Point => [
    x + dx + ux * along,
    y + dy + uy * along,
  ];
  return {
    text,
    quad: [
      ...moved(ulx, uly, from),
      ...moved(ulx, uly, to),
      ...moved(llx, lly, from),
      ...moved(llx, lly, to),
    ],
    origin: moved(...origin, from),
    size,
  };
}

/** Between the beginning and the end of a sign, and not on another line. */
function isInRoom({ at, step }: Sign, [x, y]: Point, size: number): boolean {
  const length = Math.hypot(...step);
  if (length === 0) return false;
  const [ux, uy] = [step[0] / length, step[1] / length];
  const [dx, dy] = [x - at[0], y - at[1]];
  const along = dx * ux + dy * uy;
  return along > 0 && along < length && Math.abs(dx * uy - dy * ux) < size / 2;
}

/** The engine places a sign alike each time that it reads a page. */
const keyOf = ([x, y]: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;

/** Every sign of the content of a page, in the order in which it is drawn. */
function signsOf(mu: typeof mupdf, page: mupdf.PDFPage): Sign[] {
  const signs: Sign[] = [];
  let last: { readonly way: string; readonly signs: readonly Sign[] } | undefined;
  const onText = (way: string) => (run: mupdf.Text, matrix: mupdf.Matrix) => {
    const own: Sign[] = [];
    run.walk({
      showGlyph(font, place, glyph, unicode) {
        // The second letter of a sign that stands for two.
        if (glyph < 0) return;
        const [a, b, , , x, y] = mu.Matrix.concat(place, matrix);
        const width = font.advanceGlyph(glyph);
        const text = unicode > 0 ? String.fromCodePoint(unicode) : '\uFFFD';
        own.push({ glyph, key: keyOf([x, y]), text, at: [x, y], step: [a * width, b * width] });
      },
    });
    // Text that is filled and has an outline comes twice.
    const isAgain =
      last !== undefined &&
      last.way !== way &&
      last.signs.length === own.length &&
      own.every(({ glyph, key }, at) => {
        const other = last?.signs[at];
        return other?.glyph === glyph && other.key === key;
      });
    if (isAgain) return;
    last = { way, signs: own };
    signs.push(...own);
  };
  const [stroke, clipStroke] = [onText('stroke'), onText('clip-stroke')];
  const device = new mu.Device({
    fillText: onText('fill'),
    strokeText: (run, _stroke, matrix) => {
      stroke(run, matrix);
    },
    clipText: onText('clip'),
    clipStrokeText: (run, _stroke, matrix) => {
      clipStroke(run, matrix);
    },
    ignoreText: onText('ignore'),
  });
  try {
    page.runPageContents(device, mu.Matrix.identity);
    device.close();
  } finally {
    device.destroy();
  }
  return signs;
}

/** "count" is not a number when it cannot be told how many signs a page has. */
function labelsOf(page: PDFObject): { readonly labels: readonly Label[]; readonly count: number } {
  const labels: Label[] = [];
  let count = 0;
  /** The label that everything here belongs to. One inside another says nothing more. */
  let open: Label | undefined;

  const readStream = (content: Uint8Array, resources: PDFObject, depth: number) => {
    const begun: (Label | undefined)[] = [];
    const saved: (PDFObject | undefined)[] = [];
    let font: PDFObject | undefined;
    const inResources = (kind: string, name: Token | undefined) => {
      if (name?.kind !== 'name' || !resources.isDictionary()) return undefined;
      const found = resources.get(kind, nameOf(content, name));
      return found.isNull() ? undefined : found;
    };
    readOperators(content, (operator, operands) => {
      switch (operator) {
        case 'q':
          saved.push(font);
          return;
        case 'Q':
          if (saved.length > 0) font = saved.pop();
          return;
        case 'Tf':
          font = inResources('Font', operands[0]);
          return;
        case 'gs':
          font = fontIn(inResources('ExtGState', operands[0])) ?? font;
          return;
        case 'BMC':
        case 'BDC': {
          const letters =
            operator === 'BDC' && open === undefined
              ? (labelIn(content, operands) ?? textIn(inResources('Properties', operands[1])))
              : undefined;
          const own = letters === undefined ? undefined : { letters, from: count, to: count };
          begun.push(own);
          open ??= own;
          return;
        }
        case 'EMC': {
          const own = begun.pop();
          if (own === undefined) return;
          own.to = count;
          labels.push(own);
          open = undefined;
          return;
        }
        case 'Do': {
          const object = inResources('XObject', operands[0]);
          if (object?.isStream() !== true || object.get('Subtype').toString() !== '/Form') return;
          if (depth === DEEPEST) {
            count = NaN;
            return;
          }
          const own = object.get('Resources');
          readStream(bytesOf(object), own.isDictionary() ? own : resources, depth + 1);
          return;
        }
        case 'Tj':
        case 'TJ':
        case "'":
        case '"': {
          const size = font?.isDictionary() === true ? widthOf(font) : undefined;
          if (size === undefined) count = NaN;
          for (const token of operands)
            if (token.kind === 'string' || token.kind === 'hex')
              count += Math.floor(stringBytes(content, token).length / (size ?? 1));
        }
      }
    });
    // A label that its piece of content does not end is no label.
    if (begun.includes(open)) open = undefined;
  };
  readStream(contentOf(page), page.getInheritable('Resources'), 0);
  return { labels, count };
}

function fontIn(state: PDFObject | undefined): PDFObject | undefined {
  const font = state?.isDictionary() === true ? state.get('Font', 0) : undefined;
  return font?.isDictionary() === true ? font : undefined;
}

/** The label in a list of properties that the content names. */
function textIn(list: PDFObject | undefined): string | undefined {
  const text = list?.isDictionary() === true ? list.get('ActualText') : undefined;
  return text?.isString() === true ? text.asString() : undefined;
}
