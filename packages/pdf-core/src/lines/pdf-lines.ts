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
import { Fonts, type PageFont } from './font.ts';
import { layoutOf, piecesOf, type Layout, type Order } from './layout.ts';
import { Letters } from './letters.ts';
import { nearestOf, type Near } from './near.ts';
import { hasLetter, OurFonts, widthInOurs, type InOurs, type Stands } from './ours.ts';
import { ownFonts, type OwnFont, type OwnFontFiles } from './own-fonts.ts';
import { isBlank, linesOf, lookOfLetters, type LineLetter, type PageLine } from './page-lines.ts';
import { alignmentOf, spaceOf, gapsOf, type Alignment } from './paragraph.ts';
import { plainText } from './plain.ts';
import type {
  LineChange,
  LineFont,
  LineFonts,
  LinePicture,
  LinePreview,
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
  /** Where the font of the file lacks a letter. */
  readonly stands?: Stands;
  readonly fonts?: LineFonts;
}
type Refused = Exclude<LineTry, { outcome: 'fits' }>;
/** Which font of ours stands for one of the file, the "nth" of its line. */
type Choose = (font: PageFont, nth: number, letters: Letters) => Near | undefined;

/** Shares of the size: how high and how low the letters of a line reach, and how far beside it. */
const [HIGH, LOW, WIDE] = [1.1, 0.62, 0.35];
/** Pages that are kept. A person looks at a few at a time. */
const MOST_PAGES = 6;
/** Pixels for a point, in the picture of a line that is set in a font of ours. */
const SHARP = 3;

/** Reads and changes the lines of one open file (docs/tools/edit-pdf-line.md). */
export class PdfLines {
  readonly #mu: typeof mupdf;
  readonly #document: mupdf.PDFDocument;
  readonly #fonts: Fonts;
  readonly #pages = new Map<number, Known>();
  readonly #files: () => OwnFontFiles;
  /** A font of ours that was chosen once stays, since somebody has seen it. */
  readonly #near = new Map<PageFont, Near>();
  /** How many fonts of ours none was found among. More can have come since. */
  readonly #looked = new Map<PageFont, number>();
  #isSigned: boolean | undefined;
  #look: { readonly at: number; readonly look: Look } | undefined;

