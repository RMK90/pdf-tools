import {
  EngineError,
  type EngineErrorCode,
  type DocumentId,
  type DrawnStamp,
  type EngineSession,
  type FontSet,
  type LineFontSet,
  type LineChange,
  type OnProgress,
  type PicturePixels,
  type RemoteContent,
  type RemoteEngine,
  type SeenBox,
  type PageToRead,
  type SizedParts,
  type TextsFrom,
  type WantedPage,
} from '@pdf-tools/pdf-core';
import {
  checkIntake,
  type AnswerReport,
  editPages,
  initialPages,
  moveItem,
  originOf,
  typeOf,
  type FileEntry,
  type FileState,
  type Notice,
  type OptionValues,
  type PagesDone,
  type PageEdit,
  type PageImages,
  type PagePlace,
  type PagesState,
  type PictureNote,
  type PictureFormat,
  type PixelSize,
  type ReaderSource,
  type ResultFile,
  type JobState,
  type Thumbnail,
  type ToolModel,
  type ToolState,
  type StampInput,
  type WordSight,
  type WorkInput,
  withoutSecrets,
} from '@pdf-tools/ui';
import { withSpace } from './cropping.ts';
import type { StampPlanner } from './stamping.ts';

export interface Task {
  /** The open documents, in the order of the list. */
  readonly ids: readonly DocumentId[];
  /** The chosen files themselves, for tools that take pictures. */
  readonly files: readonly File[];
  readonly names: readonly string[];
  /** In bytes, as the files were chosen. */
  readonly sizes: readonly number[];
  readonly options: OptionValues;
  /** The pages as they were arranged, for tools that show them. */
  readonly pages: PagesState | undefined;
  /** Other files whose pages are among them, open too. */
  readonly added?: readonly (Pick<AddedFile, 'key' | 'first' | 'count' | 'hasFields'> & {
    readonly id: DocumentId;
  })[];
  /** What people entered. Handed on once, and never part of the state. */
  readonly input: WorkInput;
}

export interface NamedBlob {
  readonly name: string;
  readonly blob: Blob;
  readonly report?: NonNullable<Extract<JobState, { type: 'done' }>['report']>;
  /** For one of several files: the size of what it was made from, and what to say about it. */
  readonly before?: number;
  readonly note?: PictureNote;
}

/** One file, several together with a ZIP of them all, or only something to say. */
export type Output =
  | NamedBlob
  | { readonly parts: readonly NamedBlob[]; readonly archive: NamedBlob }
  | { readonly report: AnswerReport };

/** The work of one tool. */
export type Operation = (
  engine: RemoteEngine,
  task: Task,
  onProgress: (share: number, pages?: PagesDone) => void,
  signals: Signals,
) => Promise<Output>;

/** Work that runs outside of the engine has to end by these. */
export interface Signals {
  /** Somebody wants what there is so far. */
  readonly stop: AbortSignal;
  /** Nobody waits for the work any more. */
  readonly cancelled: AbortSignal;
}

/** Work that the browser does by itself, without the PDF engine. */
export type LocalOperation = (
  task: Task,
  onProgress: OnProgress,
  /** Aborted once nobody waits for the work any more. */
  signal: AbortSignal,
) => Promise<Output>;

/** A file whose pages went into the one that is open. */
export interface AddedFile {
  /** Also stands before the keys of its fields, and a colon after it. */
  readonly key: string;
  readonly file: File;
  /** The number of its first page among all pages. The others follow. */
  readonly first: number;
  readonly count: number;
  readonly hasFields: boolean;
}

/** Pages from elsewhere, for the tool that takes them in. Its code comes with that tool. */
export interface AddedPages {
  add(what: readonly File[] | 'blank', place: PagePlace): Promise<readonly number[]>;
  /** The password that was asked for. Without one, the file is left out. */
  answer(password: string | undefined): void;
  /** The file that a page came from. Undefined for those of the file itself. */
  sourceOf(page: number): AddedFile | undefined;
  /** The pages were changed. Files none of whose pages can come back are closed. */
  follow(): void;
  /** Forgets all of them. */
  end(): void;
}

/** What it needs of the workspace. */
export interface AddingHost {
  readonly maxBytes: number;
  readonly state: () => ToolState;
  readonly update: (change: Partial<ToolState>) => void;
  readonly engine: () => RemoteEngine;
  /** Opens a file beside the first one. It is opened again by itself when the engine was stopped. */
  readonly open: (key: string, file: File, password?: string) => Promise<DocumentId>;
  readonly close: (key: string) => void;
  /** The engine may be left in any state, so whatever comes next starts a new one. */
  readonly giveUp: () => void;
}

export interface WorkspaceSetup {
  readonly accepts: readonly string[];
  readonly multiFile: boolean;
  /** Shows the pages of the file: all of them small in a grid, or one at a time, large. */
  readonly showsPages: 'grid' | 'stage' | 'none';
  /** Opens files that are damaged beyond what the engine repairs by itself. */
  readonly takesDamaged?: boolean;
  /** Reads the fields of the file as well. */
  readonly readsForm?: boolean;
  /** Reads what the file says about itself. */
  readonly readsProperties?: boolean;
  /** Looks for what the pages do not show, and says so while it does. */
  readonly inspects?: boolean;
  /** Reads what the fonts say of the letters of Arabic text. */
  readonly readsLetters?: boolean;
  /** Looks for what a Word file would not have, and says so while it does. */
  readonly looksForWord?: boolean;
  /**
   * Looks through a file while somebody reads and chooses: a step at a time, so that the page in view is
   * drawn in between. The work goes first, and the look goes on when there is time again.
   */
  readonly lookAhead?: {
    readonly step: (engine: RemoteEngine, id: DocumentId) => Promise<Pick<ToolState, 'tables'>>;
    readonly isDone: (state: ToolState) => boolean;
  };
  /** For tools that write text into documents. A file is ready once these are loaded. */
  readonly textFonts?: () => Promise<FontSet<Blob>>;
  /**
   * Fonts that changed lines can be set in. The tool works without them and never waits for them. They are asked
   * for when it is ready, or with the first file if somebody is faster, and not again once a file is there.
   */
  readonly lineFonts?: (mayAskAgain: () => boolean) => Promise<LineFontSet<Blob>>;
  /** For tools whose options say what goes on the pages. */
  readonly planStamps?: StampPlanner | undefined;
  /** Decodes a picture to put on pages, without its paper if asked. */
  readonly readStampPicture?: (file: File, cutsPaper: boolean) => Promise<PicturePixels>;
  /**
   * What has to be there before a file is opened, for a tool that fetches nothing afterwards. A file
   * waits for as long as it takes.
   */
  readonly beforeFile?: {
    readonly ready: () => Promise<unknown>;
    /** Asks once more for what did not arrive. */
    readonly again: () => void;
    readonly end: () => void;
  };
  /** Takes pictures beside a PDF, and makes one PDF of them first. */
  readonly picturesToPdf?: (engine: RemoteEngine, pictures: readonly File[]) => Promise<File>;
  /** Takes pages from elsewhere into the file. */
  readonly addsPages?: (host: AddingHost) => AddedPages;
  /** There is nothing to choose once the file is open. */
  readonly startsItself?: boolean;
  /**
   * For tools that take any file: the engine does not open it. A tool may look at it in its own way, and
   * fail with the same codes.
   */
  readonly takesAsIs?: (file: File) => Promise<unknown>;
  readonly maxBytes: number;
  readonly startEngine: () => EngineSession;
  readonly operate:
    | Operation
    | {
        readonly local: LocalOperation;
        /** Loads what only this work needs. A file is ready once it is there. */
        readonly prepare?: () => Promise<unknown>;
        /** Whether a worker does it, so that it can also be tried out while people choose. */
        readonly isApart?: () => boolean;
      };
  /**
   * For tools that take pictures: looks at one instead of opening it in the engine. Fails with the
   * same codes.
   */
  readonly readPicture?: (file: File) => Promise<
    PixelSize & {
      readonly thumbnail: Thumbnail | undefined;
      readonly format?: PictureFormat;
    }
  >;
}

