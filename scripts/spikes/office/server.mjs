import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { documentHeaders } from '../../../apps/tool-frame/src/headers.ts';

/**
 * Two local origins as on the site: the shell on one port, the tool frame on another. "localhost"
 * with two ports is one site with two origins, like www and tool. Nothing here is a real header of
 * staging or of the public site; the tool origin starts from the headers that our code makes.
 */
const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.metadata': 'application/json',
  '.wasm': 'application/wasm',
  '.pdf': 'application/pdf',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
};

/** The three ways to ask for isolation. "none" is the site as it is today. */
export const ISOLATION = {
  none: {},
  dip: { 'Document-Isolation-Policy': 'isolate-and-credentialless' },
  classic: {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
  },
};

export function toolHeaders(shell, isolation, changePolicy = (policy) => policy) {
  const headers = { ...documentHeaders({ shell, tool: '' }), ...ISOLATION[isolation] };
  headers['Content-Security-Policy'] = changePolicy(headers['Content-Security-Policy']);
  return headers;
}

/**
 * @param {{ mounts: Record<string, string>, pages?: Record<string, string>,
 *   instead?: Record<string, string>, headers: (url: URL) => Record<string, string> }} options
 *   mounts: path prefix to folder. pages: path to HTML made on the spot.
 *   instead: path to one file that takes the place of another.
 * @returns the origin and a way to stop. Requests are noted in "requests", those without an answer in "missing".
 */
export async function serve({ mounts, pages = {}, instead = {}, headers }) {
  const requests = [];
  const missing = [];
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    requests.push(url.pathname);
    const send = (status, more = {}) =>
      response.writeHead(status, { 'cache-control': 'no-store', ...headers(url), ...more });
    if (pages[url.pathname] !== undefined) {
      send(200, { 'content-type': TYPES['.html'] });
      response.end(pages[url.pathname]);
      return;
    }
    const prefix = Object.keys(mounts)
      .filter((each) => url.pathname.startsWith(each))
      .sort((a, b) => b.length - a.length)[0];
    const root = prefix && path.resolve(mounts[prefix]);
    const file =
      instead[url.pathname] ??
      (root && path.join(root, decodeURIComponent(url.pathname.slice(prefix.length))));
    if (
      !(url.pathname in instead || file?.startsWith(root + path.sep)) ||
      !existsSync(file) ||
      !statSync(file).isFile()
    ) {
      missing.push(url.pathname);
      send(404);
      response.end();
      return;
    }
    // A file with a compressed twin goes out as the site would send it.
    const packed = existsSync(`${file}.br`) && /\bbr\b/.test(request.headers['accept-encoding']);
    const sent = packed ? `${file}.br` : file;
    send(200, {
      'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      'content-length': statSync(sent).size,
      ...(packed ? { 'content-encoding': 'br' } : {}),
    });
    createReadStream(sent).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, resolve));
  return {
    origin: `http://localhost:${server.address().port}`,
    requests,
    missing,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
