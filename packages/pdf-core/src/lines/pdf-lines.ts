import type * as mupdf from 'mupdf';
import { EngineError, type OnProgress, type ShareBox } from '../engine.ts';
import { blobOf } from '../blob.ts';
import { isSigned } from '../inspect/facts.ts';
import { pageFrame, seenSize, type PageFrame } from '../page-frame.ts';
import { areaIn, type Area, type Six } from '../redact/shapes.ts';
import { walkPage } from '../redact/walk.ts';
import { movedShapes, moveLinks, type Moving } from './beside.ts';
import {
  isSameLook,
  lettersAt,
  lookOf,
  looksAlike,
  readsAlike,
  saysLine,
  type Look,
  type PromisedLine,
  type Standing,
} from './check.ts';
import { writeContents } from './contents.ts';
import { Fonts } from './font.ts';
import { layoutOf, piecesOf, type Layout } from './layout.ts';
import { Letters } from './letters.ts';
import { isBlank, linesOf, lookOfLetters, type LineLetter, type PageLine } from './page-lines.ts';
import { alignmentOf, spaceOf, gapsOf, type Alignment } from './paragraph.ts';
import { plainText } from './plain.ts';
import type {
  LineChange,
  LinePicture,
  LineTry,
  PromisedPage,
  TextLine,
  TextLines,
} from './report.ts';
import { Rewriting } from './rewrite.ts';
import { alongLine, roomOf, type Room } from './room.ts';
import { seenLetters, type SeenLetter } from './seen.ts';
import type { Shape } from './walk.ts';

type Laid = Extract<Layout<LineLetter>, { fits: true }>;

/** What is known of a page. It is read once, since a person types in it letter by letter. */
interface Known {
  readonly lines: readonly PageLine[];
  readonly shapes: readonly Shape[];
  readonly letters: Letters;
  readonly frame: PageFrame;
  /** The part of the engine in it: every letter that it reads. */
  readonly seen: readonly SeenLetter[];
  readonly toSeen: Six;
  readonly alignments: Map<PageLine, Alignment>;
  readonly rooms: Map<PageLine, Room>;
}

/** A line with its new text, laid out. */
interface Ready {
  readonly change: LineChange;
  readonly line: PageLine;
  readonly layout: Laid;
  /** As the file will say it: "’" can stand for "'". */
  readonly text: string;
}
type Refused = Exclude<LineTry, { outcome: 'fits' }>;

/** Shares of the size: how high and how low the letters of a line reach, and how far beside it. */
const [HIGH, LOW, WIDE] = [1.1, 0.62, 0.35];
/** Pages that are kept. A person looks at a few at a time. */
const MOST_PAGES = 6;

/** Reads and changes the lines of one open file (docs/tools/edit-pdf-line.md). */
export class PdfLines {
  readonly #mu: typeof mupdf;
  readonly #document: mupdf.PDFDocument;
  readonly #fonts: Fonts;
  readonly #pages = new Map<number, Known>();
  #isSigned: boolean | undefined;
  #look: { readonly at: number; readonly look: Look } | undefined;

  constructor(mu: typeof mupdf, document: mupdf.PDFDocument) {
    this.#mu = mu;
    this.#fonts = new Fonts(mu);
    this.#document = document;
  }

  linesOn(at: number): TextLines {
    const { lines, toSeen, frame } = this.#know(at);
    this.#isSigned ??= isSigned(this.#document);
    return {
      lines: lines.map((line, nth): TextLine => ({
        line: nth,
        text: line.text,
        box: this.#boxOf(line, line.left, line.right, toSeen, frame),
        turn: ((((360 - line.turn + frame.rotation) % 360) + 360) % 360) as TextLine['turn'],
        size: line.size,
        ...lookOfLetters(line.letters),
        ...(line.why === undefined ? {} : { why: line.why }),
      })),
      isScan: lines.length === 0 && this.#isPicture(at),
      isSigned: this.#isSigned,
    };
  }

