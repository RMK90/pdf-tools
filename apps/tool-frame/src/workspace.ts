import {
  EngineError,
  type DocumentId,
  type EngineSession,
  type OnProgress,
  type RemoteEngine,
} from '@pdf-tools/pdf-core';
import {
  checkIntake,
  moveItem,
  type FileState,
  type OptionValues,
  type ToolModel,
  type ToolState,
} from '@pdf-tools/ui';

export interface Task {
  /** The open documents, in the order of the list. */
  readonly ids: readonly DocumentId[];
  readonly names: readonly string[];
  readonly options: OptionValues;
}

/** The work of one tool. */
export type Operation = (engine: RemoteEngine, task: Task, onProgress: OnProgress) => Promise<Blob>;

export interface WorkspaceSetup {
  readonly accepts: readonly string[];
  readonly multiFile: boolean;
  readonly maxBytes: number;
  readonly outputName: string;
  readonly startEngine: () => EngineSession;
  readonly operate: Operation;
}

/** Longest side of the picture of a first page, in pixels. Sharp on dense screens. */
const THUMBNAIL_SIZE = 160;

/** Kept apart from the state, so that the interface cannot show a password by mistake. */
interface OpenFile {
  readonly file: File;
  readonly session: EngineSession;
  readonly id: DocumentId;
}

/** Holds the files, the engine and the job of one tool. Knows nothing about how they look. */
export class Workspace implements ToolModel {
  readonly #setup: WorkspaceSetup;
  readonly #listeners = new Set<(state: ToolState) => void>();
  readonly #open = new Map<string, OpenFile>();
  readonly #passwords = new Map<string, string>();
  #state: ToolState = { files: [], job: { type: 'idle' }, notice: undefined };
  #session: EngineSession | undefined;
  /** Files open one after another, so that the first ones can be seen early. */
  #queue = Promise.resolve();
  #lastKey = 0;
  /** Tells a job from the ones before it that were cancelled. */
  #jobNumber = 0;

