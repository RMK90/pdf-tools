/** The first message the page sends to the worker. Calls to the engine follow. */
export interface WorkerStart {
  /** The compiled engine, or where to fetch it if no worker has compiled it yet. */
  readonly wasm: WebAssembly.Module | string;
  /** The first try failed, so whatever the browser kept of the file is not used. */
  readonly again?: boolean;
}

/**
 * What the worker says about its own start, before it answers any call. The page waits for "ready", and
 * gives up a worker from which nothing comes for too long.
 */
export type WorkerSays =
  /** It asks for the engine's file, or a part of it has arrived. */
  | { readonly start: 'loading' }
  /** The last byte is there. How long the rest takes depends on the device alone. */
  | { readonly start: 'arrived' }
  /** The file did not come, or not whole. */
  | { readonly start: 'not-loaded' }
  | {
      readonly start: 'ready';
      /** From the worker that compiled it, so that the page can give it to the next ones. */
      readonly compiled?: { readonly wasm: WebAssembly.Module; readonly load: EngineLoad };
    };

/** How long loading the engine took, in ms. */
export interface EngineLoad {
  /** From asking for the file until all of it was there. Short when the browser had kept it. */
  readonly transfer: number;
  /** What compiling took beyond that: most of it happens while the file arrives. */
  readonly compile: number;
}
