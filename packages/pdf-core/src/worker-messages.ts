/** The first message the page sends to the worker. Calls to the engine follow. */
export interface WorkerStart {
  /** The compiled engine, or where to fetch it if no worker has compiled it yet. */
  readonly wasm: WebAssembly.Module | string;
}

/** Sent back once, so that the page can give the compiled engine to the next worker. */
export interface WorkerCompiled {
  readonly wasm: WebAssembly.Module;
}
