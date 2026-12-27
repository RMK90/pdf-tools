import { writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { parseFrameMessage } from '@pdf-tools/frame-protocol';
import {
  chooseFiles,
  controls,
  download,
  draw,
  manifest,
  merge,
  openTool,
  pdfFile,
  resultLink,
  toolOrigin,
} from './frame.ts';
import { config } from './site.ts';
import { press } from './pages-ui.ts';

/**
 * A script on the shell page, such as an advert, tries to reach the user's document.
 * The attacks run in the page itself and get every help short of running in the frame.
 */

const SECRET = 'secret-contract';
const files = () => [pdfFile(`${SECRET}-1.pdf`, 2), pdfFile(`${SECRET}-2.pdf`, 1)];

interface Seen {
  events: string[];
  messages: unknown[];
}
type HostileWindow = typeof globalThis & { seen: Seen };

/** Adds a real script element to the shell page, as a third-party tag would be. */
async function injectListeners(page: Page): Promise<void> {
  await page.addScriptTag({
    content: `
      window.seen = { events: [], messages: [] };
      for (const type of ['input', 'change', 'dragenter', 'dragover', 'drop', 'paste', 'copy',
        'beforeinput', 'keydown', 'pointerdown', 'click', 'submit', 'cancel']) {
        for (const target of [window, document, document.querySelector('#tool-frame iframe')]) {
          target.addEventListener(type, () => window.seen.events.push(type), true);
        }
      }
      window.addEventListener('message', (event) => {
        // Only what the tool says. Ads around it have frames that talk too.
        const tool = document.querySelector('#tool-frame iframe').contentWindow;
        if (event.source === tool) window.seen.messages.push(event.data);
      }, true);
    `,
  });
}

/**
 * The policy of the shell page would stop most of these attacks before they start. It must not be
 * what protects the document, since an ad provider would be allowed by it. So it is taken away here.
 */
test.beforeEach(async ({ page }) => {
  await page.route(
    (url) => url.origin === config.origins.shell,
    async (route) => {
      // The test server leaves it out when asked. Chromium would not let a page served by the test
      // itself load the tool from this computer, so only a published site is changed in the browser.
      if (config.siteEnv === 'development') {
        await route.continue({ headers: { ...route.request().headers(), 'x-omit-policy': '1' } });
        return;
      }
      // Firefox offers zstd, which the test's own client cannot decode before handing the page back.
      const headers = { ...route.request().headers(), 'accept-encoding': 'br, gzip' };
      const response = await route.fetch({ headers });
      const served = { ...response.headers() };
      delete served['content-security-policy'];
      await route.fulfill({ response, headers: served });
    },
  );
});

const seen = (page: Page) => page.evaluate(() => (globalThis as HostileWindow).seen);

/**
 * Runs an attack in the page and reports the name of the error it ends in. The attack can use
 * "frame", the iframe element, and "other", its window.
 */
const attempt = (page: Page, attack: string) =>
  page.evaluate(`(async () => {
    const frame = document.querySelector('#tool-frame iframe');
    const other = frame.contentWindow;
    try {
      return 'reached: ' + String(${attack});
    } catch (error) {
      return error instanceof Error || error instanceof DOMException ? error.name : 'unknown';
    }
  })()`);

// On a real network, a rerouted request can still be under way when a test ends.
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));

test('the shell cannot read the document of the frame @cross', async ({ page }) => {
  const frame = await openTool(page);
  await chooseFiles(frame, files());
  // A page preview, to have a canvas worth stealing.
  await frame.evaluate(() => {
    const canvas = document.body.appendChild(document.createElement('canvas'));
    canvas.getContext('2d')?.fillRect(0, 0, 10, 10);
  });

  expect(await attempt(page, 'frame.contentDocument')).toBe('reached: null');
  for (const attack of [
    'other.document',
    'other.document.body.innerHTML',
    'other.document.querySelector("canvas").toDataURL()',
    'other.document.querySelector("input").files[0].name',
    'other.eval("1")',
    'other.mountMerge',
    'other.location.href',
    'window.frames[0].document',
    // Both sides would have to agree to this one. The tool never does.
    '(document.domain = location.hostname, other.document)',
  ]) {
    expect(await attempt(page, attack), attack).toBe('SecurityError');
  }
  expect(
    await attempt(page, 'document.createElement("canvas").getContext("2d").drawImage(frame, 0, 0)'),
  ).toBe('TypeError');
});

