import type * as mupdf from 'mupdf';
import { EngineError } from '../../engine.ts';
import type { Color } from '../../stamp/index.ts';
import type { Area, Spot } from '../shapes.ts';
import { colorIn, hasColour, recolouredForm, shallow } from './recolour.ts';
import type {
  FileMark,
  FileMarkChange,
  FileMarkKind,
  FileMarkOnPage,
  FileMarkPicture,
  FileMarksFrom,
  MarkTrace,
} from './report.ts';
import { said, wordsOf } from './words.ts';

/**
 * The marks that a file has, whichever program made them: what they say, and what becomes of them
 * (docs/tools/edit-pdf-marks.md). One is known by its place in the list of its page, which no other kind of work in
 * the editor changes before this.
 */

const KINDS: Readonly<Record<string, FileMarkKind>> = {
  Highlight: 'highlight',
  Underline: 'underline',
  StrikeOut: 'strike',
  Squiggly: 'squiggle',
  Ink: 'ink',
  Line: 'line',
  Square: 'box',
  Circle: 'oval',
  Text: 'note',
  Stamp: 'stamp',
  Polygon: 'shape',
  PolyLine: 'shape',
  FreeText: 'text',
  Caret: 'caret',
  FileAttachment: 'file',
};
/** The engine keeps these apart from all others. */
const NO_ANNOTATIONS = new Set(['Link', 'Popup', 'Widget']);
/** Parts of the page, such as films, or of the way it is printed. */
const NO_MARKS = new Set(
  'Screen Movie RichMedia 3D PrinterMark TrapNet Watermark Projection'.split(' '),
);
const ON_WORDS: readonly FileMarkKind[] = ['highlight', 'underline', 'strike', 'squiggle'];
/** Kinds that the editor makes as well. */
const OWN: readonly FileMarkKind[] = [
  ...['highlight', 'underline', 'strike', 'ink', 'line', 'arrow', 'box', 'oval'],
  ...['note', 'stamp'],
] as FileMarkKind[];
const ARROWS = new Set(['OpenArrow', 'ClosedArrow', 'ROpenArrow', 'RClosedArrow']);
/** Flags of an annotation: not shown at all, or only on paper. */
const HIDDEN = 2 | 32;

/** A mark of a page, and all that goes with it. */
interface Found {
  readonly id: number;
  readonly kind: FileMarkKind;
  readonly own: mupdf.PDFObject;
  /** Others that are one thing with it, as the two parts of "replace this text". */
  readonly parts: readonly mupdf.PDFObject[];
  readonly replies: readonly mupdf.PDFObject[];
  /** Which annotations the engine draws for it, by their place in the list of the page. */
  readonly drawn: readonly number[];
}
type Matrix = mupdf.Matrix;

const isSame = (one: mupdf.PDFObject, other: mupdf.PDFObject) =>
  one.isIndirect() && other.isIndirect() && one.asIndirect() === other.asIndirect();

/**
 * The entries of a page's list that the engine gives as annotations, in the same order. Its own objects for them
 * are no use: it changes some as it opens the page, and copies those that stand in the list themselves.
 */
function entriesOf(page: mupdf.PDFObject): mupdf.PDFObject[] {
  const list = page.get('Annots');
  if (!list.isArray()) return [];
  return Array.from({ length: list.length }, (_, at) => list.get(at)).filter(
    (one) => one.isDictionary() && !NO_ANNOTATIONS.has(one.get('Subtype').asName()),
  );
}