  /** "others" are the changes of the page so far. */
  tryLine(change: LineChange, others: readonly LineChange[] = []): LineTry {
    const before = others.filter(({ line }) => line !== change.line);
    const ready = this.#readyAll(change.page, before);
    const own = this.#ready(change, ready);
    if ('outcome' in own) return own;
    return this.#isRight(change.page, [...ready, own])
      ? { outcome: 'fits' }
      : { outcome: 'unsure' };
  }

  /**
   * How changed lines will look: the page gets its new content, is drawn, and gets the old one again. A copy
   * of the file would take its memory once more.
   */
  drawLines(at: number, changes: readonly LineChange[], scale: number): LinePicture[] {
    const { frame, toSeen } = this.#know(at);
    const ready = this.#readyAll(at, changes);
    if (ready.length === 0) return [];
    return this.#withLines(at, ready, (drawn) =>
      ready.map((one) => {
        const box = this.#areaOf(one, toSeen, frame);
        return { page: at, line: one.change.line, box, png: this.#pictureOf(drawn, box, scale) };
      }),
    );
  }

  /** Does something with the file while lines of a page say something else, for the same reason. */
  whileChanged<Result>(at: number, changes: readonly LineChange[], work: () => Result): Result {
    const ready = this.#readyAll(at, changes);
    return ready.length === 0 ? work() : this.#withLines(at, ready, work);
  }