/** Longest side of the picture of a first page, in pixels. Sharp on dense screens. */
const THUMBNAIL_SIZE = 160;
/**
 * Addresses of page pictures kept at most. Pictures still wanted are always kept; others go, oldest
 * first, and the worker sends them again from its cache when they are wanted again.
 */
const MAX_PAGE_IMAGES = 400;

/** How long the engine looks at pages before it says what it found, in milliseconds. */
const INSPECT_TIME = 250;
/** The same, before a Word file is made. */
const LOOK_TIME = 250;
/** The first step can take seconds. This long it waits for the page in view, in milliseconds. */
const FIRST_PAGE = 500;
const NOTHING_SEEN: WordSight = {
  scans: [],
  forms: [],
  unreadable: [],
  readable: 0,
  looked: 0,
  isDone: false,
};

/** What loads faster than this in milliseconds needs no line that says so. */
export const LOADING_SHOWS = 400;

/** Kept apart from the state, so that the interface cannot show a password by mistake. */
interface OpenFile {
  readonly file: File;
  readonly session: EngineSession;
  readonly id: DocumentId;
}

/** In ms: how long a search reads before the pages in view get their turn again. */
const SEARCH_SLICE = 50;

/** Holds the files, the engine and the job of one tool. Knows nothing about how they look. */
export class Workspace implements ToolModel {
  readonly #setup: WorkspaceSetup;
  readonly #listeners = new Set<(state: ToolState) => void>();
  readonly #open = new Map<string, OpenFile>();
  readonly #passwords = new Map<string, string>();
  /** For tools that take several files and show the pages of the first. */
  readonly #pagesOf = new Map<string, PagesState>();
  #state: ToolState = {
    files: [],
    job: { type: 'idle' },
    pages: undefined,
    form: undefined,
    properties: undefined,
    notice: undefined,
  };
  readonly #added: AddedPages | undefined;
  readonly #images = new PageImageStore();
  readonly pageImages: PageImages;
  readonly reader: ReaderSource;
  #session: EngineSession | undefined;
  /** Settles once the engine of the session can write text. */
  #fontsReady = Promise.resolve();
  #lineFonts: LineFontSet<Blob> | undefined;
  #hasAskedForLineFonts = false;
  /** What the tool waits for, before it can do anything. */
  #loading: Promise<unknown> | undefined;
  /** Files open one after another, so that the first ones can be seen early. */
  #queue = Promise.resolve();
  #lastKey = 0;
  /** Pictures that become one PDF. They are kept until it is made, also through a failure. */
  #together: { readonly key: string; readonly pictures: readonly File[] } | undefined;
  /** Ends what a job left running. */
  #job = new AbortController();
  /** Asks a job for what it has. */
  #stop = new AbortController();
  /** The files a job made, to look at. Each is opened when somebody does. */
  #result:
    | {
        readonly files: readonly Pick<NamedBlob, 'name' | 'blob'>[];
        /** The one that a person just gave it. Forgotten with the result. */
        readonly password: string | undefined;
        open?: Omit<OpenFile, 'file'> & { readonly part: number };
      }
    | undefined;
  /** Settles after the last question about a result. */
  #looks: Promise<unknown> = Promise.resolve();
  /** Tells a job from the ones before it that were cancelled. */
  #jobNumber = 0;
  /** The same for the look at a file before the work, which begins anew when the engine was stopped. */
  #lookNumber = 0;

  constructor(setup: WorkspaceSetup) {
    this.#setup = setup;
    this.#added = setup.addsPages?.({
      maxBytes: setup.maxBytes,
      state: () => this.#state,
      update: (change) => {
        this.#update(change);
      },
      engine: () => this.#engineSession().engine,
      open: async (key, file, password) => {
        if (password !== undefined) this.#passwords.set(key, password);
        try {
          return await this.#idOf(key, file);
        } catch (error) {
          this.#passwords.delete(key);
          throw error;
        }
      },
      close: (key) => {
        this.#forget(key);
      },
      giveUp: () => {
        this.#endSession();
      },
    });
    this.pageImages = {
      want: (pages) => {
        this.#images.want([...new Set(pages.map(this.#originOf))]);
        void this.#askForImages();
      },
      get: (page) => this.#images.get(this.#originOf(page)),
      subscribe: (listener) => this.#images.subscribe(listener),
      large: (page, fit) => this.drawPage(0, page, fit),
    };
    this.reader = {
      page: (page, lines) => this.#readPage(page, lines),
      texts: (from, lines) => this.#readTexts(from, lines),
      outline: () => this.#inFirst((engine, id) => engine.outline(id)),
    };
  }

  /** Loads the engine before the first file needs it. One that fails to load is given up. */
  async warmUp(): Promise<void> {
    void this.#setup.beforeFile?.ready();
    if ('local' in this.#setup.operate) {
      // Whoever needs it asks again, and hears of a failure then.
      const preparing = this.#setup.operate.prepare?.();
      if (preparing !== undefined) this.#waitFor(preparing);
      await preparing?.catch((error: unknown) => {
        this.#sayIfNotLoaded(error);
      });
      return;
    }
    if (this.#session !== undefined) return;
    const session = this.#engineSession();
    const isCurrent = () => this.#session === session;
    try {
      await Promise.all([session.engine.memoryBytes(), this.#fontsReady]);
    } catch (error) {
      // Somebody went on in the meantime.
      if (!isCurrent()) return;
      this.#giveUp(session);
      this.#sayIfNotLoaded(error);
    }
  }

  retry(): void {
    if (this.#state.job.type === 'working') return;
    this.#askAgain();
  }

  /** What was chosen before the tool was there does not have to be chosen again. */
  #askAgain(): void {
    const waiting = this.#state.files.filter(({ state }) => isNotLoaded(state));
    this.#update({
      notLoaded: false,
      files: this.#state.files.map((entry) =>
        isNotLoaded(entry.state) ? { ...entry, state: { type: 'opening' } } : entry,
      ),
    });
    this.#setup.beforeFile?.again();
    this.#openEach(waiting);
    // Also without a file, and for pictures, which open without the engine.
    void this.warmUp();
  }

  /** All files that wait for the tool are told at once, or each of them would wait for it anew. */
  #sayIfNotLoaded(error: unknown): void {
    if (codeOf(error) !== 'not-loaded') return;
    const state = { type: 'failed', code: 'not-loaded' } as const;
    this.#update({
      notLoaded: true,
      files: this.#state.files.map((entry) =>
        entry.state.type === 'opening' ? { ...entry, state } : entry,
      ),
    });
  }

  get state(): ToolState {
    return this.#state;
  }

  subscribe(listener: (state: ToolState) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  add(files: readonly File[]): void {
    if (files.length === 0 || this.#state.job.type === 'working') return;
    const { accepts, maxBytes, multiFile, picturesToPdf } = this.#setup;
    const kept = multiFile ? this.#state.files : [];
    const usedBytes = kept.reduce((sum, { file }) => sum + file.size, 0);
    const chosen = multiFile || picturesToPdf !== undefined ? files : files.slice(0, 1);
    const { accepted, wrongType, isTooLarge } = checkIntake(chosen, {
      accepts,
      usedBytes,
      maxBytes,
    });
    if (isTooLarge) {
      this.#update({ notice: { type: 'too-large' } });
      return;
    }

    this.#askForLineFonts();
    this.#endJob();
    const areTogether = picturesToPdf !== undefined && accepted.every(isPicture);
    const count = multiFile || areTogether ? accepted.length : Math.min(accepted.length, 1);
    const added = accepted.slice(0, multiFile ? undefined : 1).map((file) => ({
      key: String(++this.#lastKey),
      file,
      state: { type: 'opening' } as const,
    }));
    if (!multiFile && added.length > 0) {
      for (const { key } of this.#state.files) this.#forget(key);
      this.#forgetPages();
    }
    this.#update({
      files: added.length > 0 ? [...kept, ...added] : this.#state.files,
      notice: {
        type: 'added',
        count,
        ...(wrongType > 0 ? { wrongType } : {}),
        ...(count < accepted.length ? { isFirstOnly: true } : {}),
      },
    });
    const [first] = added;
    this.#together =
      areTogether && first !== undefined ? { key: first.key, pictures: accepted } : undefined;
    // Those that still wait for the tool come first, in the order in which they were chosen.
    if (this.#state.notLoaded === true) this.#askAgain();
    this.#openEach(added);
  }

  #openEach(entries: readonly Pick<FileEntry, 'key' | 'file'>[]): void {
    const { takesAsIs } = this.#setup;
    if (takesAsIs !== undefined) {
      if (entries.length > 0)
        this.#queue = this.#queue.then(() => this.#takeEach(entries, takesAsIs));
      return;
    }
    for (const { key, file } of entries) {
      this.#queue = this.#queue.then(async () => {
        const isWaiting = () => this.#fileState(key)?.type === 'opening';
        if (!isWaiting()) return;
        if (this.#setup.beforeFile !== undefined) await this.#setup.beforeFile.ready();
        if (!isWaiting()) return;
        const pictures = this.#together?.key === key ? this.#together.pictures : undefined;
        if (pictures !== undefined) await this.#openPictures(key, pictures);
        else if (this.#setup.readPicture === undefined) await this.#openFile(key, file);
        else await this.#lookAt(key, this.#setup.readPicture(file));
      });
    }
  }

  remove(key: string): void {
    const name = this.#state.files.find((entry) => entry.key === key)?.file.name;
    if (name === undefined || this.#state.job.type === 'working') return;
    this.#endJob();
    this.#forget(key);
    this.#forgetPages();
    this.#update({
      files: this.#state.files.filter((entry) => entry.key !== key),
      notice: { type: 'removed', name },
    });
    this.#showFirst();
  }

  move(from: number, to: number): void {
    const { files, job } = this.#state;
    const moved = files[from];
    if (moved === undefined || files[to] === undefined || from === to) return;
    if (job.type === 'working') return;
    this.#endJob();
    this.#update({
      files: moveItem(files, from, to),
      notice: { type: 'moved', name: moved.file.name, position: to + 1, total: files.length },
    });
    this.#showFirst();
  }

  editPages(edit: PageEdit): void {
    const { pages, job } = this.#state;
    if (pages === undefined || job.type === 'working') return;
    const { state, notice } = editPages(pages, edit);
    if (state === pages) return;
    this.#endJob();
    this.#update({
      pages: state,
      ...(notice === undefined ? {} : { notice: { type: 'pages', change: notice } }),
    });
    this.#added?.follow();
  }

  async addPages(what: readonly File[] | 'blank', place: PagePlace): Promise<readonly number[]> {
    if (this.#state.job.type === 'working') return [];
    return (await this.#added?.add(what, place)) ?? [];
  }

  unlockAdded(password: string | undefined): void {
    this.#added?.answer(password);
  }

  async unlock(key: string, password: string): Promise<void> {
    const entry = this.#state.files.find((candidate) => candidate.key === key);
    if (entry?.state.type !== 'locked' || entry.state.isChecking) return;
    this.#setFile(key, { type: 'locked', isWrong: false, isChecking: true });
    await this.#openFile(key, entry.file, password);
    if (this.#fileState(key)?.type === 'ready') {
      this.#passwords.set(key, password);
      this.#update({ notice: { type: 'unlocked', name: entry.file.name } });
    }
  }

  async trimBox(page: number, space: number): Promise<SeenBox | undefined> {
    const { pages } = this.#state;
    const shape = pages?.shapes[page];
    const [entry] = this.#state.files;
    if (shape === undefined || entry?.state.type !== 'ready') return undefined;
    try {
      const id = await this.#idOf(entry.key, entry.file);
      const [content] = await this.#engineSession().engine.contentBoxes(id, [page]);
      return withSpace(content, shape, space);
    } catch {
      return undefined;
    }
  }

  async partsBySize(maxBytes: number, onProgress?: OnProgress): Promise<SizedParts | undefined> {
    const [entry] = this.#state.files;
    if (entry?.state.type !== 'ready') return undefined;
    const session = this.#engineSession();
    try {
      const id = await this.#idOf(entry.key, entry.file);
      const found = await session.engine.partsBySize(id, maxBytes, onProgress);
      return this.#has(entry.key) ? found : undefined;
    } catch {
      this.#giveUp(session);
      return undefined;
    }
  }

  async planStamps(options: OptionValues, input: WorkInput): Promise<StampInput | undefined> {
    const { pages } = this.#state;
    const { planStamps } = this.#setup;
    if (planStamps === undefined || pages === undefined) return undefined;
    const { engine } = this.#engineSession();
    try {
      await this.#fontsReady;
      return await planStamps(engine, { options, input, pages });
    } catch {
      return undefined;
    }
  }

  async drawStamp(content: RemoteContent, fit: number): Promise<DrawnStamp | undefined> {
    const { engine } = this.#engineSession();
    try {
      await this.#fontsReady;
      return await engine.drawStamp(content, fit);
    } catch {
      return undefined;
    }
  }

  async stampPicture(content: RemoteContent, scale: number): Promise<Blob | undefined> {
    const { engine } = this.#engineSession();
    try {
      await this.#fontsReady;
      return await engine.stampPicture(content, scale);
    } catch {
      return undefined;
    }
  }

  async readStampPicture(file: File, cutsPaper: boolean): Promise<PicturePixels | undefined> {
    return this.#setup.readStampPicture?.(file, cutsPaper).catch(() => undefined);
  }

  async start(options: OptionValues, input: WorkInput = {}): Promise<void> {
    const { files, job, notice } = this.#state;
    if (job.type === 'working' || files.some(({ state }) => state.type !== 'ready')) return;
    this.#endJob();
    const number = this.#jobNumber;
    const isCurrent = () => number === this.#jobNumber;
    this.#update({
      job: { type: 'working', share: 0 },
      notLoaded: false,
      // What was left out is said during work that starts by itself: there was no time before.
      notice: this.#setup.startsItself === true && saysMore(notice) ? notice : undefined,
    });
    try {
      const { operate, readPicture, takesAsIs } = this.#setup;
      const ids: DocumentId[] = [];
      const isOpened = readPicture === undefined && takesAsIs === undefined;
      for (const { key, file } of isOpened ? files : []) {
        ids.push(await this.#idOf(key, file));
        if (!isCurrent()) return;
      }
      await this.#fontsReady;
      if (!isCurrent()) return;
      const names = files.map(({ file }) => file.name);
      const sizes = files.map(({ file }) => file.size);
      const { pages } = this.#state;
      const added = [];
      for (const { key, file, ...rest } of this.#addedIn(pages)) {
        added.push({ key, ...rest, id: await this.#idOf(key, file) });
        if (!isCurrent()) return;
      }
      const task = {
        ids,
        files: files.map(({ file }) => file),
        names,
        sizes,
        options,
        pages,
        added,
        input: withoutSecrets(this.#state.form, input),
      };
      const onProgress = (share: number, done?: PagesDone) => {
        if (!isCurrent()) return;
        this.#update({ job: { type: 'working', share, ...(done && { pages: done }) } });
      };
      const signals = { stop: this.#stop.signal, cancelled: this.#job.signal };
      const output =
        'local' in operate
          ? await operate.local(task, onProgress, this.#job.signal)
          : await operate(this.#engineSession().engine, task, onProgress, signals);
      if (!isCurrent()) return;
      if ('parts' in output) {
        this.#result = { files: output.parts, password: input.newPassword };
        const parts = output.parts.map(offer);
        this.#update({ job: { type: 'done', ...offer(output.archive), parts } });
      } else if ('blob' in output) {
        this.#result = { files: [output], password: input.newPassword };
        this.#update({ job: { type: 'done', ...offer(output) } });
      } else {
        this.#update({ job: { type: 'answered', report: output.report } });
      }
    } catch (error) {
      if (!isCurrent()) return;
      // The engine may be left in any state, so the next attempt starts a new one.
      this.#endSession();
      this.#update({ job: { type: 'failed', code: codeOf(error) } });
      void this.#lookForWord();
    }
  }

  cancel(): void {
    if (this.#state.job.type !== 'working') return;
    // The engine cannot be interrupted, so its worker stops with everything in it.
    this.#endSession();
    this.#endJob();
    this.#update({ notice: { type: 'cancelled' } });
    void this.#lookForWord();
  }

  stop(): void {
    const { job } = this.#state;
    if (job.type !== 'working') return;
    if (job.pages === undefined || job.pages.done === 0) this.cancel();
    else this.#stop.abort();
  }

  edit(): void {
    this.#endJob();
    void this.#lookForWord();
  }

  restart(): void {
    if (this.#state.job.type === 'working') return;
    this.#endJob();
    for (const { key } of this.#state.files) this.#forget(key);
    this.#forgetPages();
    this.#update({ files: [], notice: undefined });
  }

  /**
   * The files of a result, for the next tool. Without the ZIP of them all. A password does not go with
   * them: the next tool asks for it again.
   */
  results(): File[] {
    return (this.#result?.files ?? []).map(
      ({ name, blob }) => new File([blob], name, { type: typeOf({ name, type: '' }) }),
    );
  }

  /** The files as they were chosen, for a tool that has to come first. */
  chosen(): File[] {
    return this.#state.files.map(({ file }) => file);
  }

  /** Lets go of everything, before another tool takes the place of this one. */
  end(): void {
    this.#listeners.clear();
    this.#endJob();
    for (const { key } of this.#state.files) this.#forget(key);
    this.#forgetPages();
    this.#endSession();
    this.#setup.beforeFile?.end();
    this.#update({ files: [], notice: undefined });
  }

  /** All at once, since there can be hundreds of them. */
  async #takeEach(
    entries: readonly Pick<FileEntry, 'key' | 'file'>[],
    look: NonNullable<WorkspaceSetup['takesAsIs']>,
  ): Promise<void> {
    const states = new Map<string, FileState>();
    try {
      const { operate } = this.#setup;
      if ('local' in operate) await operate.prepare?.();
      await Promise.all(
        entries.map(async ({ key, file }) => {
          try {
            await look(file);
            states.set(key, { type: 'ready', pages: 0, thumbnail: undefined });
          } catch (error) {
            states.set(key, { type: 'failed', code: codeOf(error) });
          }
        }),
      );
    } catch (error) {
      for (const { key } of entries) states.set(key, { type: 'failed', code: codeOf(error) });
      this.#sayIfNotLoaded(error);
    }
    this.#update({
      files: this.#state.files.map((entry) => ({
        ...entry,
        state: states.get(entry.key) ?? entry.state,
      })),
    });
  }

  async #lookAt(
    key: string,
    reading: ReturnType<NonNullable<WorkspaceSetup['readPicture']>>,
  ): Promise<void> {
    try {
      const { width, height, thumbnail, format } = await reading;
      const { operate } = this.#setup;
      if ('local' in operate) await operate.prepare?.();
      this.#setFile(key, {
        type: 'ready',
        pages: 1,
        thumbnail,
        pixels: { width, height },
        ...(format === undefined ? {} : { format }),
      });
    } catch (error) {
      this.#setFile(key, { type: 'failed', code: codeOf(error) });
      this.#sayIfNotLoaded(error);
    }
  }

  /** From here on the one PDF that they became is the file, as if it had been chosen. */
  async #openPictures(key: string, pictures: readonly File[]): Promise<void> {
    const session = this.#engineSession();
    try {
      const file = await this.#setup.picturesToPdf?.(session.engine, pictures);
      if (file === undefined || !this.#has(key)) return;
      this.#update({
        files: this.#state.files.map((entry) => (entry.key === key ? { ...entry, file } : entry)),
      });
      this.#together = undefined;
      await this.#openFile(key, file);
    } catch (error) {
      this.#giveUp(session);
      this.#setFile(key, { type: 'failed', code: codeOf(error) });
      this.#sayIfNotLoaded(error);
    }
  }

  /** Opens a file and puts what came of it into the state. */
  async #openFile(key: string, file: File, password?: string): Promise<void> {
    const session = this.#engineSession();
    const { engine } = session;
    try {
      const id = await this.#openIn(engine, file, password);
      if (!this.#has(key)) {
        await engine.close(id);
        return;
      }
      this.#open.set(key, { file, session, id });
      const pages = await engine.pageCount(id);
      let shown: PagesState | undefined;
      if (this.#setup.showsPages !== 'none') {
        const shapes = (await engine.pageSizes(id)).map(([width, height]) => ({ width, height }));
        // For splitting at bookmarks. A file whose outline cannot be read has none.
        const chapters = await engine.outlinePages(id).catch(() => []);
        shown = initialPages(shapes, chapters);
      }
      const form = this.#setup.readsForm === true ? await engine.formFields(id) : undefined;
      const properties =
        this.#setup.readsProperties === true ? await engine.properties(id) : undefined;
      await this.#fontsReady;
      if (!this.#has(key)) return;
      this.#setFile(key, { type: 'ready', pages, thumbnail: undefined });
      // Only now, so that the grid that shows them can ask for their pictures at once.
      if (this.#setup.multiFile && shown !== undefined) {
        this.#pagesOf.set(key, shown);
        this.#showFirst();
      } else if ((shown ?? properties) !== undefined) {
        this.#update({ pages: shown, form, properties });
      }
      void this.#drawPreview(key, session, id);
      if (this.#setup.inspects === true) void this.#inspect(key, session, id, pages);
      if (this.#setup.readsLetters === true) void this.#readLetters(key, session, id);
      void this.#lookForWord();
      if (this.#setup.startsItself === true) void this.start({});
    } catch (error) {
      const code = codeOf(error);
      if (code === 'encrypted-needs-password') {
        const isWrong = password !== undefined;
        this.#setFile(key, { type: 'locked', isWrong, isChecking: false });
        return;
      }
      if (code === 'engine-failure' || code === 'not-loaded') this.#giveUp(session);
      this.#setFile(key, { type: 'failed', code });
      this.#sayIfNotLoaded(error);
    }
  }

  /**
   * The picture in the list of files. Drawn last: decoding a photograph takes a while on a phone,
   * and neither the start button nor the grid of pages should wait for it.
   */
  async #drawPreview(key: string, session: EngineSession, id: DocumentId): Promise<void> {
    if (this.#setup.showsPages === 'grid') await this.#images.nextArrival();
    if (this.#session !== session || this.#fileState(key)?.type !== 'ready') return;
    // A file whose first page cannot be drawn may still be worked on.
    const thumbnail = await session.engine
      .renderPage(id, 0, { fit: THUMBNAIL_SIZE })
      .catch(() => undefined);
    const state = this.#fileState(key);
    if (thumbnail !== undefined && state?.type === 'ready') {
      this.#setFile(key, { ...state, thumbnail });
    }
  }

  /** A few pages at a time, so that the page in view is drawn in between. */
  async #inspect(
    key: string,
    session: EngineSession,
    id: DocumentId,
    pages: number,
  ): Promise<void> {
    const { engine } = session;
    const isCurrent = () => this.#session === session && this.#has(key);
    try {
      const { findings: facts, more, isSigned } = await engine.inspectFile(id);
      let findings = facts;
      for (let looked = 0; ;) {
        if (!isCurrent()) return;
        this.#update({ inspection: { findings, more, isSigned, looked, pages } });
        if (looked >= pages) return;
        const found = await engine.inspectPages(id, looked, INSPECT_TIME);
        findings = [...findings, ...found.findings];
        looked = found.next;
      }
    } catch (error) {
      if (!isCurrent()) return;
      this.#giveUp(session);
      this.#setFile(key, { type: 'failed', code: codeOf(error) });
    }
  }

  /**
   * A few pages at a time, so that the page in view is drawn in between. The work may begin before the
   * end. It then goes first, and the look goes on when there is time again.
   */
  async #lookForWord(): Promise<void> {
    if (this.#setup.lookAhead !== undefined) return this.#lookAhead(this.#setup.lookAhead);
    const [entry] = this.#state.files;
    if (this.#setup.looksForWord !== true || entry?.state.type !== 'ready') return;
    const { key, file } = entry;
    const { pages } = entry.state;
    const number = ++this.#lookNumber;
    const isLast = () => number === this.#lookNumber && this.#has(key);
    const hasTime = () => ['idle', 'failed'].includes(this.#state.job.type);
    let session: EngineSession | undefined;
    try {
      while (isLast() && hasTime() && this.#state.word?.isDone !== true) {
        const id = await this.#idOf(key, file);
        session = this.#engineSession();
        const { engine } = session;
        const before = this.#state.word ?? NOTHING_SEEN;
        const { looked } = before;
        if (looked < pages) {
          const found = await engine.lookForWord(id, looked, LOOK_TIME);
          if (!isLast()) return;
          this.#update({
            word: {
              scans: [...before.scans, ...found.scans],
              forms: [...before.forms, ...found.forms],
              unreadable: [...before.unreadable, ...found.unreadable],
              readable: before.readable + found.readable,
              looked: found.next,
              isDone:
                found.next >= pages && before.unreadable.length + found.unreadable.length === 0,
            },
          });
        } else {
          // Some of these are Arabic, which the work repairs before it reads.
          const unreadable = await engine.stillUnreadable(id, before.unreadable);
          if (!isLast()) return;
          this.#update({ word: { ...before, unreadable, isDone: true } });
        }
      }
    } catch (error) {
      // Somebody stopped the engine, or took the file away.
      if (!isLast() || this.#session !== session) return;
      if (session !== undefined) this.#giveUp(session);
      this.#setFile(key, { type: 'failed', code: codeOf(error) });
    }
  }

  async #lookAhead({ step, isDone }: NonNullable<WorkspaceSetup['lookAhead']>): Promise<void> {
    const [entry] = this.#state.files;
    if (entry?.state.type !== 'ready') return;
    const { key, file } = entry;
    const number = ++this.#lookNumber;
    const mayGoOn = () =>
      number === this.#lookNumber &&
      this.#has(key) &&
      ['idle', 'failed'].includes(this.#state.job.type);
    let session: EngineSession | undefined;
    try {
      await Promise.race([
        this.#images.nextArrival(),
        new Promise((resolve) => setTimeout(resolve, FIRST_PAGE)),
      ]);
      while (mayGoOn() && !isDone(this.#state)) {
        const id = await this.#idOf(key, file);
        session = this.#engineSession();
        const found = await step(session.engine, id);
        if (number !== this.#lookNumber || !this.#has(key)) return;
        this.#update(found);
      }
    } catch (error) {
      // Somebody stopped the engine, or took the file away.
      if (number !== this.#lookNumber || !this.#has(key) || this.#session !== session) return;
      if (session !== undefined) this.#giveUp(session);
      this.#setFile(key, { type: 'failed', code: codeOf(error) });
    }
  }

  async #readLetters(key: string, session: EngineSession, id: DocumentId): Promise<void> {
    const isCurrent = () => this.#session === session && this.#has(key);
    try {
      const letters = await session.engine.arabicReport(id, (lettersShare) => {
        if (isCurrent()) this.#update({ lettersShare });
      });
      if (isCurrent()) this.#update({ letters, lettersShare: undefined });
    } catch (error) {
      if (!isCurrent()) return;
      this.#giveUp(session);
      this.#setFile(key, { type: 'failed', code: codeOf(error) });
    }
  }

  #openIn(engine: RemoteEngine, file: File, password?: string): Promise<DocumentId> {
    return this.#setup.takesDamaged === true
      ? engine.openDamaged(file, password)
      : engine.open(file, password);
  }

  /** Opens the file again if the engine that held it is gone. */
  async #idOf(key: string, file: File): Promise<DocumentId> {
    const session = this.#engineSession();
    const known = this.#open.get(key);
    if (known?.session === session) return known.id;
    const id = await this.#openIn(session.engine, file, this.#passwords.get(key));
    this.#open.set(key, { file, session, id });
    return id;
  }

  ask<Found>(
    page: number,
    question: (engine: RemoteEngine, id: DocumentId, at: number) => Promise<Found>,
  ): Promise<Found | undefined> {
    return this.#inFirst(question, page);
  }

  async drawPage(file: number, page: number, fit: number): Promise<Thumbnail | undefined> {
    const entry = this.#state.files[file];
    if (entry?.state.type !== 'ready') return undefined;
    try {
      const { id, at } =
        file === 0
          ? await this.#placeOf(entry, page)
          : { id: await this.#idOf(entry.key, entry.file), at: page };
      return await this.#engineSession().engine.renderPage(id, at, { fit });
    } catch {
      return undefined;
    }
  }

  /** A copy of a page is read and drawn as the page that it is a copy of. */
  readonly #originOf = (page: number): number => {
    const { pages } = this.#state;
    return pages === undefined ? page : originOf(pages, page);
  };

  /** What a page says, whichever file it is in. Its links lead to pages by their numbers among all of them. */
  async #readPage(
    page: number,
    lines: readonly LineChange[] = [],
  ): Promise<PageToRead | undefined> {
    const first = this.#added?.sourceOf(this.#originOf(page))?.first ?? 0;
    const read = await this.#inFirst(
      (engine, id, at) => engine.pageToRead(id, at, this.#linesIn(page, lines)),
      page,
    );
    if (read === undefined || first === 0) return read;
    const links = read.links.map(({ box, to }) => ({
      box,
      to: 'address' in to ? to : { ...to, page: first + to.page },
    }));
    return { ...read, links };
  }

  async #readTexts(
    from: number,
    lines: readonly LineChange[] = [],
  ): Promise<TextsFrom | undefined> {
    const { pages } = this.#state;
    const origin = this.#originOf(from);
    if (origin !== from) {
      const read = await this.#inFirst(
        // Without any time, it is this page alone.
        (engine, id, at) => engine.textsFrom(id, at, 0, this.#linesIn(from, lines)),
        from,
      );
      return read && { texts: read.texts.slice(0, 1), next: from + 1 };
    }
    const source = this.#added?.sourceOf(from);
    // The file of this page was let go, since nothing brings its pages back.
    if (pages !== undefined && from >= pages.own && source === undefined)
      return { texts: [''], next: from + 1 };
    const read = await this.#inFirst(
      (engine, id, at) => engine.textsFrom(id, at, SEARCH_SLICE, this.#linesIn(from, lines)),
      from,
    );
    return read && { ...read, next: from + read.texts.length };
  }

  /**
   * Asks about the first file, or about the one that this page of it came from. Undefined if there is no answer,
   * or if the file is gone by then.
   */
  async #inFirst<T>(
    ask: (engine: RemoteEngine, id: DocumentId, at: number) => Promise<T>,
    page = 0,
  ): Promise<T | undefined> {
    const [entry] = this.#state.files;
    if (entry?.state.type !== 'ready') return undefined;
    try {
      const { id, at } = await this.#placeOf(entry, page);
      const answer = await ask(this.#engineSession().engine, id, at);
      return this.#has(entry.key) ? answer : undefined;
    } catch {
      return undefined;
    }
  }

  /** Changed lines of the file that a page is in, with the numbers of pages that it has itself. */
  #linesIn(page: number, lines: readonly LineChange[]): readonly LineChange[] {
    const own = { first: 0, count: this.#state.pages?.own ?? 0 };
    const origin = this.#originOf(page);
    const { first, count } = this.#added?.sourceOf(origin) ?? own;
    // What is changed on a copy is changed there alone.
    if (origin !== page)
      return lines
        .filter((one) => one.page === page)
        .map(({ line, text }) => ({ page: origin - first, line, text }));
    return lines
      .filter((one) => one.page >= first && one.page < first + count)
      .map(({ page: at, line, text }) => ({ page: at - first, line, text }));
  }

  /** The document that a page of the first file is in, which can be one that was added, and its number there. */
  async #placeOf(entry: FileEntry, page: number): Promise<{ id: DocumentId; at: number }> {
    const origin = this.#originOf(page);
    const { key, file, first } = this.#added?.sourceOf(origin) ?? { ...entry, first: 0 };
    return { id: await this.#idOf(key, file), at: origin - first };
  }

  drawResult(page: number, fit: number, part = 0): Promise<Thumbnail | undefined> {
    return this.#inResult(part, (engine, id) => engine.renderPage(id, page, { fit }));
  }

  resultPages(part = 0): Promise<readonly PixelSize[] | undefined> {
    return this.#inResult(part, async (engine, id) =>
      (await engine.pageSizes(id)).map(([width, height]) => ({ width, height })),
    );
  }

  /** One question after another, so that only one of many files is open at a time. */
  #inResult<Found>(
    part: number,
    ask: (engine: RemoteEngine, id: DocumentId) => Promise<Found>,
  ): Promise<Found | undefined> {
    const result = this.#result;
    const { files } = this.#state;
    const blob = result?.files[part]?.blob;
    // As many results as files belong to them in order. All others come from the first.
    const entry = files[part] ?? files[0];
    if (result === undefined || blob === undefined || entry === undefined) {
      return Promise.resolve(undefined);
    }
    const answer = this.#looks.then(async () => {
      // Somebody went on.
      if (this.#result !== result) return undefined;
      const session = this.#engineSession();
      try {
        if (result.open?.session !== session || result.open.part !== part) {
          const before = result.open;
          delete result.open;
          if (before?.session === session) await session.engine.close(before.id);
          // It has the password of the file it was made from (D-043), or its new one.
          const password = result.password ?? this.#passwords.get(entry.key);
          const id = await session.engine.open(new File([blob], ''), password);
          if (this.#result !== result) {
            await session.engine.close(id);
            return undefined;
          }
          result.open = { session, id, part };
        }
        return await ask(session.engine, result.open.id);
      } catch {
        return undefined;
      }
    });
    this.#looks = answer.then(ignore);
    return answer;
  }

  async tryOut(
    file: number,
    options: OptionValues,
    signal: AbortSignal,
  ): Promise<number | undefined> {
    const { operate } = this.#setup;
    const entry = this.#state.files[file];
    if (entry?.state.type !== 'ready' || !('local' in operate)) return undefined;
    if (operate.isApart?.() !== true) return undefined;
    const { file: picture } = entry;
    const task = {
      ids: [],
      files: [picture],
      names: [picture.name],
      sizes: [picture.size],
      options,
      pages: undefined,
      input: {},
    };
    try {
      const output = await operate.local(task, ignore, signal);
      return 'blob' in output ? output.blob.size : undefined;
    } catch {
      return undefined;
    }
  }

  /** Sends the pictures wanted to the worker that holds the file, opening it again if it is gone. */
  async #askForImages(): Promise<void> {
    const [entry] = this.#state.files;
    const { pages } = this.#state;
    if (entry?.state.type !== 'ready' || pages === undefined) return;
    const own = { first: 0, count: pages.own };
    const sources = new Map([[await this.#idOf(entry.key, entry.file), own]]);
    for (const { key, file, first, count } of this.#sourcesOf(this.#images.wanted)) {
      sources.set(await this.#idOf(key, file), { first, count });
    }
    this.#images.ask(this.#engineSession(), sources);
  }

  /** The other files that these pages came from, each once. */
  #sourcesOf(pages: readonly number[]): readonly AddedFile[] {
    const found = pages.flatMap((page) => this.#added?.sourceOf(page) ?? []);
    return [...new Set(found)];
  }

  #addedIn(pages: PagesState | undefined): readonly AddedFile[] {
    return this.#sourcesOf(pages?.items.map(({ page }) => originOf(pages, page)) ?? []);
  }

  /** The pages of the file that is first in the list now, once it is open. */
  #showFirst(): void {
    if (this.#pagesOf.size === 0) return;
    const pages = this.#pagesOf.get(this.#state.files[0]?.key ?? '');
    if (pages === this.#state.pages) return;
    this.#images.clear();
    this.#update({ pages });
  }

  #forgetPages(): void {
    this.#images.clear();
    this.#added?.end();
    const { pages, form, properties, inspection, letters, lettersShare, word, tables } =
      this.#state;
    const known =
      pages ?? form ?? properties ?? inspection ?? letters ?? lettersShare ?? word ?? tables;
    if (known === undefined) return;
    this.#update({
      pages: undefined,
      form: undefined,
      properties: undefined,
      inspection: undefined,
      letters: undefined,
      lettersShare: undefined,
      word: undefined,
      tables: undefined,
    });
  }

  #forget(key: string): void {
    const known = this.#open.get(key);
    this.#open.delete(key);
    this.#passwords.delete(key);
    this.#pagesOf.delete(key);
    // Fails only if the engine is gone, and the document with it.
    if (known?.session === this.#session) known?.session.engine.close(known.id).catch(ignore);
  }

  /** The engine starts when the first file needs it, not when the page loads. */
  #engineSession(): EngineSession {
    if (this.#session !== undefined) return this.#session;
    const session = this.#setup.startEngine();
    this.#session = session;
    const { textFonts } = this.#setup;
    if (textFonts !== undefined) {
      this.#fontsReady = textFonts()
        .catch((error: unknown) => Promise.reject(new EngineError(codeOf(error))))
        .then((files) => session.engine.useFonts(files));
      // Whoever needs them waits for them, and hears of a failure there.
      this.#fontsReady.catch(ignore);
    }
    const loading = Promise.all([session.engine.memoryBytes(), this.#fontsReady]);
    this.#waitFor(loading);
    if (this.#lineFonts !== undefined) session.engine.useLineFonts(this.#lineFonts).catch(ignore);
    loading.then(() => {
      this.#askForLineFonts();
    }, ignore);
    return session;
  }

  #askForLineFonts(): void {
    const { lineFonts } = this.#setup;
    if (this.#hasAskedForLineFonts || lineFonts === undefined) return;
    this.#hasAskedForLineFonts = true;
    lineFonts(() => this.#state.files.length === 0)
      .then((files) => {
        this.#lineFonts = files;
        return this.#session?.engine.useLineFonts(files);
      })
      .catch(ignore);
  }

  /** Says so when it takes long enough for people to wonder. A file says itself that it is opening. */
  #waitFor(loading: Promise<unknown>): void {
    this.#loading = loading;
    const timer = setTimeout(() => {
      if (this.#loading === loading && this.#state.files.length === 0) {
        this.#update({ isLoading: true });
      }
    }, LOADING_SHOWS);
    const done = () => {
      clearTimeout(timer);
      if (this.#loading === loading) this.#stopWaiting();
    };
    loading.then(done, done);
  }

  #stopWaiting(): void {
    this.#loading = undefined;
    if (this.#state.isLoading === true) this.#update({ isLoading: false });
  }

  #giveUp(session: EngineSession): void {
    if (this.#session === session) this.#endSession();
  }

  #endSession(): void {
    this.#session?.end();
    this.#session = undefined;
    this.#stopWaiting();
    this.#queue = Promise.resolve();
    this.#looks = Promise.resolve();
  }

  #endJob(): void {
    this.#jobNumber++;
    this.#job.abort();
    this.#job = new AbortController();
    this.#stop = new AbortController();
    const shown = this.#result?.open;
    this.#result = undefined;
    if (shown?.session === this.#session) shown?.session.engine.close(shown.id).catch(ignore);
    const { job } = this.#state;
    if (job.type === 'done') {
      URL.revokeObjectURL(job.url);
      for (const { url } of job.parts ?? []) URL.revokeObjectURL(url);
    }
    if (job.type !== 'idle') this.#update({ job: { type: 'idle' } });
  }

  #has(key: string): boolean {
    return this.#state.files.some((entry) => entry.key === key);
  }

  #fileState(key: string): FileState | undefined {
    return this.#state.files.find((entry) => entry.key === key)?.state;
  }

  #setFile(key: string, state: FileState): void {
    this.#update({
      files: this.#state.files.map((entry) => (entry.key === key ? { ...entry, state } : entry)),
    });
  }

  #update(change: Partial<ToolState>): void {
    this.#state = { ...this.#state, ...change };
    for (const listener of this.#listeners) listener(this.#state);
  }
}

