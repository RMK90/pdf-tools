import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { typedPdf } from '../../../fixtures/everyday.ts';
import { nodeEngine } from '../../../packages/golden/src/node.ts';
import { publicFiles } from './files.ts';

/**
 * How long the reader of the product takes, in Node: the blocks of a file, the same with the layout, and its
 * text as "pdf-to-text" reads it. Run it alone, with nothing else at work: about two minutes.
 *
 *   node scripts/spikes/word/time-blocks.ts
 *
 * Needs the public files. PDF_TOOLS_FILES names another folder that has them.
 */
const file = (part: string) => {
  const name = readdirSync(publicFiles).find((own) => own.includes(part) && own.endsWith('.pdf'));
  if (name === undefined) throw new Error(`No public file like ${part}`);
  return readFileSync(path.join(publicFiles, name));
};
const files: readonly (readonly [name: string, bytes: () => Uint8Array<ArrayBuffer>])[] = [
  ['30 pages with tags (gao)', () => new Uint8Array(file('gao-23-105562'))],
  ['240 Arabic pages (cb4474ar)', () => new Uint8Array(file('cb4474ar'))],
  ['142 pages in 3 columns (p17)', () => new Uint8Array(file('irs-pdf-p17'))],
  ['354 pages without tags (ukpga 2018)', () => new Uint8Array(file('ukpga-2018'))],
  ['300 typed pages', () => typedPdf(300)],
];
/** The first file once more, before it counts: the code has to become warm. */
const [first] = files;
console.log(
  'milliseconds a page | text | blocks | blocks with the layout | all blocks, in seconds | with the layout',
);
for (const [at, [name, make]] of [...(first === undefined ? [] : [first]), ...files].entries()) {
  const engine = nodeEngine();
  const id = await engine.open(new Blob([make()]));
  const pages = await engine.pageCount(id);
  const start = performance.now();
  await engine.readText(id);
  const between = performance.now();
  await engine.documentBlocks(id);
  const end = performance.now();
  await engine.documentBlocks(id, true);
  const withLayout = performance.now() - end;
  await engine.closeAll();
  if (at === 0) continue;
  const own = [between - start, end - between, withLayout];
  const [, blocks = 0] = own;
  console.log(
    [
      name,
      ...own.map((time) => (time / pages).toFixed(1)),
      ...[blocks, withLayout].map((time) => (time / 1000).toFixed(1)),
    ].join(' | '),
  );
}
