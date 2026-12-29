/**
 * Runs in the page of browser.mjs. Each engine gives a function that reads one picture and one that
 * ends it. Everything is asked from the server of this computer.
 */
const here = globalThis.location?.origin ?? '';
const pictureOf = async (address) => await (await fetch(address)).blob();

const WORKER = `${here}/modules/tesseract.js/dist/worker.min.js`;

async function tesseract({
  lang = 'ara',
  data = 'standard',
  workers = 1,
  params = {},
  slowdown = 1,
}) {
  const { createWorker } = await import('/modules/tesseract.js/dist/tesseract.esm.min.js').then(
    (module) => module.default,
  );
  const made = await Promise.all(
    Array.from({ length: workers }, async () => {
      const worker = await createWorker(lang, 1, {
        workerPath: slowdown > 1 ? `${here}/slow-worker.js?${slowdown}` : WORKER,
        workerBlobURL: false,
        corePath: `${here}/modules/tesseract.js-core`,
        langPath: `${here}/tessdata/${data}`,
        gzip: false,
        cacheMethod: 'none',
      });
      await worker.setParameters({ tessedit_pageseg_mode: '3', ...params });
      return worker;
    }),
  );
  let turn = 0;
  return {
    async read(address) {
      const worker = made[turn++ % made.length];
      const { data: read } = await worker.recognize(await pictureOf(address), {}, { text: true });
      return { text: read.text };
    },
    end: () => Promise.all(made.map((worker) => worker.terminate())),
  };
}

async function paddle({ detector, recogniser, options = {}, threads = 1, backend = 'wasm' }) {
  const { PaddleOCR } = await import('@paddleocr/paddleocr-js');
  const nameOf = (model) => model.replace(/_onnx$/, '');
  const ocr = await PaddleOCR.create({
    textDetectionModelName: nameOf(detector),
    textDetectionModelAsset: { url: `${here}/models/${detector}.tar` },
    textRecognitionModelName: nameOf(recogniser),
    textRecognitionModelAsset: { url: `${here}/models/${recogniser}.tar` },
    textRecognitionBatchSize: 4,
    ortOptions: {
      backend,
      numThreads: threads,
      wasmPaths: `${here}/modules/onnxruntime-web/dist/`,
    },
  });
  await ocr.initialize();
  return {
    async read(address) {
      const [{ items, metrics }] = await ocr.predict(await pictureOf(address), options);
      return { items, metrics };
    },
    end: () => ocr.dispose(),
  };
}

const kinds = { tesseract, paddle };
let engine;
globalThis.engines = {
  async start(kind, options) {
    await engine?.end();
    engine = await kinds[kind](options);
  },
  read: (address) => engine.read(address),
  /** Many pictures, as many at a time as there are workers. Gives the time of all. */
  async readAll(addresses, beside) {
    const queue = [...addresses];
    const start = performance.now();
    await Promise.all(
      Array.from({ length: beside }, async () => {
        for (let next = queue.shift(); next !== undefined; next = queue.shift())
          await engine.read(next);
      }),
    );
    return performance.now() - start;
  },
  async end() {
    await engine?.end();
    engine = undefined;
  },
};
