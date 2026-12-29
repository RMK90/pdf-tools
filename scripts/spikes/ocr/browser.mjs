import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { build } from 'esbuild';
import { spike } from './pages.mjs';

/**
 * A page for the engines, served from this computer only: no engine, model or language comes from
 * another place while a picture is read. Used by run-paddle.mjs, run-scribe.mjs and timing.mjs.
 */
const modules = path.join(import.meta.dirname, 'node_modules');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

/** The SDK of PaddleOCR takes a model as a plain archive of two files. */
function archive(folder) {
  const parts = ['inference.onnx', 'inference.yml'].flatMap((name) => {
    const bytes = readFileSync(path.join(folder, name));
    const header = Buffer.alloc(512);
    header.write(name, 0);
    header.write('0000644\0', 100);
    header.write('0000000\0', 108);
    header.write('0000000\0', 116);
    header.write(`${bytes.length.toString(8).padStart(11, '0')}\0`, 124);
    header.write('00000000000\0', 136);
    header.write('        ', 148);
    header.write('0', 156);
    header.write('ustar\0', 257);
    header.write('00', 263);
    const sum = header.reduce((a, b) => a + b);
    header.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148);
    return [header, bytes, Buffer.alloc((512 - (bytes.length % 512)) % 512)];
  });
  return Buffer.concat([...parts, Buffer.alloc(1024)]);
}

/**
 * Makes a worker slower, as scripts/bench/slow-worker.ts does: after each call into WebAssembly it waits
 * for so many times longer than the call took. That one is for engines that compile their module first.
 */
const slowed = (slowdown) => `{
  let depth = 0;
  const slow = (call) => (...values) => {
    if (depth > 0) return call(...values);
    depth++;
    const start = performance.now();
    try { return call(...values); }
    finally {
      depth--;
      const end = performance.now();
      while (performance.now() < end + (end - start) * ${slowdown - 1});
    }
  };
  const { instantiate } = WebAssembly;
  WebAssembly.instantiate = async (...values) => {
    const made = await instantiate(...values);
    const from = made.instance ?? made;
    const exports = Object.fromEntries(Object.entries(from.exports).map(([name, value]) =>
      [name, typeof value === 'function' ? slow(value) : value]));
    return made.instance ? { module: made.module, instance: { exports } } : { exports };
  };
}
`;

export async function serve() {
  const built = path.join(spike, 'built');
  mkdirSync(built, { recursive: true });
  await build({
    entryPoints: [path.join(import.meta.dirname, 'in-page.mjs')],
    outdir: built,
    bundle: true,
    minify: true,
    format: 'esm',
    external: ['/modules/*'],
    // OpenCV asks for these in Node only.
    alias: Object.fromEntries(
      ['fs', 'path', 'crypto'].map((name) => [name, path.join(import.meta.dirname, 'nothing.mjs')]),
    ),
    logLevel: 'error',
  });
  const foreign = [];
  const server = createServer((request, response) => {
    const url = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (url === '/') {
      response.setHeader('content-type', 'text/html');
      response.end('<!doctype html><script type="module" src="/built/in-page.js"></script>');
      return;
    }
    if (url === '/slow-worker.js') {
      const slowdown = Number(new URL(request.url, 'http://localhost').search.slice(1));
      const worker = readFileSync(path.join(modules, 'tesseract.js/dist/worker.min.js'), 'utf8');
      response.setHeader('content-type', 'text/javascript');
      response.end(slowed(slowdown) + worker);
      return;
    }
    const model = /^\/models\/([\w-]+)\.tar$/.exec(url)?.[1];
    if (model !== undefined) {
      response.end(archive(path.join(spike, 'models', model)));
      return;
    }
    const file = path.normalize(
      url.startsWith('/modules/') ? path.join(modules, url.slice(9)) : path.join(spike, url),
    );
    const isInside = file.startsWith(modules) || file.startsWith(path.normalize(spike));
    if (!isInside || !existsSync(file) || !statSync(file).isFile()) {
      foreign.push(url);
      response.statusCode = 404;
      response.end();
      return;
    }
    response.setHeader('content-type', types[path.extname(file)] ?? 'application/octet-stream');
    createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, 'localhost', resolve));
  return {
    address: `http://localhost:${server.address().port}`,
    missing: foreign,
    close: () => server.close(),
  };
}

/** Opens the page and refuses every request that is not for this computer. Gives those it refused. */
export async function openPage(browser, address) {
  const context = await browser.newContext();
  const refused = [];
  await context.route(
    (url) => url.hostname !== 'localhost' && !['blob:', 'data:'].includes(url.protocol),
    (route) => {
      refused.push(route.request().url());
      return route.abort();
    },
  );
  const page = await context.newPage();
  page.on('pageerror', (error) => console.error('page:', error.message));
  await page.goto(address);
  await page.waitForFunction(() => globalThis.engines !== undefined, null, { timeout: 120_000 });
  return { page, refused };
}
