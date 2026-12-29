import { WorkerBrowserConverter } from '/matbee/dist/browser.js';

let converter;
globalThis.engine = {
  async start(fonts = []) {
    converter = new WorkerBrowserConverter({
      sofficeJs: '/matbee/wasm/soffice.js',
      sofficeWasm: '/matbee/wasm/soffice.wasm',
      sofficeData: '/matbee/wasm/soffice.data',
      sofficeWorkerJs: '/matbee/wasm/soffice.worker.js',
      browserWorkerJs: '/matbee/dist/browser.worker.global.js',
      fonts,
    });
    await converter.initialize();
  },
  async convert(name, bytes) {
    return (await converter.convert(bytes, { outputFormat: 'pdf' }, name)).data;
  },
  memory: () => null,
};
