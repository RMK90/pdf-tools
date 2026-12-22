/**
 * Lets MuPDF use a WebAssembly module that the page compiled, instead of fetching its own. Must
 * run before MuPDF loads: it reads this setting once, when its script starts.
 */
const module = Promise.withResolvers<WebAssembly.Module>();

interface Settings {
  // See "instantiateWasm" in the Emscripten documentation.
  instantiateWasm: (
    imports: WebAssembly.Imports,
    done: (instance: WebAssembly.Instance) => void,
  ) => object;
}

// The name MuPDF looks for.
globalThis.$libmupdf_wasm_Module = {
  instantiateWasm(imports, done) {
    module.promise
      .then((compiled) => WebAssembly.instantiate(compiled, imports))
      .then(done, (error: unknown) => {
        // Nothing else can report it from here. The page sees the worker fail.
        setTimeout(() => {
          throw error;
        });
      });
    // The instance comes later, through "done".
    return {};
  },
} satisfies Settings;

export function provideWasm(compiled: WebAssembly.Module | Promise<WebAssembly.Module>): void {
  module.resolve(compiled);
}
