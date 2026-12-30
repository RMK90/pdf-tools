import { pgm, type Grey } from './picture.ts';

/** The part of the compiled engine that is used here ("tesseract.js-core" has no types of its own). */
export interface TesseractApi {
  readonly Init: (path: null, languages: string, engine: number) => number;
  readonly SetVariable: (name: string, value: string) => boolean;
  readonly SetImageFile: (orientation: number, radians: number) => number;
  readonly SetRectangle: (left: number, top: number, width: number, height: number) => void;
  readonly FindLines: () => number;
  readonly GetGradient: () => number;
  readonly Recognize: (monitor: null) => number;
  readonly GetJSONText: (page?: number) => string;
  readonly Clear: () => void;
}

export interface TesseractCore {
  readonly TessBaseAPI: new () => TesseractApi;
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
/** Finds columns and blocks by itself. Without it the page is taken for one block of text. */
const AUTOMATIC = '3';
const ONE_LINE = '7';
/** All that a number can hold. */
const NUMBER_SIGNS = '0123456789.,:/-%()';
/** Below this, about 0.3 degrees, a page is level. */
const LEVEL = 0.005;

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

  /** "numbers" is the language whose data reads single numbers. It may be one of the others. */
  constructor(core: TesseractCore, languages: readonly LanguageData[], numbers?: LanguageData) {
    this.#core = core;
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
      return this.#recognised(api, picture, dpi, () => undefined).flatMap((line) => line.words);
    } finally {
      api.SetVariable('tessedit_char_whitelist', NUMBER_SIGNS);
    }
  }

  /** What a picture of one number says, sign by sign from the left. */
  readNumber(picture: Grey, dpi: number): { readonly text: string; readonly confidence: number } {
    const api = this.#numbers;
    if (api === undefined) throw new Error('There is no data for numbers');
    const words = this.#recognised(api, picture, dpi, () => undefined).flatMap(
      (line) => line.words,
    );
    return {
      text: words.map(({ text }) => text).join(' '),
      confidence: words.length === 0 ? 0 : Math.min(...words.map((word) => word.confidence)),
    };
  }

  /**
   * Straightens the page and reads it. "slant" is how far the print leans, clockwise in degrees. All
   * places are on the page turned back by it, around its middle.
   */
  read(picture: Grey, dpi: number): { readonly slant: number; readonly lines: RawLine[] } {
    let slant = 0;
    const lines = this.#recognised(this.#api, picture, dpi, (api) => {
      api.FindLines();
      // Upwards is positive here, so it is also how far the picture must be turned, clockwise.
      const gradient = api.GetGradient();
      if (Math.abs(gradient) < LEVEL) return;
      show(api, gradient);
      slant = (-gradient * 180) / Math.PI;
    });
    return { slant, lines };
  }

  #recognised(
    api: TesseractApi,
    picture: Grey,
    dpi: number,
    straighten: (api: TesseractApi) => void,
  ): RawLine[] {
    api.SetVariable('user_defined_dpi', String(Math.round(Math.max(70, dpi))));
    this.#core.FS.writeFile(PICTURE, pgm(picture));
    try {
      show(api, 0);
      straighten(api);
      api.Recognize(null);
      const { blocks } = JSON.parse(api.GetJSONText()) as Said;
      return (blocks ?? []).flatMap(({ paragraphs }) =>
        paragraphs.flatMap(({ is_ltr, lines }) =>
          lines.map(({ baseline, words }) => ({ isLtr: Boolean(is_ltr), baseline, words })),
        ),
      );
    } finally {
      this.#core.FS.unlink(PICTURE);
      api.Clear();
    }
  }
}

/** Where the engine looks for its picture. */
const PICTURE = '/input';

function show(api: TesseractApi, radians: number): void {
  if (api.SetImageFile(1, radians) !== 0) throw new Error('The picture was not taken');
}