test('the shell does not notice files being picked, dropped or pasted @cross', async ({
  page,
  browserName,
}, testInfo) => {
  const frame = await openTool(page);
  await injectListeners(page);

  await chooseFiles(frame, files());
  for (const type of ['dragenter', 'dragover', 'drop', 'paste']) {
    await frame.evaluate((name) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(['x'], 'secret-contract.pdf', { type: 'application/pdf' }));
      const options = { bubbles: true, cancelable: true, composed: true };
      const event =
        name === 'paste'
          ? Object.defineProperty(new ClipboardEvent(name, options), 'clipboardData', {
              value: transfer,
            })
          : new DragEvent(name, { ...options, dataTransfer: transfer });
      document.querySelector('input')?.dispatchEvent(event);
    }, type);
  }
  await expect(controls(frame, 'en').rows).toHaveCount(4);
  expect((await seen(page)).events).toEqual([]);

  // Chromium can also be driven to drop a real file, through the browser's own hit testing.
  if (browserName === 'chromium') {
    const path = testInfo.outputPath('secret-contract-real.pdf');
    writeFileSync(path, pdfFile('x', 1).buffer);
    // The browser gives a file dropped on a frame that is not drawn yet to the page around it.
    await draw(controls(frame, 'en').rows.first());
    const box = await controls(frame, 'en').rows.first().boundingBox();
    const cdp = await page.context().newCDPSession(page);
    const point = { x: (box?.x ?? 0) + 10, y: (box?.y ?? 0) + 10 };
    const data = { items: [], files: [path], dragOperationsMask: 1 };
    for (const type of ['dragEnter', 'dragOver', 'drop'] as const) {
      await cdp.send('Input.dispatchDragEvent', { type, ...point, data });
    }
    await expect(controls(frame, 'en').names.last()).toHaveText('secret-contract-real.pdf');
    expect((await seen(page)).events).toEqual([]);
  }
});

test('the shell cannot read or revoke the result, even with its exact address @cross', async ({
  page,
}) => {
  const frame = await openTool(page);
  await chooseFiles(frame, files());
  await merge(frame);
  const url = (await resultLink(frame).getAttribute('href')) ?? '';
  expect(url).toMatch(new RegExp(`^blob:${toolOrigin}/`));
  const address = JSON.stringify(url);

  // Browsers name this failure differently, but in all of them no byte is read.
  for (const attack of [
    `await (await fetch(${address})).text()`,
    `(await import(${address})).default`,
    `await new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.onload = () => resolve(request.responseText);
      request.onerror = reject;
      request.open('GET', ${address});
      request.send();
    })`,
    `await new Promise((resolve, reject) => {
      const worker = new Worker(${address});
      worker.onmessage = resolve;
      worker.onerror = reject;
    })`,
    `await new Promise((resolve, reject) => {
      const copy = document.body.appendChild(document.createElement('iframe'));
      copy.src = ${address};
      setTimeout(() => {
        const inside = copy.contentDocument;
        if (inside === null || inside.URL === 'about:blank') reject(new Error());
        else resolve(inside.URL);
      }, 1000);
    })`,
  ]) {
    expect(await attempt(page, attack), attack).not.toContain('reached');
  }

  expect(await attempt(page, `URL.revokeObjectURL(${address})`)).toBe('reached: undefined');
  const saved = await download(page, frame);
  expect(saved.subarray(0, 5).toString()).toBe('%PDF-');
});

