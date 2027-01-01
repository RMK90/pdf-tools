import { isOneColumn, isText, type FoundLine } from './layout.ts';
import { pgm, shrunk, type Grey } from './picture.ts';
import { cutOtherwise, doubted, leftOut, withSurer } from './two-layouts.ts';

/** The part of the compiled engine that is used here ("tesseract.js-core" has no types of its own). */
export interface TesseractApi {
  readonly Init: (path: null, languages: string, engine: number) => number;
  readonly SetVariable: (name: string, value: string) => boolean;
  readonly SetImageFile: (orientation: number, radians: number) => number;
  readonly SetRectangle: (left: number, top: number, width: number, height: number) => void;
  readonly FindLines: () => number;
  readonly GetGradient: () => number;
  /** What was found, piece by piece. Nothing on an empty page. */
  readonly AnalyseLayout: () => TesseractPieces;
  readonly Recognize: (monitor: null) => number;
  readonly GetJSONText: (page?: number) => string;
  readonly Clear: () => void;
}

interface TesseractPieces {
  readonly Begin: () => void;
  readonly Next: (level: number) => boolean;
  /** Writes four whole numbers to these places of the engine's memory. */
  readonly BoundingBox: (level: number, ...places: readonly number[]) => boolean;
  readonly BlockType: () => number;
}

export interface TesseractCore {
  readonly TessBaseAPI: new () => TesseractApi;
  readonly _malloc: (bytes: number) => number;
  readonly getValue: (place: number, type: 'i32') => number;
  /** Where an object is in the engine's memory. 0 is nowhere. */
  readonly getPointer: (object: object) => number;
  readonly destroy: (object: object) => void;
  readonly FS: {
    readonly writeFile: (path: string, bytes: Uint8Array) => void;
    readonly unlink: (path: string) => void;
  };
}

/** What starts the compiled engine. Everything it wants to say on the console is dropped. */
export type StartCore = (settings: {
  readonly print: (text: string) => void;
  readonly printErr: (text: string) => void;
  readonly TesseractProgress?: (percent: number) => void;
  readonly instantiateWasm?: (
    imports: WebAssembly.Imports,
    done: (instance: WebAssembly.Instance, module: WebAssembly.Module) => void,
  ) => object;
}) => Promise<TesseractCore>;

interface RawBox {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/** What the engine says of a line, in dots of the picture. */
export interface RawLine {
  readonly isLtr: boolean;
  readonly baseline: RawBox;
  readonly words: readonly RawWord[];
}

export interface RawWord {
  readonly text: string;
  /** From 0 to 100. */
  readonly confidence: number;
  readonly bbox: RawBox;
}

interface Said {
  /** Missing where there is no text. */
  readonly blocks?: readonly {
    readonly paragraphs: readonly {
      readonly is_ltr: boolean | number;
      readonly lines: readonly Omit<RawLine, 'isLtr'>[];
    }[];
  }[];
}

/** The model that learns lines. The older one does not exist for Arabic, and is not in our build. */
const LSTM_ONLY = 1;
/** Finds columns and blocks by itself. */
const AUTOMATIC = '3';
/** Takes the page for one block of text, line below line. */
const ONE_BLOCK = '6';
const ONE_LINE = '7';
const ONE_WORD = '8';
/** Text anywhere, however little. */
const SCATTERED = '11';
/** All that a number can hold. */
const NUMBER_SIGNS = '0123456789.,:/-%()';
/** Below this, about 0.3 degrees, a page is level. */
const LEVEL = 0.005;
/** As the engine counts the pieces of a page. */
const [BLOCKS, LINES] = [0, 2];
/** In dots, of a line with its stems and tails. Larger print costs words, so it is made as small as the usual. */
const [TALLEST, USUAL] = [75, 48];

type Pieces = Record<'lines' | 'blocks', readonly FoundLine[]>;

export interface LanguageData {
  /** As in "ara". */
  readonly code: string;
  readonly data: Uint8Array;
}

/** One engine with its languages. Synchronous: it belongs in a worker. */
export class Tesseract {
  readonly #core: TesseractCore;
  readonly #api: TesseractApi;
  readonly #numbers: TesseractApi | undefined;
  /** Whether it reads one language and no second one. */
  readonly hasOneLanguage: boolean;
  /** Of the engine's memory, for the four sides of a box. */
  readonly #sides: number;

