import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { headersFor, parseHeadersFile } from './headers.ts';
import { nearestNotFound } from './not-found.ts';
import { parseRedirectsFile, redirectFor } from './redirects.ts';

/**
 * Serves a build the way a static host does, including its "_headers" and "_redirects" files.
 * For tests and benchmarks only. Usage: node serve.ts <folder> <port>
 */
const [folder, port] = process.argv.slice(2);
if (folder === undefined || port === undefined) throw new Error('Usage: serve.ts <folder> <port>');

const root = path.resolve(folder);
if (!existsSync(root)) throw new Error(`${root} does not exist. Run "pnpm build" first.`);
const headersFile = path.join(root, '_headers');
const rules = existsSync(headersFile) ? parseHeadersFile(readFileSync(headersFile, 'utf8')) : [];
const redirectsFile = path.join(root, '_redirects');
const redirects = parseRedirectsFile(
  existsSync(redirectsFile) ? readFileSync(redirectsFile, 'utf8') : '',
);

const types: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.xml': 'application/xml',
};

const respond: Parameters<typeof createServer>[1] = (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  const file = path.join(root, pathname, pathname.endsWith('/') ? 'index.html' : '');
  const found =
    file.startsWith(root + path.sep) &&
    file !== headersFile &&
    file !== redirectsFile &&
    existsSync(file) &&
    statSync(file).isFile();

  const headers = headersFor(rules, pathname);
  // The isolation tests must show that the tool is safe without the policy of the page around it.
  if (request.headers['x-omit-policy'] !== undefined) delete headers['content-security-policy'];
  const redirect = redirectFor(redirects, pathname);
  if (redirect !== undefined) {
    response.writeHead(redirect.status, { location: redirect.to, ...headers });
    response.end();
    return;
  }
  const shown = found ? file : nearestNotFound(root, pathname);
  response.writeHead(found ? 200 : 404, {
    'content-type': types[path.extname(shown ?? file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
    ...headers,
  });
  if (shown !== undefined) createReadStream(shown).pipe(response);
  else response.end();
};

// "localhost" can mean IPv4 or IPv6, and browsers do not agree on which. Listen on both.
for (const host of ['127.0.0.1', '::1']) createServer(respond).listen(Number(port), host);
