import type { RemoteEngine } from './remote.ts';

export {
  EngineError,
  type DocumentId,
  type MergeOptions,
  type OnProgress,
  type PagePick,
  type PageSize,
  type RenderedPage,
} from './engine.ts';
export type { RemoteEngine } from './remote.ts';

export interface EngineSession {
  readonly engine: RemoteEngine;
  /** Stops the worker. This is the only way to give its memory back to the browser. */
  end(): void;
}
