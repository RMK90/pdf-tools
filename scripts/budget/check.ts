import { fileURLToPath } from 'node:url';
import { measurePages } from './measure.ts';

/** SPECS.md 4.3: JavaScript on a tool page before the engine loads. */
const LIMIT = 150 * 1024;

const pages = measurePages(fileURLToPath(new URL('../../apps/web/dist', import.meta.url)));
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