/** The marks of a page, each with its replies. What hangs on nothing stands for itself. */
function marksOf(all: readonly mupdf.PDFObject[]): Found[] {
  const above = all.map((one) => {
    const target = one.get('IRT');
    return target.isNull() ? -1 : all.findIndex((other) => isSame(other, target));
  });
  /** What it hangs on in the end, and whether it is a part of that. */
  const roots = all.map((one, at) => {
    let isPart = true;
    let root = at;
    for (let steps = 0; (above[root] ?? -1) >= 0 && steps < all.length; steps++) {
      isPart &&= all[root]?.get('RT').asName() === 'Group';
      root = above[root] ?? -1;
    }
    // In a circle, nothing is the first.
    return (above[root] ?? -1) >= 0 ? { root: at, isPart: true } : { root, isPart };
  });
  return all.flatMap((own, id) => {
    const type = own.get('Subtype').asName();
    if (roots[id]?.root !== id || NO_MARKS.has(type)) return [];
    const with_ = roots.flatMap(({ root, isPart }, at) =>
      root === id && at !== id ? [{ at, isPart, own: all[at] as mupdf.PDFObject }] : [],
    );
    const kind = type === 'Line' && hasArrow(own) ? 'arrow' : (KINDS[type] ?? 'other');
    return [
      {
        ...{ id, kind, own },
        parts: with_.filter(({ isPart }) => isPart).map((one) => one.own),
        replies: with_.filter(({ isPart }) => !isPart).map((one) => one.own),
        drawn: [id, ...with_.map(({ at }) => at)],
      },
    ];
  });
}

function hasArrow(line: mupdf.PDFObject): boolean {
  const ends = line.get('LE');
  return ends.isArray() && [0, 1].some((at) => ARROWS.has(ends.get(at).asName()));
}

const numbersIn = (list: mupdf.PDFObject): number[] =>
  list.isArray() ? Array.from({ length: list.length }, (_, at) => list.get(at).asNumber()) : [];
