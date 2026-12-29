import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { recognisedAs, sampleFor } from '../../../fixtures/text-layer.ts';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';

/**
 * Writes a layer into every file of a folder that has pages without text, and says how many came out, and
 * which did not. The words are made up: what counts here is that real files pass the check. Part 0 of 4
 * takes every fourth file. See docs/tools/text-layer.md, "Tried on public files".
 *
 *   node scripts/spikes/text-layer/public.ts <folder> [part] [of parts]
 */
const [folder = '', part = '0', parts = '1'] = process.argv.slice(2);
const files = readdirSync(folder, { recursive: true, encoding: 'utf8' })
  .filter((name) => name.toLowerCase().endsWith('.pdf'))
  .sort()
  .filter((_, at) => at % Number(parts) === Number(part));

const counts = new Map<string, number>();
const count = (what: string, more = 1) => counts.set(what, (counts.get(what) ?? 0) + more);
const engine = createMupdfEngine();
for (const name of files) {
  const bytes = readFileSync(path.join(folder, name));
  let id: number;
  try {
    id = engine.open(bytesSource(bytes));
  } catch {
    count('files that do not open');
    continue;
  }
  try {
    const states = engine.textOnPages(id);
    for (const state of states) count(`pages: ${state}`);
    // Few signs may be on it already, so that a layer has to pass beside them.
    const pages = states.flatMap((state, at) => (state === 'none' || state === 'few' ? [at] : []));
    if (pages.length === 0) continue;
    const sizes = engine.pageSizes(id);
    const recognised = pages.slice(0, 10).map((page) => {
      const [width, height] = sizes[page] ?? [1, 1];
      return sampleFor(page, width, height);
    });
    const result = engine.addTextLayer(id, recognisedAs(...recognised));
    count(`files: ${result.outcome}`);
    if (result.outcome === 'done') {
      count('pages with a new layer', result.pages.length);
      if (result.wasSigned) count('files that were signed');
    } else console.log(`${name}: ${JSON.stringify(result)}`);
  } catch (error) {
    count('files: error');
    console.log(`${name}: ${String(error)}`);
  } finally {
    engine.close(id);
  }
}
for (const [what, many] of [...counts].sort()) console.log(`${what}: ${String(many)}`);
