/** The first message the page sends to the worker. Calls to the engine follow. */
export interface WorkerStart {
  /** The compiled engine, or where to fetch it if no worker has compiled it yet. */
  readonly wasm: WebAssembly.Module | string;
}

/** Sent back once, so that the page can give the compiled engine to the next worker. */
export interface WorkerCompiled {
  readonly wasm: WebAssembly.Module;
  readonly load: EngineLoad;
}

/** How long loading the engine took, in ms. */
export interface EngineLoad {
  /** From asking for the file until all of it was there. Short when the browser had kept it. */
  readonly transfer: number;
  /** What compiling took beyond that: most of it happens while the file arrives. */
  readonly compile: number;
}