function spotsIn(list: mupdf.PDFObject, matrix: Matrix): Spot[] {
  const numbers = numbersIn(list);
  const spots: Spot[] = [];
  for (let at = 0; at + 1 < numbers.length; at += 2)
    spots.push(moved([numbers[at] ?? 0, numbers[at + 1] ?? 0], matrix));
  return spots;
}
const moved = ([x, y]: Spot, [a, b, c, d, e, f]: Matrix): Spot => [
  a * x + c * y + e,
  b * x + d * y + f,
];
function around(spots: readonly Spot[]): Area {
  const [xs, ys] = [spots.map(([x]) => x), spots.map(([, y]) => y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Where words are that a mark lies on, line by line. */
function areasOf(own: mupdf.PDFObject, toSeen: Matrix): Area[] {
  const spots = spotsIn(own.get('QuadPoints'), toSeen);
  return Array.from({ length: Math.floor(spots.length / 4) }, (_, at) =>
    around(spots.slice(at * 4, at * 4 + 4)),
  ).filter(({ width, height }) => Number.isFinite(width + height));
}

function linesOf(own: mupdf.PDFObject, toSeen: Matrix): Spot[][] {
  const ink = own.get('InkList');
  const lists = ink.isArray()
    ? Array.from({ length: ink.length }, (_, at) => ink.get(at))
    : [own.get('L'), own.get('Vertices')];
  return lists.map((list) => spotsIn(list, toSeen)).filter(({ length }) => length > 0);
}

/** The picture that is shown, of the several that a mark can have. */
function shown(own: mupdf.PDFObject): { readonly form: mupdf.PDFObject; readonly state?: string } {
  const normal = own.get('AP', 'N');
  if (normal.isStream() || !normal.isDictionary()) return { form: normal };
  const state = own.get('AS').asName();
  return { form: normal.get(state), state };
}

/**
 * How it mixes with the page: "ink" leaves what is below it as dark as it is. Alone, one that mixes in "another" way
 * would look like something else, so it stays a part of the picture of its page.
 */
function mixOf(
  kind: FileMarkKind,
  own: mupdf.PDFObject,
  { form }: ReturnType<typeof shown>,
): 'plain' | 'ink' | 'another' {
  const modes = new Set([own.get('BM').asName()]);
  const look = (one: mupdf.PDFObject, depth: number): void => {
    // By the whole way, since nothing can be asked of what is not there.
    const [states, forms] = [one.get('Resources', 'ExtGState'), one.get('Resources', 'XObject')];
    if (states.isDictionary()) {
      states.forEach((state) => {
        const mode = state.get('BM');
        modes.add((mode.isArray() ? mode.get(0) : mode).asName());
      });
    }
    if (forms.isDictionary() && depth < 3) {
      forms.forEach((inner) => {
        if (inner.isStream()) look(inner, depth + 1);
      });
    }
  };
  if (form.isStream()) look(form, 0);
  else if (kind === 'highlight') modes.add('Multiply');
  for (const plain of ['', 'Normal', 'Compatible']) modes.delete(plain);
  if (modes.size === 0) return 'plain';
  return modes.size === 1 && modes.has('Multiply') ? 'ink' : 'another';
}

const HUGE = 1e9;
/** What can be seen of a mark at most: on the page, or beside it, from where it can be moved there. */
function seenOf(annotation: mupdf.PDFAnnotation | undefined, sheet: mupdf.Rect): Spot[] {
  const [x0, y0, x1, y1] = annotation?.getBounds() ?? [1, 1, 0, 0];
  const [width, height] = [sheet[2] - sheet[0], sheet[3] - sheet[1]];
  const from: Spot = [Math.max(x0, sheet[0] - width), Math.max(y0, sheet[1] - height)];
  const to: Spot = [Math.min(x1, sheet[2] + width), Math.min(y1, sheet[3] + height)];
  // The engine gives the largest numbers that it has for one that shows nothing.
  const [across, down] = [to[0] - from[0], to[1] - from[1]];
  const isSeen = x0 > -HUGE && across >= 0 && down >= 0 && across + down > 0;
  return isSeen ? [from, to] : [];
}

/** What the editor shows of it, and how the person can change it. */
function onPage(
  found: Found,
  annotations: readonly mupdf.PDFAnnotation[],
  sheet: mupdf.Rect,
  toSeen: Matrix,
): FileMarkOnPage {
  const { own, kind, parts } = found;
  const look = shown(own);
  const isOwn = OWN.includes(kind) && parts.length === 0;
  const mark = markOf(found, annotations, sheet);
  const mix = mixOf(kind, own, look);
  const color = colorIn(own, 'C');
  const areas = [own, ...parts].flatMap((one) => areasOf(one, toSeen));
  const lines = ['ink', 'line', 'arrow', 'shape'].includes(kind) ? linesOf(own, toSeen) : [];
  return {
    ...mark,
    ...(color === undefined ? {} : { color }),
    ...(areas.length === 0 ? {} : { areas }),
    ...(lines.length === 0 ? {} : { lines }),
    isInk: mix === 'ink',
    isHollow: (kind === 'box' || kind === 'oval') && colorIn(own, 'IC') === undefined,
    can: {
      // Words stay where they are, and so does what belongs to them.
      move:
        isOwn &&
        mix !== 'another' &&
        !ON_WORDS.includes(kind) &&
        mark.box.width + mark.box.height > 0,
      // Without a picture, every program draws it by what it says of itself.
      recolour:
        isOwn &&
        mix !== 'another' &&
        kind !== 'stamp' &&
        color !== undefined &&
        (!look.form.isStream() || hasColour(look.form, color)),
      // Some lines have their text written on them, in their picture.
      note:
        isOwn && !own.get('Cap').asBoolean() && (kind !== 'stamp' || said(own, 'Contents') !== ''),
    },
  };
}

function markOf(
  { id, kind, own, parts, replies, drawn }: Found,
  annotations: readonly mupdf.PDFAnnotation[],
  sheet: mupdf.Rect,
): FileMark {
  const boxes = drawn.slice(0, 1 + parts.length).flatMap((at) => seenOf(annotations[at], sheet));
  const flags = own.get('F').asNumber();
  const words = wordsOf(own);
  // The text of a pair can stand in either.
  const text = words.text || (parts.map((part) => wordsOf(part).text).find(Boolean) ?? '');
  return {
    ...{ id, kind, ...words, text },
    box: boxes.length === 0 ? { x: 0, y: 0, width: 0, height: 0 } : around(boxes),
    isHidden: (flags & HIDDEN) !== 0,
    replies: replies.map(wordsOf).filter((reply) => reply.text !== ''),
  };
}

const inverse = ([a, b, c, d]: Matrix, [x, y]: Spot): Spot => {
  const size = a * d - b * c;
  return [(x * d - y * c) / size, (y * a - x * b) / size];
};

const AUTHOR = ['T', 'M', 'CreationDate'];

/** The marks of one open file. */
export class FileMarks {
  readonly #mu: typeof mupdf;
  readonly #document: mupdf.PDFDocument;

  constructor(mu: typeof mupdf, document: mupdf.PDFDocument) {
    this.#mu = mu;
    this.#document = document;
  }

  /** With all that it takes to change them. */
  on(at: number): FileMarkOnPage[] {
    if (!this.#hasAny(at)) return [];
    return this.#withPage(at, (page, annotations) => {
      const [sheet, toSeen] = [page.getBounds(), page.getTransform()];
      return this.#marks(at).map((found) => onPage(found, annotations, sheet, toSeen));
    });
  }

  /** What the pages from one on have, for as long as "time" lasts, in milliseconds. */
  from(from: number, time: number): FileMarksFrom {
    const end = performance.now() + time;
    const pages: FileMarksFrom['pages'][number][] = [];
    let at = from;
    for (; at < this.#document.countPages(); at++) {
      if (at > from && performance.now() > end) break;
      if (!this.#hasAny(at)) continue;
      const marks = this.#withPage(at, (page, annotations) => {
        const sheet = page.getBounds();
        return this.#marks(at).map((found) => markOf(found, annotations, sheet));
      });
      if (marks.length > 0) pages.push({ page: at, marks });
    }
    return { pages, next: at };
  }

  /** Does something with a page while some of its marks are not drawn, with all that hangs on them. */
  without<Result>(at: number, ids: readonly number[], work: () => Result): Result {
    return this.#withPage(at, (_, annotations) => {
      const drawn = new Set(
        this.#marks(at).flatMap((found) => (ids.includes(found.id) ? found.drawn : [])),
      );
      const own = annotations.filter((_annotation, nth) => drawn.has(nth));
      for (const annotation of own) annotation.setHiddenForEditing(true);
      try {
        return work();
      } finally {
        for (const annotation of own) annotation.setHiddenForEditing(false);
      }
    });
  }

  /**
   * Marks alone, as the changed file will show them. They get their new colour in this file, are drawn, and get the
   * old one back: a copy of the file would take its memory once more.
   */
  draw(at: number, changes: readonly FileMarkChange[], scale: number): FileMarkPicture[] {
    const first = this.#document.countObjects();
    const undo: (() => void)[] = [];
    try {
      const marks = this.#marks(at);
      for (const { id, color } of changes) {
        const found = marks.find((mark) => mark.id === id);
        if (found === undefined || color === undefined) continue;
        undo.push(keeping(found.own, ['C', 'IC', 'AP']));
        recolour(this.#document, found.own, color);
      }
      return this.#withPage(at, (page, annotations) => {
        const sheet = page.getBounds();
        return changes.flatMap(({ id }) => {
          const found = marks.find((mark) => mark.id === id);
          return found === undefined ? [] : this.#pictureOf(found, annotations, sheet, scale);
        });
      });
    } finally {
      for (const back of undo.reverse()) back();
      this.#forget(first);
    }
  }

  /** Writes the changes into the file itself, so it has to be a copy. */
  change(changes: readonly FileMarkChange[]): void {
    new Changing(this.#document).run(changes);
  }

  /** What must be gone from the finished file, by what this one holds: where a mark was, and what it said. */
  gone(changes: readonly FileMarkChange[]): MarkTrace[] {
    return this.#traces(changes).gone;
  }

  /** How many marks that are kept look just like each of those, or say the same: they may stay. */
  twins(changes: readonly FileMarkChange[], traces: readonly MarkTrace[]): number[] {
    const { kept } = this.#traces(changes);
    return traces.map((trace) => kept.filter((one) => isAlike(one, trace)).length);
  }

  #traces(changes: readonly FileMarkChange[]) {
    const byPage = Map.groupBy(changes, ({ page }) => page);
    const gone: MarkTrace[] = [];
    const kept: MarkTrace[] = [];
    for (let at = 0; at < this.#document.countPages(); at++) {
      if (!this.#hasAny(at)) continue;
      const here = new Map((byPage.get(at) ?? []).map((change) => [change.id, change]));
      for (const { id, own, parts, replies } of this.#marks(at)) {
        const { isRemoved = false, by, text } = here.get(id) ?? {};
        for (const one of [own, ...parts, ...replies]) {
          for (const trace of tracesOf(one)) {
            const isGone =
              isRemoved ||
              (trace.rect === undefined ? text !== undefined && one === own : by !== undefined);
            (isGone ? gone : kept).push(trace);
          }
        }
        if (isRemoved)
          gone.push(...[own, ...parts, ...replies].flatMap((one) => this.#labelsOf(one)));
        if (text !== undefined) kept.push({ type: '', text: text.trim() });
      }
    }
    return { gone, kept };
  }

  #labelsOf(one: mupdf.PDFObject): MarkTrace[] {
    const element = labelOf(this.#document, one);
    if (element === undefined) return [];
    return LABELS.flatMap((name) => {
      const text = said(element, name).trim();
      return text === '' ? [] : [{ type: 'label', text }];
    });
  }

  #pictureOf(
    { id, drawn, parts }: Found,
    annotations: readonly mupdf.PDFAnnotation[],
    sheet: mupdf.Rect,
    scale: number,
  ): FileMarkPicture[] {
    const mu = this.#mu;
    const own = drawn.slice(0, 1 + parts.length).flatMap((at) => annotations[at] ?? []);
    const spots = own.flatMap((annotation) => seenOf(annotation, sheet));
    if (spots.length === 0) return [];
    const box = around(spots);
    const area: mupdf.Rect = [
      Math.floor(box.x * scale),
      Math.floor(box.y * scale),
      Math.ceil((box.x + box.width) * scale) || 1,
      Math.ceil((box.y + box.height) * scale) || 1,
    ];
    const pixmap = new mu.Pixmap(mu.ColorSpace.DeviceRGB, area, true);
    try {
      pixmap.clear();
      const device = new mu.DrawDevice(mu.Matrix.scale(scale, scale), pixmap);
      try {
        for (const annotation of own) annotation.run(device, mu.Matrix.identity);
        device.close();
      } finally {
        device.destroy();
      }
      const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
      return [
        {
          ...{ id, width, height, pixels: unmixed(pixmap, width, height) },
          box: {
            x: area[0] / scale,
            y: area[1] / scale,
            width: width / scale,
            height: height / scale,
          },
        },
      ];
    } finally {
      pixmap.destroy();
    }
  }

  #marks(at: number): Found[] {
    return marksOf(entriesOf(this.#document.findPage(at)));
  }

  /** Without opening the page, which takes long in a file with many. */
  #hasAny(at: number): boolean {
    const list = this.#document.findPage(at).get('Annots');
    return list.isArray() && list.length > 0;
  }

  #withPage<Result>(
    at: number,
    work: (page: mupdf.PDFPage, annotations: readonly mupdf.PDFAnnotation[]) => Result,
  ): Result {
    const page = this.#document.loadPage(at);
    try {
      return work(page, page.getAnnotations());
    } finally {
      page.destroy();
    }
  }

  /** What was written only to look at it. */
  #forget(first: number): void {
    for (let number = first; number < this.#document.countObjects(); number++)
      this.#document.deleteObject(number);
  }
}

