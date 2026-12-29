import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium, type Browser } from '@playwright/test';
import * as mupdf from 'mupdf';
import { wordsOf } from '../../../packages/pdf-core/src/text/words.ts';

/** The three readers of docs/studies/arabic-text.md, each asked for the text of files of one page. */
export const readers = ['Chrome', 'Firefox', 'pdf-to-text'] as const;
export type Texts = Readonly<Record<(typeof readers)[number], string>>;

/** Runs in the page: the viewer answers messages of the page around it. */
const ASK = `new Promise((resolve) => {
  const viewer = document.querySelector('embed');
  let last = '(no answer)';
  addEventListener('message', ({ data }) => {
    if (data.type !== 'getSelectedTextReply') return;
    // Two answers alike: the file is there, and all of it selected.
    if (data.selectedText !== '' && data.selectedText === last) resolve(last);
    last = data.selectedText;
  });
  const ask = () => {
    viewer.postMessage({ type: 'selectAll' });
    viewer.postMessage({ type: 'getSelectedText' });
  };
  setInterval(ask, 400);
  setTimeout(() => resolve(last), 8000);
})`;

/** What the viewer of Chrome gives for "select all" and "copy". */
async function inChrome(browser: Browser, bytes: Uint8Array): Promise<string> {
  const server = createServer((request, response) => {
    const isPdf = request.url === '/a.pdf';
    response.setHeader('content-type', isPdf ? 'application/pdf' : 'text/html');
    response.end(
      isPdf ? bytes : '<embed src="/a.pdf" type="application/pdf" width="900" height="700">',
    );
  }).listen(0);
  const page = await browser.newPage();
  try {
    await page.goto(`http://localhost:${String((server.address() as AddressInfo).port)}/`);
    await page.waitForTimeout(1500);
    return await page.evaluate<string>(ASK);
  } finally {
    await page.close();
    server.close();
  }
}

function inFirefox(files: readonly Uint8Array[]): string[] {
  const folder = mkdtempSync(path.join(tmpdir(), 'arabic-'));
  try {
    const paths = files.map((bytes, at) => {
      const file = path.join(folder, `${String(at)}.pdf`);
      writeFileSync(file, bytes);
      return file;
    });
    const script = path.join(import.meta.dirname, 'firefox.mjs');
    const output = execFileSync(process.execPath, [script, ...paths], {
      encoding: 'utf8',
      maxBuffer: 2 ** 28,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return JSON.parse(output.trim().split('\n').at(-1) ?? '[]') as string[];
  } finally {
    rmSync(folder, { recursive: true });
  }
}

/** What our own tool finds. */
export function inOurs(bytes: Uint8Array): string {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  try {
    const [words = []] = wordsOf(document, () => undefined);
    return words.map(({ text, startsLine }) => `${startsLine ? '\n' : ' '}${text}`).join('');
  } finally {
    document.destroy();
  }
}

/** The text of each file in each reader. Pages of the browser are open four at a time. */
export async function textsOf(files: readonly Uint8Array[]): Promise<Texts[]> {
  const fromFirefox = inFirefox(files);
  const fromChrome: string[] = [];
  const browser = await chromium.launch({ channel: 'chromium' });
  try {
    const queue = [...files.entries()];
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let next = queue.shift(); next !== undefined; next = queue.shift())
          fromChrome[next[0]] = await inChrome(browser, next[1]);
      }),
    );
  } finally {
    await browser.close();
  }
  return files.map((bytes, at) => ({
    Chrome: fromChrome[at] ?? '',
    Firefox: fromFirefox[at] ?? '',
    'pdf-to-text': inOurs(bytes),
  }));
}
