import type * as mupdf from 'mupdf';
import { number } from '../text/font-sheet.ts';

/** What a form says about the edge of a field and what lies behind the words. */
export interface FieldFrame {
  /** Drawn first. */
  readonly behind: string;
  /** How far the edge goes into the field, in points. */
  readonly edge: number;
  /** The edge without the slopes of a raised or sunk field. The cells of a comb begin there. */
  readonly line: number;
}

/** Text fields: one letter in each cell. */
const COMB = 1 << 24;
/** Several lines, a code word and the name of a file are never in cells (ISO 32000-1, Table 228). */
const NEVER_COMB = (1 << 12) | (1 << 13) | (1 << 20);

/** How many cells a field is divided into, if it is. */
export function cellsOf(widget: mupdf.PDFObject): number | undefined {
  const [flags, length] = [widget.getInheritable('Ff'), widget.getInheritable('MaxLen')];
  const own = flags.isNumber() ? flags.asNumber() : 0;
  if (String(widget.getInheritable('FT')) !== '/Tx') return undefined;
  if ((own & COMB) === 0 || (own & NEVER_COMB) !== 0 || !length.isNumber()) return undefined;
  return length.asNumber() > 0 ? length.asNumber() : undefined;
}

/**
 * The frame and the background of a field, from the entries MK, BS and Border, in a box of this size. As the viewer of
 * Chrome draws them: a raised or a sunk one has slopes of the same width inside of its line.
 */
export function frameOf(
  widget: mupdf.PDFObject,
  width: number,
  height: number,
  cells: number | undefined,
): FieldFrame {
  const ground = colourOf(widget.get('MK', 'BG'));
  const colour = colourOf(widget.get('MK', 'BC'));
  const { line, style, dashes } = borderOf(widget);
  const parts: string[] = [];
  if (ground !== undefined)
    parts.push(`${ground.fill} 0 0 ${number(width)} ${number(height)} re f`);

  const hasSlopes = (style === 'B' || style === 'I') && line > 0;
  if (hasSlopes) {
    const [above, below] = style === 'B' ? [1, 0.5] : [0.5, 0.75];
    const corner = (x: number, y: number) =>
      `${number(x < 0 ? width + x : x)} ${number(y < 0 ? height + y : y)}`;
    const [near, far] = [line, line * 2];
    const slope = (grey: number, points: readonly (readonly [number, number])[]) => {
      const [first = '', ...others] = points.map(([x, y]) => corner(x, y));
      return `${String(grey)} g ${first} m ${others.map((point) => `${point} l`).join(' ')} f`;
    };
    parts.push(
      slope(above, [
        ...([
          [near, near],
          [near, -near],
          [-near, -near],
        ] as const),
        ...([
          [-far, -far],
          [far, -far],
          [far, far],
        ] as const),
      ]),
      slope(below, [
        ...([
          [-near, -near],
          [-near, near],
          [near, near],
        ] as const),
        ...([
          [far, far],
          [-far, far],
          [-far, -far],
        ] as const),
      ]),
    );
  }
  const hasLine = colour !== undefined && line > 0;
  if (hasLine) {
    const dash = style === 'D' ? `[${dashes.map(number).join(' ')}] 0 d ` : '';
    parts.push(
      style === 'U'
        ? `${colour.stroke} ${number(line)} w 0 ${number(line / 2)} m ${number(width)} ${number(line / 2)} l S`
        : `${colour.stroke} ${number(line)} w ${dash}${[line / 2, line / 2, width - line, height - line].map(number).join(' ')} re S`,
    );
    // Lines between the cells. A raised, sunk or underlined field has none in Chrome either.
    if (cells !== undefined && (style === 'S' || style === 'D')) {
      const step = (width - 2 * line) / cells;
      for (let at = 1; at < cells; at++) {
        const x = number(line + at * step);
        parts.push(`${x} ${number(line)} m ${x} ${number(height - line)} l S`);
      }
    }
  }
  return {
    behind: parts.length === 0 ? '' : `q ${parts.join('\n')} Q`,
    edge: hasSlopes ? line * 2 : hasLine ? line : 0,
    line: hasLine || hasSlopes ? line : 0,
  };
}

/** The operators for a colour of one, three or four parts. An empty list is no colour. */
function colourOf(
  list: mupdf.PDFObject,
): { readonly fill: string; readonly stroke: string } | undefined {
  if (!list.isArray()) return undefined;
  const parts = numbersIn(list);
  const operators = { 1: ['g', 'G'], 3: ['rg', 'RG'], 4: ['k', 'K'] }[parts.length];
  if (operators === undefined) return undefined;
  const [fill = '', stroke = ''] = operators.map(
    (name) => `${parts.map(number).join(' ')} ${name}`,
  );
  return { fill, stroke };
}

/** One point wide and plain, unless the form says something else (ISO 32000-1, 12.5.4). */
function borderOf(widget: mupdf.PDFObject) {
  const own = widget.get('BS');
  const width = own.isDictionary() ? own.get('W') : widget.get('Border', 2);
  const dash = own.isDictionary() ? own.get('D') : widget.get('Border', 3);
  const named = own.isDictionary() ? own.get('S') : undefined;
  const isDashedBefore = !own.isDictionary() && dash.isArray() && dash.length > 0;
  const style = named?.isName() === true ? named.asName() : isDashedBefore ? 'D' : 'S';
  const dashes = dash.isArray() ? numbersIn(dash).filter((one) => one >= 0) : [];
  return {
    line: width.isNumber() ? Math.max(width.asNumber(), 0) : 1,
    style: ['S', 'D', 'B', 'I', 'U'].includes(style) ? style : 'S',
    dashes: dashes.some((one) => one > 0) ? dashes : [3],
  };
}

function numbersIn(list: mupdf.PDFObject): number[] {
  const numbers: number[] = [];
  list.forEach((one) => {
    if (one.isNumber()) numbers.push(one.asNumber());
  });
  return numbers;
}