/** The engine gives colours that are mixed with how see-through they are. */
function unmixed(pixmap: mupdf.Pixmap, width: number, height: number) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  const [from, stride] = [pixmap.getPixels(), pixmap.getStride()];
  for (let y = 0, to = 0; y < height; y++) {
    for (let at = y * stride, end = at + width * 4; at < end; at += 4, to += 4) {
      const alpha = from[at + 3] ?? 0;
      if (alpha === 0) continue;
      for (let part = 0; part < 3; part++)
        pixels[to + part] = ((from[at + part] ?? 0) * 255) / alpha;
      pixels[to + 3] = alpha;
    }
  }
  return pixels;
}

const keeping = (own: mupdf.PDFObject, keys: readonly string[]) => {
  const before = keys.map((key) => [key, own.get(key)] as const);
  return () => {
    for (const [key, value] of before) {
      if (value.isNull()) own.delete(key);
      else own.put(key, value);
    }
  };
};

/** Every picture of the mark, and the entries that a program draws it again by. */
function recolour(document: mupdf.PDFDocument, own: mupdf.PDFObject, to: Color): void {
  const from = colorIn(own, 'C');
  const pictures = own.get('AP');
  if (from !== undefined && pictures.isDictionary()) {
    const now = document.newDictionary();
    pictures.forEach((one, way) => {
      if (one.isStream()) {
        const after = recolouredForm(document, one, from, to);
        // How it looks under the mouse would be in the old colour, and is left out.
        if (after !== undefined || way === 'N') now.put(way, after ?? one);
      } else if (one.isDictionary()) {
        const states = document.newDictionary();
        one.forEach((state, name) => {
          states.put(name, recolouredForm(document, state, from, to) ?? state);
        });
        now.put(way, states);
      }
    });
    own.put('AP', now);
  }
  const inner = colorIn(own, 'IC');
  const isFilledAlike =
    from !== undefined && inner?.every((part, at) => Math.abs(part - (from[at] ?? 0)) < 0.01);
  own.put('C', to);
  if (isFilledAlike === true) own.put('IC', to);
}

