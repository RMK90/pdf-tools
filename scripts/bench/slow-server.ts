import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { Socket } from 'node:net';
import path from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import { headersFor, parseHeadersFile } from '../static-server/headers.ts';
import { slowWorker } from './slow-worker.ts';

/** The network of a phone with a weak signal, as Lighthouse and DevTools call "Slow 4G". */
export const SLOW_4G = { bitsPerSecond: 1_600_000, roundTrip: 150 } as const;
/** What the static host sends unless "_headers" says otherwise, seen on staging. */
const HOST_CACHING = 'public, max-age=0, must-revalidate';
const CHUNK = 8 * 1024;
const TEXT = /\.(html|js|css|json|txt|xml)$/;
const types: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
};

interface StoredFile {
  readonly body: Buffer;
  readonly type: string;
  readonly tag: string;
}

export interface Lane {
  readonly shell: string;
  readonly tool: string;
  /** Files are served at full speed until the network is made slow. */
  readonly setSlow: (isSlow: boolean) => void;
  readonly close: () => void;
}

const DEVELOPMENT = {
  folder: 'dist',
  shell: 'http://localhost:4321',
  tool: 'http://localhost:4322',
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Compressing the engine takes a moment, and is the same for every lane. */
const compressed = new Map<string, Buffer>();
function compress(bytes: Buffer): Buffer {
  const key = createHash('sha256').update(bytes).digest('hex');
  const known = compressed.get(key);
  if (known !== undefined) return known;
  const body = brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } });
  compressed.set(key, body);
  return body;
}

/**
 * Serves both sites on ports of their own, as the static host does (compression, validation,
 * "_headers"), over one shared line of limited speed. Slowing down the server, not the browser,
 * covers requests of workers too. The worker script is served with its engine slowed down, since
 * browsers can only slow down pages.
 */
export function openLane(
  shellPort: number,
  slowdown: number,
  build: { readonly folder: string; readonly shell: string; readonly tool: string } = DEVELOPMENT,
): Lane {
  const shell = `http://localhost:${String(shellPort)}`;
  const tool = `http://localhost:${String(shellPort + 1)}`;
  let isSlow = false;
  /** When the line is free again. Everything of this lane shares it. */
  let lineFree = 0;

  const send = async (bytes: number) => {
    if (!isSlow) return;
    const now = performance.now();
    lineFree = Math.max(lineFree, now) + (bytes * 8 * 1000) / SLOW_4G.bitsPerSecond;
    await wait(lineFree - now);
  };

  const serve = (folder: string, port: number): Server[] => {
    const root = path.resolve(folder);
    const rules = parseHeadersFile(relocate(readFileSync(path.join(root, '_headers'), 'utf8')));
    const files = new Map<string, StoredFile>();
    for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || entry.name.startsWith('_')) continue;
      const file = path.join(entry.parentPath, entry.name);
      let raw = readFileSync(file);
      if (TEXT.test(entry.name)) raw = Buffer.from(relocate(raw.toString()));
      if (/^worker-.*\.js$/.test(entry.name)) {
        raw = Buffer.from(slowWorker(slowdown) + raw.toString());
      }
      const extension = path.extname(entry.name);
      const url = `/${path.relative(root, file).replaceAll('\\', '/')}`.replace(/index\.html$/, '');
      const body = extension === '.woff2' ? raw : compress(raw);
      const tag = `"${createHash('sha256').update(raw).digest('hex').slice(0, 16)}"`;
      files.set(url, { body, type: types[extension] ?? 'application/octet-stream', tag });
    }
    const connectedAt = new WeakMap<Socket, number>();
    const handle: Parameters<typeof createServer>[1] = (request, response) => {
      void (async () => {
        const pathname = decodeURIComponent(new URL(request.url ?? '/', shell).pathname);
        // A connection is ready two round trips after it was asked for, for TCP and for TLS.
        const readyAt = (connectedAt.get(request.socket) ?? 0) + 2 * SLOW_4G.roundTrip;
        const connecting = Math.max(readyAt - performance.now(), 0);
        if (isSlow) await wait(connecting + SLOW_4G.roundTrip);
        const file = files.get(pathname);
        const headers = { 'cache-control': HOST_CACHING, ...headersFor(rules, pathname) };
        if (file === undefined) {
          response.writeHead(404, headers).end();
          return;
        }
        if (request.headers['if-none-match'] === file.tag) {
          response.writeHead(304, { ...headers, etag: file.tag }).end();
          return;
        }
        response.writeHead(200, {
          ...headers,
          etag: file.tag,
          'content-type': file.type,
          'content-length': file.body.length,
          ...(pathname.endsWith('.woff2') ? {} : { 'content-encoding': 'br' }),
        });
        for (let at = 0; at < file.body.length; at += CHUNK) {
          const chunk = file.body.subarray(at, at + CHUNK);
          await send(chunk.length);
          if (response.destroyed) return;
          response.write(chunk);
        }
        response.end();
      })();
    };
    return ['127.0.0.1', '::1'].map((host) => {
      const server = createServer(handle);
      server.on('connection', (socket: Socket) => connectedAt.set(socket, performance.now()));
      return server.listen(port, host);
    });
  };

  /** The build names ports of its own. */
  function relocate(text: string): string {
    return text.replaceAll(build.shell, shell).replaceAll(build.tool, tool);
  }

  const servers = [
    ...serve(`apps/web/${build.folder}`, shellPort),
    ...serve(`apps/tool-frame/${build.folder}`, shellPort + 1),
  ];
  return {
    shell,
    tool,
    setSlow: (slow) => {
      isSlow = slow;
    },
    close: () => {
      for (const server of servers) {
        server.closeAllConnections();
        server.close();
      }
    },
  };
}