test('the shell cannot read the storage of the frame @cross', async ({ page }, testInfo) => {
  const frame = await openTool(page);
  const written = await frame.evaluate(async (secret) => {
    const stores: Record<string, () => unknown> = {
      localStorage: () => {
        localStorage.setItem(secret, secret);
      },
      sessionStorage: () => {
        sessionStorage.setItem(secret, secret);
      },
      cache: () => caches.open(secret),
      indexedDB: () =>
        new Promise((resolve, reject) => {
          const request = indexedDB.open(secret);
          request.onsuccess = resolve;
          request.onerror = reject;
        }),
      fileSystem: async () => {
        const folder = await navigator.storage.getDirectory();
        await folder.getFileHandle(secret, { create: true });
      },
    };
    const done: string[] = [];
    for (const [name, write] of Object.entries(stores)) {
      try {
        await write();
        done.push(name);
      } catch {
        // Reported by its absence.
      }
    }
    return done;
  }, SECRET);
  testInfo.annotations.push({ type: 'stores written by the frame', description: written.join() });
  expect(written).toEqual(
    expect.arrayContaining(['localStorage', 'sessionStorage', 'cache', 'indexedDB']),
  );

  const found = await page.evaluate(async () => {
    const names = [...Object.keys(localStorage), ...Object.keys(sessionStorage), document.cookie];
    names.push(...(await caches.keys()));
    names.push(...(await indexedDB.databases()).map((database) => database.name ?? ''));
    try {
      const folder = (await navigator.storage.getDirectory()) as FileSystemDirectoryHandle & {
        keys(): AsyncIterable<string>;
      };
      for await (const name of folder.keys()) names.push(name);
    } catch {
      // Not available in this browser, so there is nothing to find.
    }
    return names.join();
  });
  expect(found).not.toContain(SECRET);

  for (const store of ['localStorage', 'sessionStorage', 'indexedDB', 'caches']) {
    expect(await attempt(page, `other.${store}`), store).toBe('SecurityError');
  }
  // Cookies ignore the port and can span subdomains, so the tool must never set one.
  expect(await frame.evaluate(() => document.cookie)).toBe('');
});

test('the shell cannot load files of the tool origin @cross', async ({ page }) => {
  const frame = await openTool(page);
  await chooseFiles(frame, files());
  // The timing API does not list what the frame loaded.
  const entries = await page.evaluate(() =>
    performance.getEntriesByType('resource').map((entry) => entry.name),
  );
  expect(entries.filter((name) => name.startsWith(`${toolOrigin}/assets/`))).toEqual([]);

  for (const path of manifest) {
    const address = JSON.stringify(toolOrigin + path);
    expect(await attempt(page, `await (await fetch(${address})).text()`), path).toBe('TypeError');
    expect(await attempt(page, `new Worker(${address})`), path).not.toBe('reached: undefined');
  }
  for (const path of manifest.filter((name) => name.startsWith('/assets/'))) {
    const address = JSON.stringify(toolOrigin + path);
    expect(await attempt(page, `(await fetch(${address}, { mode: 'no-cors' })).type`), path).toBe(
      'TypeError',
    );
    const loaded = page.evaluate(
      (src) =>
        new Promise((resolve) => {
          const script = document.createElement('script');
          script.onload = () => {
            resolve('loaded');
          };
          script.onerror = () => {
            resolve('refused');
          };
          script.src = src;
          document.head.append(script);
        }),
      toolOrigin + path,
    );
    expect(await loaded, path).toBe('refused');
  }
  // The page itself has no resource policy, but its content stays unreadable.
  expect(
    await attempt(page, `await (await fetch('${toolOrigin}/', { mode: 'no-cors' })).text()`),
  ).toBe('reached: ');
});

