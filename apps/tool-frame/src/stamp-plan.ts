import { countLine, locales, type Locale } from '@pdf-tools/i18n/words';
import type { RemoteContent, StampPlace } from '@pdf-tools/pdf-core';
import {
  batesNumber,
  inDigits,
  type Digits,
  type OptionValues,
  type StampInput,
} from '@pdf-tools/ui';

/** Where text and pictures go on the pages, see docs/tools/stamps.md. In points. */

type Across = 'left' | 'center' | 'right';
type Down = 'top' | 'middle' | 'bottom';

interface PageShape {
  readonly width: number;
  readonly height: number;
}

const POINTS_PER_MM = 72 / 25.4;
const SHARE = { left: 0, center: 0.5, right: 1, top: 0, middle: 0.5, bottom: 1 } as const;
const INK = [0.1, 0.1, 0.1] as const;
/** Between a watermark and the edges of the page. */
const EDGE = 24;

export interface PageNumberOptions {
  readonly position: `${'top' | 'bottom'}-${Across}`;
  readonly format: 'number' | 'of' | `words-${Locale}`;
  readonly digits: Digits;
  readonly start: number;
  /** Counted from 1. Pages before it get no number. */
  readonly firstPage: number;
  /** In millimetres. */
  readonly margin: number;
  readonly size: number;
  readonly bold: boolean;
}

/** Of a format in words, which has the direction of its language. */
const languageOf = (format: PageNumberOptions['format']): Locale | undefined =>
  format === 'number' || format === 'of' ? undefined : (format.slice('words-'.length) as Locale);

function numberLine(format: PageNumberOptions['format'], page: number, last: number): string {
  const language = languageOf(format);
  if (language !== undefined) return countLine(language, page, last);
  return format === 'of' ? `${String(page)} / ${String(last)}` : String(page);
}

export function pageNumberPlan(
  options: PageNumberOptions,
  pages: readonly PageShape[],
): StampInput {
  const { position, format, digits, start, firstPage, margin, size, bold } = options;
  const [down, across] = position.split('-') as ['top' | 'bottom', Across];
  // The last number, not the count of pages, so that no page says "7 / 5".
  const last = start + pages.length - firstPage;
  const language = languageOf(format);
  const plan = new Plan(size, language === undefined ? 'ltr' : locales[language].dir, bold);
  for (const [page, shape] of pages.entries()) {
    if (page < firstPage - 1) continue;
    const line = numberLine(format, start + page - firstPage + 1, last);
    plan.write(inDigits(line, digits), page, atMargin(shape, down, across, margin));
  }
  return plan;
}

export interface BatesOptions {
  readonly position: `${'top' | 'bottom'}-${Across}`;
  readonly margin: number;
  readonly size: number;
  readonly bold: boolean;
}

/** One file of a sequence. "first" is the number of its first page. */
export function batesPlan(
  options: OptionValues,
  first: number,
  direction: 'ltr' | 'rtl',
  pages: readonly PageShape[],
): StampInput {
  // The interface makes the options from the same schema, so they have these types.
  const { position, margin, size, bold } = options as unknown as BatesOptions;
  const [down, across] = position.split('-') as ['top' | 'bottom', Across];
  const plan = new Plan(size, direction, bold);
  for (const [page, shape] of pages.entries()) {
    plan.write(batesNumber(options, first + page), page, atMargin(shape, down, across, margin));
  }
  return plan;
}

export interface HeaderFooterOptions {
  readonly headerStart: string;
  readonly headerCenter: string;
  readonly headerEnd: string;
  readonly footerStart: string;
  readonly footerCenter: string;
  readonly footerEnd: string;
  readonly direction: 'ltr' | 'rtl';
  readonly digits: Digits;
  readonly margin: number;
  readonly size: number;
  /** For all six places. */
  readonly bold: boolean;
}

const PLACES = [
  ['headerStart', 'top', 'start'],
  ['headerCenter', 'top', 'center'],
  ['headerEnd', 'top', 'end'],
  ['footerStart', 'bottom', 'start'],
  ['footerCenter', 'bottom', 'center'],
  ['footerEnd', 'bottom', 'end'],
] as const;

