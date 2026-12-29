import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { checkDocx, writeDocx } from '../../../packages/pdf-core/src/docx/index.ts';
import { blocksProblems, textOfBlock } from '../../../packages/reading/src/index.ts';
import { pageFrom, textOfPage } from './bridge.ts';
import { publicFiles, samples } from './files.ts';
import { partsOf } from './page.ts';
import { planPages } from './plan.ts';
import { tableSamples } from './tables/files.ts';

/**
 * The writer of the product and its check, on real pages, with what the prototype of S38 found on them:
 * the yardstick, the Arabic tables, and four pages of every public file, all pages of one file in one Word
 * file. Prints every page that the check names. Usage: node scripts/spikes/word/checked.ts [folder]
 */
const [results] = process.argv.slice(2);
const totals = { files: 0, pages: 0, named: 0, problems: 0, ownFaults: 0 };

async function run(set: string, name: string, file: string, wanted?: readonly number[]) {
  const document = mupdf.Document.openDocument(await readFile(file), 'application/pdf');
  const count = document.countPages();
  const four = Array.from({ length: 4 }, (_, at) => Math.floor(((at + 0.5) * count) / 4) + 1);
  const numbers = wanted ?? [...new Set(four)];
  const parts = numbers.map((number) => partsOf(document, number));
  const plans = planPages(parts);
  const pages = plans.flatMap((plan, at) => {
    const own = parts[at];
    return own === undefined ? [] : [pageFrom(plan, own, at)];
  });
  const blocks = { pages, pictures: new Map() };
  const problems = blocksProblems(blocks);
  const bytes = writeDocx(blocks);
  if (results !== undefined) {
    await mkdir(path.join(results, set), { recursive: true });
    await writeFile(path.join(results, set, `${name}.docx`), bytes);
  }
  const differs = checkDocx(
    bytes,
    parts.map((own, at) => ({ text: textOfPage(own), leftOut: pages[at]?.leftOut ?? [] })),
  );
  // Against the blocks that were given: what differs here is the fault of the writer or the check alone.
  const own = checkDocx(
    bytes,
    pages.map(({ sections }) => ({
      text: sections.flatMap((section) => section.blocks.map(textOfBlock)).join('\n'),
      leftOut: [],
    })),
  );
  totals.ownFaults += own.length;
  for (const fault of own) console.log(`OWN FAULT ${set} ${name.slice(0, 60)}:`, fault);
  totals.files++;
  totals.pages += numbers.length;
  totals.named += differs.length;
  totals.problems += problems.length;
  if (problems.length > 0) console.log(`${name.slice(0, 50)}: ${problems.slice(0, 3).join('; ')}`);
  for (const { page, missing, added, wrongNumbers } of differs)
    console.log(
      `${set} ${name.slice(0, 60)} page ${String(numbers[page])}, ${pages[page]?.source ?? ''}: missing ${String(missing)}, added ${String(added)}, wrong numbers ${String(wrongNumbers)}`,
    );
  document.destroy();
}

for (const { name, file, pages } of samples) await run('yardstick', name, file, pages);
for (const { name, file, pages } of tableSamples) await run('tables', name, file, pages);
for (const name of readdirSync(publicFiles).filter((own) => own.endsWith('.pdf')))
  await run('spread', name.replace(/\.pdf$/, ''), path.join(publicFiles, name));
console.log(totals);