class Changing {
  readonly #document: mupdf.PDFDocument;
  /** On how many pages an annotation is. Some programs copy a page and leave it with the same ones. */
  #uses: Map<number, number> | undefined;

  /** Copies of annotations that no page shows, which a change before this one left in the file. */
  #strays: readonly mupdf.PDFObject[] | undefined;

  constructor(document: mupdf.PDFDocument) {
    this.#document = document;
  }

  run(changes: readonly FileMarkChange[]): void {
    // Before any list gets shorter.
    this.#uses = this.#count();
    for (const [at, here] of Map.groupBy(changes, ({ page }) => page)) {
      if (!Number.isInteger(at) || at < 0 || at >= this.#document.countPages())
        throw new EngineError('engine-failure');
      const toSeen = this.#toSeen(at);
      const list = this.#ownList(at);
      const page = this.#document.findPage(at);
      const marks = marksOf(entriesOf(page));
      // First which ones are meant, since each removal makes the list shorter.
      const all = here.map((change) => {
        const found = marks.find(({ id }) => id === change.id);
        if (found === undefined) throw new EngineError('engine-failure');
        return { change, found };
      });
      for (const { change, found } of all) {
        for (const one of [found.own, ...found.parts, ...found.replies]) this.#removeStrays(one);
        if (change.isRemoved === true) this.#remove(list, found);
        else this.#change(list, found, change, toSeen);
      }
      // A small picture of the page would still show them.
      page.delete('Thumb');
    }
  }

  #toSeen(at: number): Matrix {
    const page = this.#document.loadPage(at);
    try {
      return page.getTransform();
    } finally {
      page.destroy();
    }
  }

