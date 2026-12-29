import { EngineError, type EngineSession, type RemoteEngine } from '@pdf-tools/pdf-core';
import { connect } from '../pictures/connect.ts';

type AskPictures = Awaited<ReturnType<typeof connect>>;

/** The engines for PDFs and pictures, for one job. Each starts when a file needs it, and ends with the job. */
export class Engines {
  readonly #signal: AbortSignal;
  readonly #start: () => EngineSession;
  #session: EngineSession | undefined;
  #pictures: Promise<AskPictures> | undefined;

  constructor(signal: AbortSignal, start: () => EngineSession) {
    this.#signal = signal;
    this.#start = start;
    signal.addEventListener('abort', () => {
      this.endPdf();
    });
  }

  get pdf(): RemoteEngine {
    if (this.#signal.aborted) throw new EngineError('engine-failure');
    this.#session ??= this.#start();
    return this.#session.engine;
  }

  /** After a failure it can be in any state, and between files nothing of it is needed. */
  endPdf(): void {
    this.#session?.end();
    this.#session = undefined;
  }

  pictures(): Promise<AskPictures> {
    this.#pictures ??= connect(this.#signal);
    return this.#pictures;
  }
}

export const codeOf = (error: unknown) =>
  error instanceof EngineError ? error.code : 'engine-failure';

export async function isPdf(file: Blob): Promise<boolean> {
  return (await file.slice(0, 1024).text()).includes('%PDF-');
}