function offer({ blob, ...rest }: NamedBlob): ResultFile & Pick<NamedBlob, 'report'> {
  return { url: URL.createObjectURL(blob), bytes: blob.size, ...rest };
}

/** Where the pages of a document stand among the numbers of all pages. */
type Numbers = Pick<AddedFile, 'first' | 'count'>;

/** Addresses of the pictures of the pages, and which of them the grid wants. */
class PageImageStore {
  #wanted: readonly number[] = [];
  // In the order they arrived, so that the oldest can go first.
  readonly #urls = new Map<number, string>();
  readonly #listeners = new Set<() => void>();
  #source:
    | {
        readonly session: EngineSession;
        /** The documents that were asked. */
        readonly asked: Map<DocumentId, Numbers>;
        readonly stop: () => void;
      }
    | undefined;

  get wanted(): readonly number[] {
    return this.#wanted;
  }

  want(pages: readonly number[]): void {
    this.#wanted = pages;
  }

  get(page: number): string | undefined {
    return this.#urls.get(page);
  }

  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /** Settles when a picture arrives. */
  nextArrival(): Promise<void> {
    return new Promise((resolve) => {
      const stop = this.subscribe(() => {
        stop();
        resolve();
      });
    });
  }

  /** Asks these documents of one engine for the pages that are wanted. Pictures of any other are ignored. */
  ask(session: EngineSession, documents: ReadonlyMap<DocumentId, Numbers>): void {
    const source = this.#source?.session === session ? this.#source : this.#listenTo(session);
    const wishes = new Map([...source.asked.keys()].map((id) => [id, [] as WantedPage[]]));
    for (const [id, numbers] of documents) {
      source.asked.set(id, numbers);
      const wanted = this.#wanted.flatMap((page, priority) =>
        page >= numbers.first && page < numbers.first + numbers.count
          ? [{ page: page - numbers.first, priority }]
          : [],
      );
      wishes.set(id, wanted);
    }
    for (const [id, wanted] of wishes) {
      session.thumbnails.want(id, wanted);
      if (!documents.has(id)) source.asked.delete(id);
    }
  }

  #listenTo(session: EngineSession) {
    this.#source?.stop();
    const asked = new Map<DocumentId, Numbers>();
    const stop = session.thumbnails.onThumbnail((document, page, image) => {
      const numbers = asked.get(document);
      if (numbers !== undefined) this.#add(numbers.first + page, URL.createObjectURL(image));
    });
    return (this.#source = { session, asked, stop });
  }

  clear(): void {
    for (const id of this.#source?.asked.keys() ?? [])
      this.#source?.session.thumbnails.want(id, []);
    this.#source?.stop();
    this.#source = undefined;
    this.#wanted = [];
    for (const url of this.#urls.values()) URL.revokeObjectURL(url);
    this.#urls.clear();
  }

  #add(page: number, url: string): void {
    const old = this.#urls.get(page);
    if (old !== undefined) URL.revokeObjectURL(old);
    this.#urls.delete(page);
    this.#urls.set(page, url);
    const wanted = new Set(this.#wanted);
    for (const [oldPage, oldUrl] of this.#urls) {
      if (this.#urls.size <= MAX_PAGE_IMAGES) break;
      if (wanted.has(oldPage)) continue;
      URL.revokeObjectURL(oldUrl);
      this.#urls.delete(oldPage);
    }
    for (const listener of this.#listeners) listener();
  }
}

const isNotLoaded = (state: FileState) => state.type === 'failed' && state.code === 'not-loaded';

/** Not all of the files that were chosen were taken. */
const saysMore = (notice: Notice | undefined) =>
  notice?.type === 'added' && (notice.wrongType !== undefined || notice.isFirstOnly === true);
const isPicture = (file: File) => typeOf(file).startsWith('image/');
const codeOf = (error: unknown): EngineErrorCode =>
  error instanceof EngineError ? error.code : 'engine-failure';
const ignore = () => undefined;
