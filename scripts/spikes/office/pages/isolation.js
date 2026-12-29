// Runs inside the sandboxed frame. Says what isolation gives there, by using it.
const result = {
  crossOriginIsolated,
  sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
  origin: self.origin,
};

/** One WebAssembly module: "memory" is imported and shared, "add" adds 1 atomically, 1000 times. */
const wasm = new Uint8Array([
  0, 0x61, 0x73, 0x6d, 1, 0, 0, 0, 1, 4, 1, 0x60, 0, 0, 2, 11, 1, 1, 0x65, 3, 0x6d, 0x65, 0x6d, 2,
  3, 1, 1, 3, 2, 1, 0, 7, 7, 1, 3, 0x61, 0x64, 0x64, 0, 0, 10, 31, 1, 29, 1, 1, 0x7f, 3, 0x40, 0x41,
  0, 0x41, 1, 0xfe, 0x1e, 2, 0, 0x1a, 0x20, 0, 0x41, 1, 0x6a, 0x22, 0, 0x41, 0xe8, 7, 0x48, 0x0d, 0,
  0x0b, 0x0b,
]);

const within = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`nothing in ${ms} ms`)), ms)),
  ]);

/** Starts two workers on one shared memory and lets both count. 2000 is right. */
async function threads(url) {
  const module = await WebAssembly.compile(wasm);
  const memory = new WebAssembly.Memory({ initial: 1, maximum: 1, shared: true });
  const workers = [new Worker(url), new Worker(url)];
  try {
    const said = await Promise.all(
      workers.map(
        (worker) =>
          new Promise((resolve, reject) => {
            worker.onmessage = ({ data }) =>
              data.error ? reject(new Error(data.error)) : resolve(data);
            worker.onerror = (event) => reject(new Error(`worker error ${event.message ?? ''}`));
            worker.postMessage({ module, memory });
          }),
      ),
    );
    return { count: new Int32Array(memory.buffer)[0], inWorker: said[0].crossOriginIsolated };
  } finally {
    for (const worker of workers) worker.terminate();
  }
}

// A plain script and not a module: a module is fetched with CORS, which fails for an opaque origin.
async function run() {
  for (const [name, url] of [
    ['fileWorker', async () => '/pages/isolation-worker.js'],
    [
      'blobWorker',
      async () => {
        const text = await (await fetch('/pages/isolation-worker.js')).text();
        return URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
      },
    ],
  ]) {
    try {
      result[name] = await within(threads(await url()), 5000);
    } catch (error) {
      result[name] = `${error.name}: ${error.message}`;
    }
  }

  // What the tool needs besides: storage, and evaluation of text, which the engines may ask for.
  try {
    await caches.open('try');
    result.caches = true;
  } catch (error) {
    result.caches = error.name;
  }
  try {
    new Function('return 1')();
    result.eval = true;
  } catch {
    result.eval = false;
  }
  const text = JSON.stringify(result);
  document.querySelector('#result').textContent = text;
  if (parent !== self) parent.postMessage(text, '*');
}
void run();