  /** "numbers" is the language whose data reads single numbers. It may be one of the others. */
  constructor(core: TesseractCore, languages: readonly LanguageData[], numbers?: LanguageData) {
    this.#core = core;
    this.hasOneLanguage = languages.length === 1;
    this.#sides = core._malloc(16);
    this.#api = this.#start(languages);
    this.#api.SetVariable('tessedit_pageseg_mode', AUTOMATIC);
    if (numbers === undefined) return;
    this.#numbers = this.#start([numbers]);
    this.#numbers.SetVariable('tessedit_pageseg_mode', ONE_LINE);
    this.#numbers.SetVariable('tessedit_char_whitelist', NUMBER_SIGNS);
  }

  #start(languages: readonly LanguageData[]): TesseractApi {
    const { FS, TessBaseAPI } = this.#core;
    for (const { code, data } of languages) FS.writeFile(`${code}.traineddata`, data);
    const api = new TessBaseAPI();
    const codes = languages.map(({ code }) => code).join('+');
    if (api.Init(null, codes, LSTM_ONLY) !== 0) throw new Error('A language did not load');
    // The engine has its own copy now.
    for (const { code } of languages) FS.unlink(`${code}.traineddata`);
    return api;
  }

  get canReadNumbers(): boolean {
    return this.#numbers !== undefined;
  }

  /** What a picture of a word says in Latin letters, and where, from the left. */
  readWords(picture: Grey, dpi: number): readonly RawWord[] {
    const api = this.#numbers;
    if (api === undefined) throw new Error('There is no data for Latin letters');
    api.SetVariable('tessedit_char_whitelist', '');
    try {
      return this.#recognised(api, picture, dpi).flatMap((line) => line.words);
    } finally {
      api.SetVariable('tessedit_char_whitelist', NUMBER_SIGNS);
    }
  }

  /** What a picture of one number says, sign by sign from the left. */
  readNumber(picture: Grey, dpi: number): { readonly text: string; readonly confidence: number } {
    const api = this.#numbers;
    if (api === undefined) throw new Error('There is no data for numbers');
    const words = this.#recognised(api, picture, dpi).flatMap((line) => line.words);
    return {
      text: words.map(({ text }) => text).join(' '),
      confidence: words.length === 0 ? 0 : Math.min(...words.map((word) => word.confidence)),
    };
  }