  constructor(
    mu: typeof mupdf,
    document: mupdf.PDFDocument,
    files: () => OwnFontFiles = () => ({}),
  ) {
    this.#mu = mu;
    this.#files = files;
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

  /** "others" are the changes of the page so far. A font of ours is chosen if the change names none. */
  tryLine(change: LineChange, others: readonly LineChange[] = []): LineTry {
    const before = others.filter(({ line }) => line !== change.line);
    const ready = this.#readyAll(change.page, before);
    const { inOurs: known, ...plain } = change;
    const own = this.#ready(plain, ready);
    if (!('outcome' in own))
      return this.#isRight(change.page, [...ready, own])
        ? { outcome: 'fits' }
        : { outcome: 'unsure' };
    if (own.outcome !== 'missing' || own.letters.length === 0) return own;
    const choose: Choose | undefined =
      known === undefined
        ? (font, _, letters) => this.#nearTo(font, letters)
        : this.#shownIn(change);
    if (choose === undefined) return own;
    const inOurs = this.#ready(plain, ready, choose);
    if ('outcome' in inOurs) {
      if (inOurs.outcome !== 'missing') return inOurs;
      // Of what was typed, only what stands in the way. Ours can also lack a sign that the file has.
      const letters = own.letters.filter((letter) => inOurs.letters.includes(letter));
      return letters.length > 0 ? { outcome: 'missing', letters } : own;
    }
    let preview: LinePreview | undefined;
    const isRight = this.#isRight(change.page, [...ready, inOurs], (drawn) => {
      preview = this.#previewOf(drawn, inOurs);
    });
    return isRight && preview !== undefined && inOurs.fonts !== undefined
      ? { outcome: 'fits', ours: { letters: own.letters, preview, fonts: inOurs.fonts } }
      : own;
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
  #isRight(at: number, ready: readonly Ready[], onDrawn?: (drawn: mupdf.PDFPage) => void): boolean {
    const { frame, toSeen } = this.#know(at);
    const boxes = ready.map((one) => this.#areaOf(one, toSeen, frame));
    const before = this.#lookOf(at);
    return this.#withLines(at, ready, (drawn) => {
      onDrawn?.(drawn);
      return (
        ready.every((one) => saysLine(this.#mu, drawn, this.#promiseOf(one, ready))) &&
        isSameLook(before, lookOf(this.#mu, drawn), boxes)
      );
    });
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
    // Before the first page is written, so that each font is in the file once.
    const inOurs = [...pages].flatMap(([at, own]) =>
      own.some((one) => one.inOurs !== undefined) ? this.#readyAll(at, own).flatMap(inOursOf) : [],
    );
    const fonts = new OurFonts(this.#mu, copy, inOurs);
    let done = 0;
    for (const [at, own] of pages) {
      const ready = this.#readyAll(at, own);
      if (ready.length !== own.length) throw new EngineError('still-there');
      this.#write(copy, at, ready, { withLinks: true, fonts });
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

  /** "choose" says which font of ours stands for one of the file. Otherwise the change does, or none. */
  #ready(
    change: LineChange,
    others: readonly Ready[],
    choose = this.#shownIn(change),
  ): Ready | Refused {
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
    if (missing.size > 0)
      return choose === undefined
        ? { outcome: 'missing', letters: [...missing] }
        : this.#readyInOurs(change, line, words, others, choose);
    const layout = this.#layoutOf(change, line, words, text, others, {
      widthOf: (letter, beside) => {
        const found = letters.find(letter, beside);
        return found === undefined ? 0 : letters.widthOf(found.code, beside);
      },
    });
    return layout.fits
      ? { change, line, layout, text }
      : { outcome: 'too-long', fitting: layout.fitting };
  }

  /** The whole line in a font of ours, so that no word of it stands out from the others. */
  #readyInOurs(
    change: LineChange,
    line: PageLine,
    words: readonly (readonly LineLetter[])[],
    others: readonly Ready[],
    choose: Choose,
  ): Ready | Refused {
    const { letters } = this.#know(change.page);
    const text = plainText(change.text);
    const inFile = [...new Set(words.flat().map(({ glyph }) => glyph.show.font))];
    const chosen = inFile.map((font, nth) => choose(font, nth, letters));
    const stands = new Map(
      inFile.flatMap((font, nth) => {
        const near = chosen[nth];
        return near === undefined ? [] : [[font, near] as const];
      }),
    );
    const missing = new Set<string>();
    for (const piece of piecesOf(words, text)) {
      if (piece.kind === 'gap') continue;
      const [own, beside] =
        piece.kind === 'kept'
          ? [piece.from.letter ?? '', piece.from]
          : [piece.letter, piece.beside];
      const near = stands.get(beside.glyph.show.font);
      // A sign in a font that has no like one stays as it is.
      if (near === undefined && piece.kind === 'kept') continue;
      if (near === undefined && letters.find(own, beside) !== undefined) continue;
      for (const letter of own)
        if (near === undefined || !hasLetter(near, letter)) missing.add(letter);
    }
    if (missing.size > 0) return { outcome: 'missing', letters: [...missing] };
    const layout = this.#layoutOf(change, line, words, text, others, {
      widthOf: (letter, beside) => {
        const { show } = beside.glyph;
        const near = stands.get(show.font);
        if (near !== undefined) return widthInOurs(near, letter, show);
        const found = letters.find(letter, beside);
        return found === undefined ? 0 : letters.widthOf(found.code, beside);
      },
      widthOfKept: ({ letter = '', glyph: { show }, left, right }) => {
        const near = stands.get(show.font);
        return near === undefined ? right - left : widthInOurs(near, letter, show);
      },
    });
    return layout.fits
      ? { change, line, layout, text, stands, fonts: chosen.map(namedOf) }
      : { outcome: 'too-long', fitting: layout.fitting };
  }

  #layoutOf(
    { page }: LineChange,
    line: PageLine,
    words: readonly (readonly LineLetter[])[],
    to: string,
    others: readonly Ready[],
    widths: Pick<Order<LineLetter>, 'widthOf' | 'widthOfKept'>,
  ): Layout<LineLetter> {
    const known = this.#know(page);
    const gaps = gapsOf(line).toSorted((a, b) => a - b);
    return layoutOf({
      ...{ words, to, ...widths },
      space: gaps[Math.floor(gaps.length / 2)] ?? spaceOf(line) ?? line.size * 0.25,
      alignment: this.#alignmentOf(known, line),
      room: this.#roomOf(known, page, line, others),
    });
  }

  /** The very fonts that somebody has seen. None if one of them is not there, and never one that is like it. */
  #shownIn({ inOurs }: LineChange): Choose | undefined {
    if (inOurs === undefined) return undefined;
    const all = ownFonts(this.#mu, this.#files());
    const shown = inOurs.map((font) => {
      const own = font && all.find(({ title }) => title === font.name);
      return font && own && { own, size: font.size, stretch: font.stretch };
    });
    return shown.includes(undefined) ? undefined : (_, nth) => shown[nth] ?? undefined;
  }

  #nearTo(font: PageFont, letters: Letters): Near | undefined {
    const known = this.#near.get(font);
    if (known !== undefined) return known;
    const all: readonly OwnFont[] = ownFonts(this.#mu, this.#files());
    if (this.#looked.get(font) === all.length) return undefined;
    this.#looked.set(font, all.length);
    const near = nearestOf(this.#mu, font, letters.codesOf(font), all);
    if (near !== undefined) this.#near.set(font, near);
    return near;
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
    {
      withLinks,
      fonts = new OurFonts(this.#mu, document, ready.flatMap(inOursOf)),
    }: { readonly withLinks: boolean; readonly fonts?: OurFonts },
  ): void {
    const { shapes, letters } = this.#know(at);
    const page = document.findPage(at);
    const rewriting = new Rewriting();
    for (const { line, layout, stands } of ready)
      rewriting.add(line, layout, letters, stands && { stands, fonts });
    const edits = rewriting.edits();
    const moving: Moving[] = ready.map(({ line, layout }) => ({ line, newPlace: layout.newPlace }));
    for (const { content, edit } of movedShapes(shapes, moving))
      edits.set(content, [...(edits.get(content) ?? []), edit]);
    writeContents(document, page, edits, fonts.names());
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

  /** A changed line, upright however it stands on the page. */
  #previewOf(page: mupdf.PDFPage, { line, layout }: Ready): LinePreview {
    const { Matrix } = this.#mu;
    const [left, right] = [
      Math.min(line.left, layout.left) - line.size * WIDE,
      Math.max(line.right, layout.right) + line.size * WIDE,
    ];
    const [top, bottom] = [-line.across - line.size * HIGH, -line.across + line.size * 0.4];
    const along = Matrix.concat(Matrix.invert(page.getTransform()), [
      ...alongLine(line),
    ] as mupdf.Matrix);
    const [width, height] = [right - left, bottom - top];
    return {
      png: this.#drawn(
        page,
        [0, 0, Math.ceil(width * SHARP), Math.ceil(height * SHARP)],
        Matrix.concat(along, [SHARP, 0, 0, SHARP, -left * SHARP, -top * SHARP]),
      ),
      ...{ left: left - line.left, width, height },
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
    return this.#drawn(page, area, [scale, 0, 0, scale, -x0 * scale, -y0 * scale]);
  }

  #drawn(page: mupdf.PDFPage, area: mupdf.Rect, matrix: mupdf.Matrix): Blob {
    const pixmap = new this.#mu.Pixmap(this.#mu.ColorSpace.DeviceRGB, area, false);
    const device = new this.#mu.DrawDevice(this.#mu.Matrix.identity, pixmap);
    try {
      pixmap.clear(255);
      page.run(device, matrix);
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

const namedOf = (near: Near | undefined): LineFont | null =>
  near === undefined ? null : { name: near.own.title, size: near.size, stretch: near.stretch };

/** What has to be in the fonts of ours for a line. */
const inOursOf = ({ layout, stands }: Ready): InOurs[] =>
  layout.placed.flatMap(({ piece }) => {
    const [text, { glyph }] =
      piece.kind === 'kept' ? [piece.from.letter ?? '', piece.from] : [piece.letter, piece.beside];
    const near = stands?.get(glyph.show.font);
    return near === undefined ? [] : [{ near, text }];
  });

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
