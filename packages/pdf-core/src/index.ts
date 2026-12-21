import { connectEngine, type RemoteEngine } from './remote.ts';

export {
  EngineError,
  type DocumentId,
  type MergeOptions,
  type OnProgress,
  type RenderedPage,
} from './engine.ts';
export type { RemoteEngine } from './remote.ts';

export interface EngineSession {
  readonly engine: RemoteEngine;
  /** Stops the worker. This is the only way to give its memory back to the browser. */
  end(): void;
}

/** Starts a worker and loads the engine into it. Call it on first use, not on page load. */
export function startEngine(): EngineSession {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  return {
    engine: connectEngine(worker),
    end: () => {
      worker.terminate();
    },
  };
}