export function headerFooterPlan(
  options: HeaderFooterOptions,
  pages: readonly PageShape[],
  date: string,
): StampInput {
  const { direction, digits, margin, size, bold } = options;
  const isLtr = direction === 'ltr';
  const sides = {
    start: isLtr ? 'left' : 'right',
    center: 'center',
    end: isLtr ? 'right' : 'left',
  } as const;
  const plan = new Plan(size, direction, bold);
  for (const [page, shape] of pages.entries()) {
    const values: Readonly<Record<string, string>> = {
      page: inDigits(String(page + 1), digits),
      pages: inDigits(String(pages.length), digits),
      date: inDigits(date, digits),
    };
    for (const [name, down, side] of PLACES) {
      const text = options[name].replace(/\{(\w+)\}/g, (all, token: string) =>
        Object.hasOwn(values, token) ? (values[token] ?? all) : all,
      );
      if (text.trim() === '') continue;
      plan.write(text.trim(), page, atMargin(shape, down, sides[side], margin));
    }
  }
  return plan;
}

export interface WatermarkOptions {
  readonly position: `${Down}-${Across}` | 'diagonal';
  /** Degrees clockwise. Not used from corner to corner, which gives its own. */
  readonly rotation: number;
  /** In percent. */
  readonly opacity: number;
  /** Width in percent of the width of the page. */
  readonly size: number;
  readonly below: boolean;
}

/** Places for the first content, "size" large. Turned around its middle, it stays on the page. */
export function watermarkPlaces(
  options: WatermarkOptions,
  [width, height]: readonly [number, number],
  shapes: readonly PageShape[],
  pages: readonly number[],
): StampPlace[] {
  const { position, opacity, below } = options;
  return pages.flatMap((page) => {
    const shape = shapes[page];
    if (shape === undefined) return [];
    const isDiagonal = position === 'diagonal';
    const rotation = isDiagonal
      ? (-Math.atan2(shape.height, shape.width) * 180) / Math.PI
      : options.rotation;
    // From corner to corner there is more room than from side to side.
    const across = isDiagonal ? Math.hypot(shape.width, shape.height) : shape.width;
    const wanted = (across * options.size) / 100 / width;
    // What it covers once it is turned.
    const [cos, sin] = [Math.cos, Math.sin].map((of) => Math.abs(of((rotation * Math.PI) / 180)));
    const covered = {
      width: width * (cos ?? 1) + height * (sin ?? 0),
      height: width * (sin ?? 0) + height * (cos ?? 1),
    };
    const scale = Math.min(wanted, shape.width / covered.width, shape.height / covered.height);
    const [down, side] = isDiagonal
      ? (['middle', 'center'] as const)
      : (position.split('-') as [Down, Across]);
    const middle = (whole: number, part: number, share: number) => {
      const edge = Math.min(EDGE, (whole - part) / 2);
      return edge + part / 2 + (whole - part - 2 * edge) * share;
    };
    return [
      {
        content: 0,
        page,
        at: [
          middle(shape.width, covered.width * scale, SHARE[side]),
          middle(shape.height, covered.height * scale, SHARE[down]),
        ],
        anchor: [0.5, 0.5],
        size: [width * scale, height * scale],
        rotation,
        opacity: opacity / 100,
        below,
      },
    ];
  });
}

/** Lines of text at places, each different line written once. */
class Plan implements StampInput {
  readonly contents: RemoteContent[] = [];
  readonly places: StampPlace[] = [];
  readonly #known = new Map<string, number>();
  readonly #size: number;
  readonly #direction: 'ltr' | 'rtl';
  readonly #bold: boolean;

  constructor(size: number, direction: 'ltr' | 'rtl', bold: boolean) {
    this.#size = size;
    this.#direction = direction;
    this.#bold = bold;
  }

  write(text: string, page: number, place: Pick<StampPlace, 'at' | 'anchor'>): void {
    let content = this.#known.get(text);
    if (content === undefined) {
      content = this.contents.length;
      this.#known.set(text, content);
      this.contents.push({
        type: 'text',
        text,
        size: this.#size,
        color: INK,
        direction: this.#direction,
        align: 'start',
        bold: this.#bold,
      });
    }
    this.places.push({ content, page, ...place });
  }
}

function atMargin(
  { width, height }: PageShape,
  down: 'top' | 'bottom',
  across: Across,
  millimetres: number,
): Required<Pick<StampPlace, 'at' | 'anchor'>> {
  const margin = millimetres * POINTS_PER_MM;
  const x = { left: margin, center: width / 2, right: width - margin }[across];
  const y = down === 'top' ? margin : height - margin;
  return { at: [x, y], anchor: [SHARE[across], SHARE[down]] };
}
