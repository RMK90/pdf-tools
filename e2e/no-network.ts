import { expect, test, type Page, type Request } from '@playwright/test';
import { config } from './site.ts';
import { manifest, toolOrigin } from './frame.ts';

interface Steps {
  /** Opens the tool page and goes on until the engine has loaded. */
  readonly load: () => Promise<void>;
  /** The complete operation on documents, up to and including the download. */
  readonly operate: () => Promise<void>;
  /** For tools that the browser serves by itself. Then the PDF engine must not be loaded at all. */
  readonly withoutEngine?: boolean;
}

/**
 * Proves that a tier 1 tool sends nothing. Every tier 1 tool needs a test that uses this.
 *
 * While loading, the frame may only fetch its own files, all listed in the build's manifest.
 * After that the browser is offline and no request of any kind may even be attempted.
 */
export async function expectNoNetwork(
  page: Page,
  { load, operate, withoutEngine = false }: Steps,
): Promise<void> {
  const requests: Request[] = [];
  const sockets: string[] = [];
  page.context().on('request', (request) => {
    if (isInjectedLocally(request.url())) {
      test.info().annotations.push({
        type: 'ignored',
        description: 'Security software on this computer adds its own script to pages',
      });
    } else {
      requests.push(request);
    }
  });
  page.on('websocket', (socket) => sockets.push(socket.url()));

  await load();
  // WebKit reports it as a request when the worker reads a chosen file.
  const loading = requests
    .splice(0)
    .filter((request) => !isShellRequest(request) && !isOwnMemory(request.url()));
  const allowed = manifest.map((path) => toolOrigin + path);
  for (const request of loading) {
    expect(allowed).toContain(request.url());
    expect([request.method(), request.postData()]).toEqual(['GET', null]);
  }
  // Shows that requests made inside workers are seen at all.
  expect(loading.filter((request) => request.url().endsWith('.wasm'))).toHaveLength(
    withoutEngine ? 0 : 1,
  );

  await page.context().setOffline(true);
  try {
    await operate();
  } finally {
    await page.context().setOffline(false);
  }
  const attempts = requests.map((request) => request.url());
  expect(attempts.filter((url) => !isOwnMemory(url))).toEqual([]);
  expect(sockets).toEqual([]);
}

/**
 * Some security software rewrites unencrypted pages on their way to the browser. That happens on
 * the developer's own computer and says nothing about the tool. In CI nothing is ignored.
 */
export function isInjectedLocally(url: string): boolean {
  return !process.env.CI && new URL(url).hostname.endsWith('.kaspersky-labs.com');
}

/** Reading a chosen file or saving a result. It never leaves the browser. */
const isOwnMemory = (url: string) => url.startsWith(`blob:${toolOrigin}/`);

/** Requests of the shell page itself. Anything the tool frame sends to the shell is not one. */
function isShellRequest(request: Request): boolean {
  if (new URL(request.url()).origin !== config.origins.shell) return false;
  const referrer = request.headers().referer ?? '';
  return !referrer.startsWith(toolOrigin);
}
