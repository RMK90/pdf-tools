/**
 * Script to put before the worker's own, which makes the engine "slowdown" times slower: after each
 * call into WebAssembly it waits, busily, for that many times longer than the call took. This is
 * how browsers slow down a page, which they offer for pages only. JavaScript of the worker itself
 * is not slowed down; nearly all of its work is in the engine.
 */
export function slowWorker(slowdown: number): string {
  if (slowdown <= 1) return '';
  return `{
  const extra = ${String(slowdown - 1)};
  let depth = 0;
  const slow = (call) => (...values) => {
    if (depth > 0) return call(...values);
    depth++;
    const start = performance.now();
    try { return call(...values); }
    finally {
      depth--;
      const end = performance.now();
      const until = end + (end - start) * extra;
      while (performance.now() < until);
    }
  };
  const later = async (began, result) => {
    const value = await result;
    const took = performance.now() - began();
    await new Promise((resolve) => setTimeout(resolve, took * extra));
    return value;
  };
  const { instantiate, compileStreaming } = WebAssembly;
  WebAssembly.instantiate = async (module, imports) => {
    const start = performance.now();
    const instance = await later(() => start, instantiate(module, imports));
    const exports = Object.fromEntries(Object.entries(instance.exports).map(([name, value]) =>
      [name, typeof value === 'function' ? slow(value) : value]));
    return { exports };
  };
  // Compiling goes on while the file arrives, so only what is left after that counts.
  WebAssembly.compileStreaming = (response) => {
    const start = performance.now();
    return later(() => {
      const [entry] = performance.getEntriesByType('resource').filter(({ name }) => name.endsWith('.wasm'));
      return Math.max(start, entry?.responseEnd ?? 0);
    }, compileStreaming(response));
  };
}
`;
}
