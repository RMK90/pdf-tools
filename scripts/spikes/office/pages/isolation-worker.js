self.onmessage = async ({ data: { module, memory } }) => {
  try {
    const { exports } = await WebAssembly.instantiate(module, { e: { mem: memory } });
    exports.add();
    self.postMessage({ crossOriginIsolated: self.crossOriginIsolated });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
