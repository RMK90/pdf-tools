import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { measurePages } from './measure.ts';

/** SPECS.md 4.3: JavaScript on a tool page before the engine loads. */
const LIMIT = 150 * 1024;

const site = fileURLToPath(new URL('../../apps/web/dist', import.meta.url));
const frame = fileURLToPath(new URL('../../apps/tool-frame/dist', import.meta.url));
const framePages = measurePages(frame);
const frameBytes = framePages.find(({ page }) => page === 'index.html')?.bytes ?? 0;

// A tool page also loads the script of the tool frame it embeds.
const sitePages = measurePages(site).map(({ page, bytes }) => {
  const hasTool = readFileSync(path.join(site, page), 'utf8').includes('<iframe');
  return { page, bytes: bytes + (hasTool ? frameBytes : 0) };
});
// The other pages of the tool origin show a tool alone.
const standalonePages = framePages.filter(({ page }) => page !== 'index.html');
const pages = [...sitePages, ...standalonePages];
const tooBig = pages.filter((page) => page.bytes > LIMIT);

for (const { page, bytes } of tooBig) {
  console.error(`${page}: ${String(bytes)} bytes of gzipped JavaScript, limit ${String(LIMIT)}`);
}
if (tooBig.length > 0) {
  process.exitCode = 1;
} else {
  const largest = Math.max(...pages.map((page) => page.bytes));
  console.log(
    `${String(pages.length)} pages within budget. Largest: ${String(largest)} of ${String(LIMIT)} bytes.`,
  );
}
