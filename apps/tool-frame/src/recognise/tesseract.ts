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
  readonly blocks: readonly {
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
/** Below this, about 0.3 degrees, a page is level. */
const LEVEL = 0.005;

/** One engine with its languages, as "ara" or "ara+eng". Synchronous: it belongs in a worker. */
export class Tesseract {
  readonly #core: TesseractCore;
  readonly #api: TesseractApi;

  constructor(core: TesseractCore, languages: readonly { code: string; data: Uint8Array }[]) {
    this.#core = core;
    for (const { code, data } of languages) core.FS.writeFile(`${code}.traineddata`, data);
    this.#api = new core.TessBaseAPI();
    const codes = languages.map(({ code }) => code).join('+');
    if (this.#api.Init(null, codes, LSTM_ONLY) !== 0) throw new Error('A language did not load');
    // The engine has its own copy now.
    for (const { code } of languages) core.FS.unlink(`${code}.traineddata`);
    this.#api.SetVariable('tessedit_pageseg_mode', AUTOMATIC);
  }

  /**
   * Straightens the page and reads it. "slant" is how far the print leans, clockwise in degrees. All
   * places are on the page turned back by it, around its middle.
   */
  read(picture: Grey, dpi: number): { readonly slant: number; readonly lines: RawLine[] } {
    const api = this.#api;
    api.SetVariable('user_defined_dpi', String(Math.round(Math.max(70, dpi))));
    this.#core.FS.writeFile('/input', pgm(picture));
    try {
      this.#show(0);
      api.FindLines();
      // Upwards is positive here, so it is also how far the picture must be turned, clockwise.
      const gradient = api.GetGradient();
      const isLevel = Math.abs(gradient) < LEVEL;
      if (!isLevel) this.#show(gradient);
      api.Recognize(null);
      const { blocks } = JSON.parse(api.GetJSONText()) as Said;
      const lines = blocks.flatMap(({ paragraphs }) =>
        paragraphs.flatMap(({ is_ltr, lines }) =>
          lines.map(({ baseline, words }) => ({ isLtr: Boolean(is_ltr), baseline, words })),
        ),
      );
      return { slant: isLevel ? 0 : (-gradient * 180) / Math.PI, lines };
    } finally {
      this.#core.FS.unlink('/input');
      api.Clear();
    }
  }

  #show(radians: number): void {
    if (this.#api.SetImageFile(1, radians) !== 0) throw new Error('The picture was not taken');
  }
}