  /** The same checks as at the end, so that nobody hears only then that a line cannot be changed. */
  #isRight(at: number, ready: readonly Ready[]): boolean {
    const { frame, toSeen } = this.#know(at);
    const boxes = ready.map((one) => this.#areaOf(one, toSeen, frame));
    const before = this.#lookOf(at);
    return this.#withLines(
      at,
      ready,
      (drawn) =>
        ready.every((one) => saysLine(this.#mu, drawn, this.#promiseOf(one, ready))) &&
        isSameLook(before, lookOf(this.#mu, drawn), boxes),
    );
  }

  /**
   * The page as it is in the file. Drawn before anything is written into it, since the engine has every page once,
   * and kept for the next letter that somebody types.
   */
  #lookOf(at: number): Look {
    if (this.#look?.at === at) return this.#look.look;
    const page = this.#document.loadPage(at);
    try {
      const look = lookOf(this.#mu, page);
      this.#look = { at, look };
      return look;
    } finally {
      page.destroy();
    }
  }

  /** Works with the page as it will be, and puts it back. */
  #withLines<Result>(
    at: number,
    ready: readonly Ready[],
    work: (drawn: mupdf.PDFPage) => Result,
  ): Result {
    const page = this.#document.findPage(at);
    const own = page.get('Contents');
    const resources = page.get('Resources');
    const first = this.#document.countObjects();
    try {
      this.#write(this.#document, at, ready, { withLinks: false });
      const drawn = this.#document.loadPage(at);
      try {
        return work(drawn);
      } finally {
        drawn.destroy();
      }
    } finally {
      page.put('Contents', own);
      if (resources.isNull()) page.delete('Resources');
      else page.put('Resources', resources);
      for (let number = first; number < this.#document.countObjects(); number++)
        this.#document.deleteObject(number);
    }
  }

  /** Changes a copy of the file, and looks at every page that it touched and at those beside them. */
  change(copy: mupdf.PDFDocument, changes: readonly LineChange[], onProgress?: OnProgress): void {
    const pages = Map.groupBy(changes, ({ page }) => page);
    let done = 0;
    for (const [at, own] of pages) {
      const ready = this.#readyAll(at, own);
      if (ready.length !== own.length) throw new EngineError('still-there');
      this.#write(copy, at, ready, { withLinks: true });
      this.#compare(copy, at, ready);
      onProgress?.(++done / pages.size);
    }
    const beside = new Set([...pages.keys()].flatMap((at) => [at - 1, at + 1]));
    for (const at of beside) {
      if (at < 0 || at >= this.#document.countPages() || pages.has(at)) continue;
      if (!this.#isAlike(copy, at)) throw new EngineError('still-there');
    }
  }

  /**
   * Whether each page of a finished file shows its changed lines, and no longer the old ones. "drawn" is the
   * copy that the file was made of, whose lines were looked at when they were changed.
   */
  isAsPromised(
    finished: mupdf.PDFDocument,
    promised: readonly PromisedPage[],
    drawn?: mupdf.PDFDocument,
    mayLack = false,
  ): boolean {
    return promised.every(({ page: at, from, changes }) => {
      const [first] = changes;
      if (first === undefined) return true;
      const ready = this.#readyAll(first.page, changes);
      if (ready.length !== changes.length || at >= finished.countPages()) return false;
      const page = finished.loadPage(at);
      const copy = drawn?.loadPage(from);
      try {
        return ready
          .map((one) => this.#promiseOf(one, ready))
          .every(
            (line) =>
              saysLine(this.#mu, page, line) ||
              (copy !== undefined && readsAlike(this.#mu, copy, page, line, mayLack)),
          );
      } finally {
        page.destroy();
        copy?.destroy();
      }
    });
  }

  /** What a line said before. */
  textOf({ page, line }: LineChange): string {
    return this.#know(page).lines[line]?.text ?? '';
  }

  #know(at: number): Known {
    const known = this.#pages.get(at);
    if (known !== undefined) return known;
    const object = this.#document.findPage(at);
    const frame = pageFrame(object);
    const { lines, shapes } = linesOf(object, this.#fonts);
    const page = this.#document.loadPage(at);
    const seen = seenLetters(this.#mu, page);
    const made: Known = {
      lines: readable(seen, lines),
      seen,
      shapes,
      letters: new Letters(lines),
      frame,
      toSeen: page.getTransform(),
      alignments: new Map(),
      rooms: new Map(),
    };
    page.destroy();
    const [oldest] = this.#pages.keys();
    if (this.#pages.size >= MOST_PAGES && oldest !== undefined) this.#pages.delete(oldest);
    this.#pages.set(at, made);
    return made;
  }

  #readyAll(at: number, changes: readonly LineChange[]): Ready[] {
    const ready: Ready[] = [];
    for (const change of changes.toSorted((a, b) => a.line - b.line)) {
      if (change.page !== at) continue;
      const own = this.#ready(change, ready);
      if (!('outcome' in own)) ready.push(own);
    }
    return ready;
  }

  #ready(change: LineChange, others: readonly Ready[]): Ready | Refused {
    const known = this.#know(change.page);
    const line = known.lines[change.line];
    if (line === undefined || line.why !== undefined) return { outcome: 'missing', letters: [] };
    const words = line.words.map(({ first, last }) =>
      line.letters.slice(first, last + 1).filter((one) => !isBlank(one)),
    );
    const { letters } = known;
    const missing = new Set<string>();
    const text = piecesOf(words, plainText(change.text))
      .map((piece) => {
        if (piece.kind === 'gap') return ' ';
        if (piece.kind === 'kept') return piece.from.letter ?? '';
        const found = letters.find(piece.letter, piece.beside);
        if (found === undefined) missing.add(piece.letter);
        return found?.letter ?? '';
      })
      .join('');
    if (missing.size > 0) return { outcome: 'missing', letters: [...missing] };
    const gaps = gapsOf(line).toSorted((a, b) => a - b);
    const layout = layoutOf({
      words,
      to: text,
      widthOf: (letter, beside) => {
        const found = letters.find(letter, beside);
        return found === undefined ? 0 : letters.widthOf(found.code, beside);
      },
      space: gaps[Math.floor(gaps.length / 2)] ?? spaceOf(line) ?? line.size * 0.25,
      alignment: this.#alignmentOf(known, line),
      room: this.#roomOf(known, change.page, line, others),
    });
    if (!layout.fits) return { outcome: 'too-long', fitting: layout.fitting };
    return { change, line, layout, text };
  }

  #alignmentOf(known: Known, line: PageLine): Alignment {
    const own = known.alignments.get(line);
    if (own !== undefined) return own;
    const [from, , to] = areaIn(known.frame.box, alongLine(line));
    const made = alignmentOf(line, known.lines, [from, to]);
    known.alignments.set(line, made);
    return made;
  }

  /** Lines side by side can both grow, so each leaves what the others take now. */
  #roomOf(known: Known, at: number, line: PageLine, others: readonly Ready[]): Room {
    let room = known.rooms.get(line);
    if (room === undefined) {
      const page = this.#document.loadPage(at);
      try {
        room = roomOf(this.#mu, page, line, known.lines, known.frame.box);
      } finally {
        page.destroy();
      }
      known.rooms.set(line, room);
    }
    let { left, right } = room;
    for (const { line: other, layout } of others) {
      if (other.turn !== line.turn || Math.abs(other.across - line.across) > line.size * 0.9)
        continue;
      if (other.left >= line.right) right = Math.min(right, layout.left - line.size - line.right);
      else left = Math.min(left, line.left - layout.right - line.size);
    }
    return { left: Math.max(0, left), right: Math.max(0, right) };
  }

  #write(
    document: mupdf.PDFDocument,
    at: number,
    ready: readonly Ready[],
    { withLinks }: { readonly withLinks: boolean },
  ): void {
    const { shapes, letters } = this.#know(at);
    const page = document.findPage(at);
    const rewriting = new Rewriting();
    for (const { line, layout } of ready) rewriting.add(line, layout, letters);
    const edits = rewriting.edits();
    const moving: Moving[] = ready.map(({ line, layout }) => ({ line, newPlace: layout.newPlace }));
    for (const { content, edit } of movedShapes(shapes, moving))
      edits.set(content, [...(edits.get(content) ?? []), edit]);
    writeContents(document, page, edits);
    if (withLinks) moveLinks(page, moving);
  }

  #compare(copy: mupdf.PDFDocument, at: number, ready: readonly Ready[]): void {
    const { toSeen, frame } = this.#know(at);
    const page = copy.loadPage(at);
    try {
      if (!ready.every((one) => saysLine(this.#mu, page, this.#promiseOf(one, ready))))
        throw new EngineError('still-there');
    } finally {
      page.destroy();
    }
    const boxes = ready.map((one) => this.#areaOf(one, toSeen, frame));
    if (!this.#isAlike(copy, at, boxes)) throw new EngineError('still-there');
  }

  #isAlike(copy: mupdf.PDFDocument, at: number, but: readonly ShareBox[] = []): boolean {
    const [before, after] = [this.#document.loadPage(at), copy.loadPage(at)];
    try {
      return looksAlike(this.#mu, before, after, but);
    } finally {
      before.destroy();
      after.destroy();
    }
  }

  #promiseOf({ change, line, layout, text }: Ready, ready: readonly Ready[]): PromisedLine {
    const place = {
      ...{ turn: line.turn, across: line.across, size: line.size },
      from: Math.min(line.left, layout.left),
      to: Math.max(line.right, layout.right),
    };
    // Lines beside it that are changed as well are looked at by themselves.
    const beside = lettersAt(this.#know(change.page).seen, place).filter(
      (one) => !ready.some((other) => isOf(other.line, one)),
    );
    return { ...place, text, beside };
  }

  #boxOf(
    { across, size, turn }: PageLine,
    left: number,
    right: number,
    toSeen: Six,
    frame: PageFrame,
    [high, low, wide]: readonly [number, number, number] = [0.95, 0.28, 0],
  ): ShareBox {
    const own: Area = [
      left - size * wide,
      -across - size * high,
      right + size * wide,
      -across + size * low,
    ];
    // Back from the line to the page: such a matrix undoes itself or its twin.
    const back = this.#mu.Matrix.invert([...alongLine({ turn })] as mupdf.Matrix) as unknown as Six;
    const [x0, y0, x1, y1] = areaIn(areaIn(own, back), toSeen);
    const [width, height] = seenSize(frame);
    return { x: x0 / width, y: y0 / height, width: (x1 - x0) / width, height: (y1 - y0) / height };
  }

  /** All that a change can touch: the old line, the new one, and rules under them. */
  #areaOf({ line, layout }: Ready, toSeen: Six, frame: PageFrame): ShareBox {
    const [left, right] = [Math.min(line.left, layout.left), Math.max(line.right, layout.right)];
    const own = this.#boxOf(line, left, right, toSeen, frame, [HIGH, LOW, WIDE]);
    const [x, y] = [Math.max(0, own.x), Math.max(0, own.y)];
    return {
      x,
      y,
      width: Math.min(1, own.x + own.width) - x,
      height: Math.min(1, own.y + own.height) - y,
    };
  }

  #pictureOf(page: mupdf.PDFPage, box: ShareBox, scale: number): Blob {
    const [x0, y0, x1, y1] = page.getBounds();
    const [width, height] = [(x1 - x0) * scale, (y1 - y0) * scale];
    const area: mupdf.Rect = [
      Math.floor(box.x * width),
      Math.floor(box.y * height),
      Math.ceil((box.x + box.width) * width),
      Math.ceil((box.y + box.height) * height),
    ];
    const pixmap = new this.#mu.Pixmap(this.#mu.ColorSpace.DeviceRGB, area, false);
    const device = new this.#mu.DrawDevice(this.#mu.Matrix.identity, pixmap);
    try {
      pixmap.clear(255);
      page.run(device, [scale, 0, 0, scale, -x0 * scale, -y0 * scale]);
      device.close();
      return blobOf(pixmap.asPNG(), 'image/png');
    } finally {
      device.destroy();
      pixmap.destroy();
    }
  }

  /** A scan has a picture over most of the page. */
  #isPicture(at: number): boolean {
    const page = this.#document.findPage(at);
    const { box } = pageFrame(page);
    const whole = (box[2] - box[0]) * (box[3] - box[1]);
    let isFull = false;
    walkPage(page, {
      onDraw: (_, kind, [x0, y0, x1, y1]) => {
        if (kind === 'picture' && (x1 - x0) * (y1 - y0) > whole / 2) isFull = true;
      },
    });
    return isFull;
  }
}

/** The result is checked with what the engine reads. Where it reads something else now, it could not be. */
function readable(seen: readonly SeenLetter[], lines: readonly PageLine[]): PageLine[] {
  const near = new Map<string, Set<string>>();
  const place = (x: number, y: number) => `${String(Math.round(x))} ${String(Math.round(y))}`;
  for (const { letter, x, y } of seen)
    for (const dx of [-1, 0, 1])
      for (const dy of [-1, 0, 1]) {
        const key = place(x + dx, y + dy);
        const own = near.get(key) ?? new Set<string>();
        near.set(key, own.add(letter));
      }
  return lines.map((line) => {
    if (line.why !== undefined) return line;
    const isRead = line.letters.every((one) => {
      const [first] = one.letter ?? '';
      return isBlank(one) || near.get(place(one.glyph.x, one.glyph.y))?.has(first ?? '') === true;
    });
    return isRead ? line : { ...line, why: 'font' as const };
  });
}

/** Whether a letter that the engine reads is one of a line. A sign can be two letters, such as "\uFB01". */
const isOf = ({ letters, size }: PageLine, { letter, along, height }: Standing): boolean =>
  letters.some(
    (one) =>
      Math.abs(one.across - height) < size * 0.05 &&
      (Math.abs(one.left - along) < size * 0.05 ||
        ((one.letter?.length ?? 0) > 1 &&
          one.letter?.includes(letter) === true &&
          along > one.left &&
          along < one.right + size * 0.05)),
  );