  constructor(setup: WorkspaceSetup) {
    this.#setup = setup;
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
    const { accepts, maxBytes, multiFile } = this.#setup;
    const kept = multiFile ? this.#state.files : [];
    const usedBytes = kept.reduce((sum, { file }) => sum + file.size, 0);
    const chosen = multiFile ? files : files.slice(0, 1);
    const { accepted, wrongType, isTooLarge } = checkIntake(chosen, {
      accepts,
      usedBytes,
      maxBytes,
    });
    if (isTooLarge) {
      this.#update({ notice: { type: 'too-large' } });
      return;
    }

    this.#endJob();
    const added = accepted.map((file) => ({
      key: String(++this.#lastKey),
      file,
      state: { type: 'opening' } as const,
    }));
    if (!multiFile && added.length > 0) {
      for (const { key } of this.#state.files) this.#forget(key);
    }
    this.#update({
      files: added.length > 0 ? [...kept, ...added] : this.#state.files,
      notice: { type: 'added', count: added.length, ...(wrongType > 0 ? { wrongType } : {}) },
    });
    for (const { key, file } of added) {
      this.#queue = this.#queue.then(async () => {
        if (this.#has(key)) await this.#openFile(key, file);
      });
    }
  }

  remove(key: string): void {
    const name = this.#state.files.find((entry) => entry.key === key)?.file.name;
    if (name === undefined || this.#state.job.type === 'working') return;
    this.#endJob();
    this.#forget(key);
    this.#update({
      files: this.#state.files.filter((entry) => entry.key !== key),
      notice: { type: 'removed', name },
    });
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
  }

  async unlock(key: string, password: string): Promise<void> {
    const entry = this.#state.files.find((candidate) => candidate.key === key);
    if (entry?.state.type !== 'locked' || entry.state.isChecking) return;
    const { reason } = entry.state;
    this.#setFile(key, { type: 'locked', reason, isWrong: false, isChecking: true });
    await this.#openFile(key, entry.file, password, reason);
    if (this.#fileState(key)?.type === 'ready') {
      this.#passwords.set(key, password);
      this.#update({ notice: { type: 'unlocked', name: entry.file.name } });
    }
  }

  async start(options: OptionValues): Promise<void> {
    const { files, job } = this.#state;
    if (job.type === 'working' || files.some(({ state }) => state.type !== 'ready')) return;
    this.#endJob();
    const number = this.#jobNumber;
    const isCurrent = () => number === this.#jobNumber;
    this.#update({ job: { type: 'working', share: 0 }, notice: undefined });
    try {
      const { engine } = this.#engineSession();
      const ids: DocumentId[] = [];
      for (const { key, file } of files) {
        ids.push(await this.#idOf(key, file));
        if (!isCurrent()) return;
      }
      const names = files.map(({ file }) => file.name);
      const result = await this.#setup.operate(engine, { ids, names, options }, (share) => {
        if (isCurrent()) this.#update({ job: { type: 'working', share } });
      });
      if (!isCurrent()) return;
      const url = URL.createObjectURL(result);
      const { outputName: name } = this.#setup;
      this.#update({ job: { type: 'done', url, name, bytes: result.size } });
    } catch (error) {
      if (!isCurrent()) return;
      // The engine may be left in any state, so the next attempt starts a new one.
      this.#endSession();
      this.#update({ job: { type: 'failed', code: codeOf(error) } });
    }
  }

  cancel(): void {
    if (this.#state.job.type !== 'working') return;
    // The engine cannot be interrupted, so its worker stops with everything in it.
    this.#endSession();
    this.#endJob();
    this.#update({ notice: { type: 'cancelled' } });
  }

  edit(): void {
    this.#endJob();
  }

  restart(): void {
    if (this.#state.job.type === 'working') return;
    this.#endJob();
    for (const { key } of this.#state.files) this.#forget(key);
    this.#update({ files: [], notice: undefined });
  }

  /** Opens a file and puts what came of it into the state. */
  async #openFile(
    key: string,
    file: File,
    password?: string,
    reason: 'locked' | 'restricted' = 'locked',
  ): Promise<void> {
    const session = this.#engineSession();
    const { engine } = session;
    try {
      const id = await engine.open(file, password);
      if (!this.#has(key)) {
        await engine.close(id);
        return;
      }
      if (await engine.isRestricted(id)) {
        await engine.close(id);
        this.#setFile(key, {
          type: 'locked',
          reason: 'restricted',
          isWrong: password !== undefined,
          isChecking: false,
        });
        return;
      }
      this.#open.set(key, { file, session, id });
      const pages = await engine.pageCount(id);
      // A file whose first page cannot be drawn may still be merged.
      const thumbnail = await engine
        .renderPage(id, 0, { fit: THUMBNAIL_SIZE })
        .catch(() => undefined);
      this.#setFile(key, { type: 'ready', pages, thumbnail });
    } catch (error) {
      const code = codeOf(error);
      if (code === 'encrypted-needs-password') {
        const isWrong = password !== undefined;
        this.#setFile(key, { type: 'locked', reason, isWrong, isChecking: false });
        return;
      }
      if (code === 'engine-failure' && this.#session === session) this.#endSession();
      this.#setFile(key, { type: 'failed', code });
    }
  }

  /** Opens the file again if the engine that held it is gone. */
  async #idOf(key: string, file: File): Promise<DocumentId> {
    const session = this.#engineSession();
    const known = this.#open.get(key);
    if (known?.session === session) return known.id;
    const id = await session.engine.open(file, this.#passwords.get(key));
    this.#open.set(key, { file, session, id });
    return id;
  }

  #forget(key: string): void {
    const known = this.#open.get(key);
    this.#open.delete(key);
    this.#passwords.delete(key);
    // Fails only if the engine is gone, and the document with it.
    if (known?.session === this.#session) known?.session.engine.close(known.id).catch(ignore);
  }

  /** The engine starts when the first file needs it, not when the page loads. */
  #engineSession(): EngineSession {
    this.#session ??= this.#setup.startEngine();
    return this.#session;
  }

  #endSession(): void {
    this.#session?.end();
    this.#session = undefined;
    this.#queue = Promise.resolve();
  }

  #endJob(): void {
    this.#jobNumber++;
    const { job } = this.#state;
    if (job.type === 'done') URL.revokeObjectURL(job.url);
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

const codeOf = (error: unknown) => (error instanceof EngineError ? error.code : 'engine-failure');
const ignore = () => undefined;
