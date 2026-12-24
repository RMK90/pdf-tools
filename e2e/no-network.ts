import { expect, test, type Frame, type Page, type Request } from '@playwright/test';
import { config } from './site.ts';
import { manifest, toolOrigin } from './frame.ts';

interface Steps {
  /** Opens the tool page and goes on until the engine has loaded. */
  readonly load: () => Promise<void>;
  /** The complete operation on documents, up to and including the download. */
  readonly operate: () => Promise<void>;
  /** For tools that the browser serves by itself. Then the PDF engine must not be loaded at all. */
  readonly withoutEngine?: boolean;
  /** Another build than the one the tests run against. */
  readonly site?: {
    readonly shell: string;
    readonly tool: string;
    readonly manifest: readonly string[];
  };
  /** Tells what ads around the tool ask for, which they may. */
  readonly isAroundTool?: (request: Request) => boolean;
}

const ownSite: NonNullable<Steps['site']> = {
  shell: config.origins.shell,
  tool: toolOrigin,
  manifest,
};

/**
 * Proves that a tier 1 tool sends nothing. Every tier 1 tool needs a test that uses this.
 *
 * While loading, the frame may only fetch its own files, all listed in the build's manifest.
 * After that the browser is offline and no request of any kind may even be attempted.
 */
export async function expectNoNetwork(
  page: Page,
  { load, operate, withoutEngine = false, site = ownSite, isAroundTool = isOfAds }: Steps,
): Promise<void> {
  /** Reading a chosen file or saving a result. It never leaves the browser. */
  const isOwnMemory = (url: string) => url.startsWith(`blob:${site.tool}/`);
  const requests: Request[] = [];
  const sockets: string[] = [];
  page.context().on('request', (request) => {
    if (isInjectedLocally(request.url())) {
      test.info().annotations.push({
        type: 'ignored',
        description: 'Security software on this computer adds its own script to pages',
      });
    } else if (!isAroundTool(request)) {
      requests.push(request);
    }
  });
  page.on('websocket', (socket) => sockets.push(socket.url()));

  await load();
  // WebKit reports it as a request when the worker reads a chosen file.
  const loading = requests
    .splice(0)
    .filter((request) => !isShellRequest(request, site) && !isOwnMemory(request.url()));
  const allowed = site.manifest.map((path) => site.tool + path);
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
 * On a published site with ads, Google asks for things from the page around the tool. There, only the
 * frame a request comes from tells them apart. In CI a stand-in is used, with addresses that are known.
 */
function isOfAds(request: Request): boolean {
  if (!config.flags.ads) return false;
  const own: readonly string[] = [config.origins.shell, toolOrigin];
  if (own.includes(new URL(request.url()).origin)) return false;
  for (let frame: Frame | null = request.frame(); frame; frame = frame.parentFrame()) {
    if (frame.url().startsWith(toolOrigin)) return false;
  }
  return true;
}

/**
 * Some security software rewrites unencrypted pages on their way to the browser. That happens on
 * the developer's own computer and says nothing about the tool. In CI nothing is ignored.
 */
export function isInjectedLocally(url: string): boolean {
  return !process.env.CI && new URL(url).hostname.endsWith('.kaspersky-labs.com');
}

/** Requests of the shell page itself. Anything the tool frame sends to the shell is not one. */
function isShellRequest(request: Request, { shell, tool }: typeof ownSite): boolean {
  if (new URL(request.url()).origin !== shell) return false;
  const referrer = request.headers().referer ?? '';
  return !referrer.startsWith(tool);
}