test('messages from the frame carry nothing about the documents @cross', async ({ page }) => {
  const frame = await openTool(page);
  await injectListeners(page);
  await chooseFiles(frame, files());
  await merge(frame);
  await download(page, frame);
  const broken = { ...pdfFile(`${SECRET}.pdf`, 1), buffer: Buffer.from(SECRET) };
  await press(controls(frame, 'en').change);
  await chooseFiles(frame, [broken]);
  await expect(page.locator('#tool-frame iframe')).toHaveAttribute('data-status', 'error');

  const { messages } = await seen(page);
  for (const message of messages) expect(parseFrameMessage(message)).toEqual(message);
  expect(JSON.stringify(messages)).not.toContain(SECRET);
  expect(messages.filter((message) => parseFrameMessage(message)?.type === 'status')).toEqual([
    { type: 'status', status: 'working' },
    { type: 'status', status: 'done' },
    { type: 'status', status: 'idle' },
    { type: 'status', status: 'error', code: 'unsupported-file' },
  ]);
});

test('messages from the shell cannot reset or steer a tool in use @cross', async ({ page }) => {
  const frame = await openTool(page);
  await chooseFiles(frame, files());
  await page.evaluate((origin) => {
    const other = document.querySelector<HTMLIFrameElement>('#tool-frame iframe')?.contentWindow;
    for (const message of [
      { type: 'init', locale: 'ar', tool: 'merge' },
      { type: 'export', to: 'https://evil.example' },
      { type: 'init', locale: '<img src=x>', tool: 'merge' },
      'files',
      null,
    ]) {
      other?.postMessage(message, origin);
    }
  }, toolOrigin);
  await merge(frame);
  await expect(frame.locator('html')).toHaveAttribute('lang', 'en');
  await press(controls(frame, 'en').change);
  await expect(controls(frame, 'en').rows).toHaveCount(2);
});

test('the policy blocks a third-party script inside the frame @cross @smoke', async ({ page }) => {
  let requested = false;
  await page.context().route('https://ads.example/**', async (route) => {
    requested = true;
    await route.fulfill({ contentType: 'text/javascript', body: 'window.hijacked = true;' });
  });
  const frame = await openTool(page);
  const result = await frame.evaluate(
    () =>
      new Promise((resolve) => {
        document.addEventListener('securitypolicyviolation', (event) => {
          resolve([event.effectiveDirective, event.blockedURI, 'hijacked' in window]);
        });
        const script = document.createElement('script');
        script.src = 'https://ads.example/tag.js';
        script.onload = () => {
          resolve('loaded');
        };
        document.head.append(script);
      }),
  );
  expect(result).toEqual([
    'script-src-elem',
    expect.stringMatching(/^https:\/\/ads\.example/),
    false,
  ]);
  expect(requested).toBe(false);
});

test('no other site can embed the tool @cross @smoke', async ({ page }) => {
  await page.route('http://other.example/', (route) =>
    route.fulfill({ contentType: 'text/html', body: `<iframe src="${toolOrigin}/"></iframe>` }),
  );
  // A refused document is never parsed, so it does not ask for its script.
  const requested: string[] = [];
  page.on('request', (request) => requested.push(request.url()));
  await page.goto('http://other.example/');
  expect(requested).toContain(`${toolOrigin}/`);
  expect(requested.filter((url) => url.includes('/assets/'))).toEqual([]);
});

test('the tool origin sends its headers @cross @smoke', async ({ request }) => {
  const document = (await request.get(`${toolOrigin}/`)).headers();
  expect(document['content-security-policy']).toContain("default-src 'none'");
  expect(document).toMatchObject({
    'origin-agent-cluster': '?1',
    'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff',
  });
  const script = manifest.find((path) => path.endsWith('.js')) ?? '';
  const asset = (await request.get(toolOrigin + script)).headers();
  expect(asset['cross-origin-resource-policy']).toBe('same-origin');
  expect(asset['content-security-policy']).toBe(document['content-security-policy']);
});
