import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as mupdf from 'mupdf';
import type { Section } from './blocks.ts';
import { writeDocx } from './docx-write.ts';
import { samples, spikeFiles } from './files.ts';
import { partsOf } from './page.ts';
import { planPages } from './plan.ts';

/**
 * Our own .docx for every file of the yardstick, twice: from the tags of the file where it has them, and
 * from the places of the letters alone. With a name, it prints the blocks of that file too.
 * Usage: node scripts/spikes/word/convert.ts [name]
 */
const [only] = process.argv.slice(2);
for (const [folder, use] of [
  ['ours-tags', 'tags first'],
  ['ours-places', 'places'],
] as const) {
  await mkdir(path.join(spikeFiles, 'out', folder), { recursive: true });
  for (const { name, file, pages } of samples) {
    if (only !== undefined && name !== only) continue;
    const document = mupdf.Document.openDocument(await readFile(file), 'application/pdf');
    const plans = planPages(
      pages.map((page) => partsOf(document, page)),
      use,
    );
    const sections = plans.flatMap((plan, page) =>
      plan.sections.map((section, at): Section => ({
        ...section,
        startsPage: page > 0 && at === 0,
      })),
    );
    await writeFile(path.join(spikeFiles, 'out', folder, `${name}.docx`), writeDocx(sections));
    const from = plans
      .map(
        (plan) => `${plan.from}, columns ${plan.sections.map(({ columns }) => columns).join('+')}`,
      )
      .join('; ');
    console.log(`${folder} ${name}: ${from}, ${String(plans[0]?.left)} letters of furniture`);
    if (only === undefined) continue;
    for (const block of plans.flatMap(({ blocks }) => blocks)) {
      const text =
        block.kind === 'table'
          ? `\n${block.rows.map((cells) => `    ${cells.join(' | ')}`).join('\n')}`
          : block.runs.map((run) => (run.isBold === true ? `*${run.text}*` : run.text)).join('');
      const more =
        block.kind === 'heading' ? block.level : block.kind === 'item' ? block.label : '';
      console.log(`  ${block.isRtl ? 'R' : 'L'} ${block.kind} ${String(more)}: ${text}`);
    }
  }
}