  /** The list may be the one of another page, so this page gets its own. */
  #ownList(at: number): mupdf.PDFObject {
    const page = this.#document.findPage(at);
    const list = this.#document.newArray();
    page.get('Annots').forEach((one) => {
      // Some lists have empty places.
      if (one.isDictionary()) list.push(one);
    });
    page.put('Annots', list);
    return page.get('Annots');
  }

  #isShared(one: mupdf.PDFObject): boolean {
    if (!one.isIndirect()) return false;
    this.#uses ??= this.#count();
    return (this.#uses.get(one.asIndirect()) ?? 0) > 1;
  }
  #count(): Map<number, number> {
    const uses = new Map<number, number>();
    for (let at = 0; at < this.#document.countPages(); at++) {
      const list = this.#document.findPage(at).get('Annots');
      if (!list.isArray()) continue;
      const here = new Set<number>();
      list.forEach((one) => {
        if (one.isIndirect()) here.add(one.asIndirect());
      });
      for (const number of here) uses.set(number, (uses.get(number) ?? 0) + 1);
    }
    return uses;
  }

  /** They would still say what the mark said. */
  #removeStrays(of: mupdf.PDFObject): void {
    this.#strays ??= this.#findStrays();
    const isCopy = (one: mupdf.PDFObject, key: string) =>
      said(of, key) !== '' && said(of, key) === said(one, key);
    const type = of.get('Subtype').asName();
    for (const one of this.#strays) {
      if (one.get('Subtype').asName() === type && (isCopy(one, 'NM') || isCopy(one, 'Contents')))
        this.#document.deleteObject(one);
    }
  }
  #findStrays(): mupdf.PDFObject[] {
    const strays: mupdf.PDFObject[] = [];
    for (let number = 1; number < this.#document.countObjects(); number++) {
      const one = this.#document.newIndirect(number);
      if (!one.isDictionary() || one.isStream() || this.#uses?.has(number) === true) continue;
      const type = one.get('Subtype').asName();
      const isMark = one.get('Rect').isArray() && !['Link', 'Popup', 'Widget'].includes(type);
      if (isMark && type !== '') strays.push(one);
    }
    return strays;
  }

  #remove(list: mupdf.PDFObject, { own, parts, replies }: Found): void {
    const gone = [own, ...parts, ...replies].flatMap((one) => {
      const popup = one.get('Popup');
      return popup.isDictionary() ? [one, popup] : [one];
    });
    for (let at = list.length - 1; at >= 0; at--) {
      const entry = list.get(at);
      // A popup can name what it belongs to without being named by it.
      const isLoose =
        entry.get('Subtype').asName() === 'Popup' &&
        gone.some((one) => isSame(one, entry.get('Parent')));
      if (isLoose && entry.isIndirect()) gone.push(entry);
      if (isLoose || gone.some((one) => isSame(one, entry) || isItself(one, entry)))
        list.delete(at);
    }
    for (const one of gone) {
      if (!one.isIndirect() || this.#isShared(one)) continue;
      this.#unlabel(one);
      this.#document.deleteObject(one);
    }
  }

  /** In a file for screen readers, a mark has an element, which can repeat what it says. */
  #unlabel(one: mupdf.PDFObject): void {
    const element = labelOf(this.#document, one);
    if (element === undefined) return;
    for (const name of LABELS) element.delete(name);
    const parent = element.get('P');
    const kids = parent.get('K');
    if (isSame(kids, element)) parent.delete('K');
    else if (kids.isArray()) {
      for (let at = kids.length - 1; at >= 0; at--)
        if (isSame(kids.get(at), element)) kids.delete(at);
    }
  }

  #change(
    list: mupdf.PDFObject,
    found: Found,
    { by, color, text }: FileMarkChange,
    toSeen: Matrix,
  ): void {
    const own = this.#ownMark(list, found.own);
    // Preview keeps a copy of the whole mark for itself, which would show it as it was.
    own.delete('AAPL:AKExtras');
    if (by !== undefined) {
      const way = inverse(toSeen, by);
      for (const one of [own, own.get('Popup'), ...found.replies]) this.#move(one, way);
    }
    if (color !== undefined) recolour(this.#document, own, color);
    if (text !== undefined) {
      if (text === '') own.delete('Contents');
      else own.put('Contents', this.#document.newString(text));
      // The same words once more with a look of their own, and who wrote them and when: no longer true.
      const popup = own.get('Popup');
      for (const key of ['RC', 'DS', ...AUTHOR]) {
        own.delete(key);
        if (popup.isDictionary()) popup.delete(key);
      }
      if (popup.isDictionary()) popup.delete('Contents');
    } else own.delete('M');
  }

  /** One that is on another page too is changed on this one alone. */
  #ownMark(list: mupdf.PDFObject, own: mupdf.PDFObject): mupdf.PDFObject {
    if (!this.#isShared(own)) return own;
    const copy = this.#document.addObject(shallow(this.#document, own));
    copy.delete('Popup');
    for (let at = 0; at < list.length; at++) if (isSame(list.get(at), own)) list.put(at, copy);
    return copy;
  }

  /** In the coordinates of the page. The picture follows its box. */
  #move(one: mupdf.PDFObject, [x, y]: Spot): void {
    if (!one.isDictionary()) return;
    const shift = (list: mupdf.PDFObject) =>
      numbersIn(list).map((value, at) => rounded(value + (at % 2 === 0 ? x : y)));
    for (const key of ['Rect', 'L', 'Vertices', 'CL', 'QuadPoints']) {
      if (one.get(key).isArray()) one.put(key, shift(one.get(key)));
    }
    const ink = one.get('InkList');
    if (ink.isArray())
      one.put(
        'InkList',
        Array.from({ length: ink.length }, (_, at) => shift(ink.get(at))),
      );
  }
}

