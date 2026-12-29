import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  arabicDocument,
  englishDocument,
  mixedDocument,
} from '../../../packages/pdf-core/src/docx/made.ts';
import { writeDocx } from '../../../packages/pdf-core/src/docx/index.ts';
import type { DocumentBlocks } from '../../../packages/reading/src/index.ts';

/**
 * Word files of the three documents that were written by hand, to open and look at (S39).
 * Usage: node scripts/spikes/word/write.ts <folder for the results>
 */
const [results] = process.argv.slice(2);
if (results === undefined) throw new Error('see the usage above');
await mkdir(results, { recursive: true });
const documents: Readonly<Record<string, DocumentBlocks>> = {
  'made-arabic': arabicDocument,
  'made-english': englishDocument,
  'made-mixed': mixedDocument,
};
for (const [name, document] of Object.entries(documents)) {
  const bytes = writeDocx(document);
  await writeFile(path.join(results, `${name}.docx`), bytes);
  console.log(`${name}: ${String(bytes.length)} bytes`);
}