  /**
   * Straightens the page and reads it. "slant" is how far the print leans, clockwise in degrees. All
   * places are on the page turned back by it, around its middle. On a noisy page no single words are looked
   * for: the engine would take each speck for one, and not come to an end.
   */
  read(
    picture: Grey,
    dpi: number,
    { isNoisy = false }: { readonly isNoisy?: boolean } = {},
  ): { readonly slant: number; readonly lines: RawLine[] } {
    const api = this.#api;
    return this.#shown(api, picture, dpi, () => {
      api.FindLines();
      // Upwards is positive here, so it is also how far the picture must be turned, clockwise.
      const found = api.GetGradient();
      const gradient = Math.abs(found) < LEVEL ? 0 : found;
      const slant = gradient === 0 ? 0 : (-gradient * 180) / Math.PI;
      const showAs = (mode: string) => {
        api.SetVariable('tessedit_pageseg_mode', mode);
        show(api, gradient);
      };
      if (gradient !== 0) {
        showAs(AUTOMATIC);
        api.FindLines();
      }
      let pieces = this.#found(api);
      const tall = middleOf(pieces.lines.map(({ box: [, top, , bottom] }) => bottom - top));
      let scale = 1;
      if (tall > TALLEST) {
        const smaller = shrunk(picture, USUAL / tall);
        scale = smaller.width / picture.width;
        api.SetVariable('user_defined_dpi', dotsPerInch(dpi * scale));
        this.#core.FS.writeFile(PICTURE, pgm(smaller));
        showAs(AUTOMATIC);
        api.FindLines();
        pieces = this.#found(api);
      }
      const lines = this.#readAs(api, pieces, showAs, isNoisy);
      api.SetVariable('tessedit_pageseg_mode', AUTOMATIC);
      return { slant, lines: scale === 1 ? lines : lines.map((line) => scaled(line, 1 / scale)) };
    });
  }

  /** Reads the page that is shown, as one column if it is one. */
  #readAs(
    api: TesseractApi,
    { lines, blocks }: Pieces,
    showAs: (mode: string) => void,
    isNoisy: boolean,
  ): RawLine[] {
    const [read, all] = this.#asColumns(api, { lines, blocks }, showAs);
    // What was left out stands below or above a line, so without one there is nothing to look for.
    if (isNoisy || all.length === 0) return [...read];
    showAs(SCATTERED);
    api.FindLines();
    return [
      ...leftOut(this.#found(api).lines, all).reduce<readonly RawLine[]>(
        (known, box) => withSurer(known, box, this.#lineIn(api, box, showAs)),
        read,
      ),
    ];
  }

  /** What stands in one line, read by itself. */
  #lineIn(api: TesseractApi, box: FoundLine['box'], showAs: (mode: string) => void): RawLine[] {
    const [left, top, right, bottom] = box;
    // As a line, a short word alone gives nothing.
    showAs(right - left < 3 * (bottom - top) ? ONE_WORD : ONE_LINE);
    const paper = Math.round(0.1 * (bottom - top));
    const [x, y] = [Math.max(0, left - paper), Math.max(0, top - paper)];
    api.SetRectangle(x, y, right + paper - x, bottom + paper - y);
    return this.#said(api);
  }

  /** With the lines that the engine found for it. */
  #asColumns(
    api: TesseractApi,
    { lines, blocks }: Pieces,
    showAs: (mode: string) => void,
  ): readonly [readonly RawLine[], readonly FoundLine[]] {
    if (!isOneColumn([...lines, ...blocks])) return [this.#said(api), lines];
    showAs(ONE_BLOCK);
    api.FindLines();
    const others = this.#found(api).lines;
    // In shadow it makes lines of noise, which it tells from print when it looks for blocks.
    if (others.length > 1.25 * lines.length + 2) {
      showAs(AUTOMATIC);
      return [this.#said(api), lines];
    }
    let read: readonly RawLine[] = this.#said(api);
    for (const box of cutOtherwise(lines, others))
      read = withSurer(read, box, this.#lineIn(api, box, showAs));
    for (const box of doubted(read, others))
      read = withSurer(read, box, this.#lineIn(api, box, showAs));
    return [read, [...lines, ...others]];
  }

  /** The lines of text and the blocks that the engine found, before it reads any of them. */
  #found(api: TesseractApi): Pieces {
    const pieces = api.AnalyseLayout();
    if (this.#core.getPointer(pieces) === 0) return { lines: [], blocks: [] };
    const at = this.#sides;
    const side = (place: number) => this.#core.getValue(at + place, 'i32');
    const all = (level: number): FoundLine[] => {
      const list: FoundLine[] = [];
      pieces.Begin();
      do {
        if (pieces.BoundingBox(level, at, at + 4, at + 8, at + 12))
          list.push({ box: [side(0), side(4), side(8), side(12)], kind: pieces.BlockType() });
      } while (pieces.Next(level));
      return list;
    };
    try {
      // Of the blocks, only what is no text: the lines say where the text is.
      const blocks = all(BLOCKS).filter(({ kind }) => !isText(kind));
      return { lines: all(LINES).filter(({ kind }) => isText(kind)), blocks };
    } finally {
      this.#core.destroy(pieces);
    }
  }

  /** What a picture says that needs no straightening. */
  #recognised(api: TesseractApi, picture: Grey, dpi: number): RawLine[] {
    return this.#shown(api, picture, dpi, () => this.#said(api));
  }

  /** Shows the engine a picture for as long as the work takes. */
  #shown<Result>(api: TesseractApi, picture: Grey, dpi: number, work: () => Result): Result {
    api.SetVariable('user_defined_dpi', dotsPerInch(dpi));
    this.#core.FS.writeFile(PICTURE, pgm(picture));
    try {
      show(api, 0);
      return work();
    } finally {
      this.#core.FS.unlink(PICTURE);
      api.Clear();
    }
  }

  #said(api: TesseractApi): RawLine[] {
    api.Recognize(null);
    const { blocks } = JSON.parse(api.GetJSONText()) as Said;
    return (blocks ?? []).flatMap(({ paragraphs }) =>
      paragraphs.flatMap(({ is_ltr, lines }) =>
        lines.map(({ baseline, words }) => ({ isLtr: Boolean(is_ltr), baseline, words })),
      ),
    );
  }
}

/** Where the engine looks for its picture. */
const PICTURE = '/input';

const dotsPerInch = (dpi: number) => String(Math.round(Math.max(70, dpi)));

const middleOf = (values: readonly number[]): number =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

const scaledBox = ({ x0, y0, x1, y1 }: RawBox, by: number): RawBox => ({
  x0: Math.round(x0 * by),
  y0: Math.round(y0 * by),
  x1: Math.round(x1 * by),
  y1: Math.round(y1 * by),
});

const scaled = ({ isLtr, baseline, words }: RawLine, by: number): RawLine => ({
  isLtr,
  baseline: scaledBox(baseline, by),
  words: words.map((word) => ({ ...word, bbox: scaledBox(word.bbox, by) })),
});

function show(api: TesseractApi, radians: number): void {
  if (api.SetImageFile(1, radians) !== 0) throw new Error('The picture was not taken');
}