const rounded = (value: number) => Math.round(value * 1e4) / 1e4;
/** One that stands in the list itself, and not as an object of its own. */
const isItself = (one: mupdf.PDFObject, other: mupdf.PDFObject) =>
  !one.isIndirect() && !other.isIndirect() && one.pointer === other.pointer;

const LABELS = ['Alt', 'ActualText', 'E', 'T'];
function labelOf(document: mupdf.PDFDocument, one: mupdf.PDFObject): mupdf.PDFObject | undefined {
  const key = one.get('StructParent');
  if (!key.isNumber()) return undefined;
  const tree = document.getTrailer().get('Root', 'StructTreeRoot', 'ParentTree');
  const element = inTree(tree, key.asNumber());
  return element?.isDictionary() === true ? element : undefined;
}

function inTree(tree: mupdf.PDFObject, number: number, depth = 0): mupdf.PDFObject | undefined {
  if (!tree.isDictionary() || depth > 32) return undefined;
  const [pairs, kids] = [tree.get('Nums'), tree.get('Kids')];
  if (pairs.isArray()) {
    for (let at = 0; at + 1 < pairs.length; at += 2)
      if (pairs.get(at).asNumber() === number) return pairs.get(at + 1);
  }
  if (!kids.isArray()) return undefined;
  for (let at = 0; at < kids.length; at++) {
    const kid = kids.get(at);
    const limits = numbersIn(kid.get('Limits'));
    if (number < (limits[0] ?? -Infinity) || number > (limits[1] ?? Infinity)) continue;
    const found = inTree(kid, number, depth + 1);
    if (found !== undefined) return found;
  }
  return undefined;
}

function tracesOf(one: mupdf.PDFObject): MarkTrace[] {
  const type = one.get('Subtype').asName();
  const rect = numbersIn(one.get('Rect'));
  const text = said(one, 'Contents').trim();
  const isTold = wordsOf(one).text;
  return [
    ...(rect.length === 4 ? [{ type, rect }] : []),
    ...[...new Set([text, isTold])].filter(Boolean).map((words) => ({ type, text: words })),
  ];
}
const isAlike = (one: MarkTrace, other: MarkTrace) =>
  one.text === other.text &&
  one.rect?.length === other.rect?.length &&
  (one.rect === undefined ||
    (one.type === other.type &&
      one.rect.every((side, at) => Math.abs(side - (other.rect?.[at] ?? 0)) < 0.01)));
