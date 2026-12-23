import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { delimiterOf } from '../corpus/csv.ts';
import { documents, truthOf } from './documents.ts';
import { drawDocument } from './draw.ts';
import { openFolder } from './folder.ts';
import { formatRecord, parseRecord, planRecord } from './record.ts';

/**
 * Makes the files of the competitor test and the sheet to fill in. It contacts no site: the owner
 * uploads and downloads by hand, see docs/COMPETITOR_TEST.md.
 */
const folder = openFolder();
mkdirSync(folder.inputs, { recursive: true });
for (const document of documents) {
  writeFileSync(path.join(folder.inputs, `${document.id}.pdf`), drawDocument(document));
  writeFileSync(path.join(folder.inputs, `${document.id}.txt`), `${truthOf(document)}\n`);
}

if (!existsSync(folder.sites)) {
  copyFileSync(path.join(import.meta.dirname, 'sites.json'), folder.sites);
}
// They become names of folders.
const siteName = z
  .string()
  .regex(/^[^\\/:*?"<>|]*[^\\/:*?"<>|. ]$/, 'has a sign that no folder can have');
const sites = z
  .array(siteName)
  .min(1)
  .parse(JSON.parse(readFileSync(folder.sites, 'utf8')));

const existing = existsSync(folder.record) ? readFileSync(folder.record, 'utf8') : undefined;
const rows = planRecord(
  sites,
  folder.isQuick ? 'quick' : 'full',
  existing === undefined ? [] : parseRecord(existing),
);
writeFileSync(
  folder.record,
  formatRecord(rows, existing === undefined ? ',' : delimiterOf(existing)),
);
for (const { site, task } of rows) mkdirSync(folder.results(site, task), { recursive: true });

console.log(
  `Made ${String(documents.length)} files and a sheet with ${String(rows.length)} rows in ${folder.root}`,
);
if (folder.isQuick) {
  const quick = documents.filter(({ isQuick }) => isQuick).map(({ id }) => id);
  console.log(`For the quick round, use only these files: ${quick.join(', ')}`);
}
console.log('What to do next is in docs/COMPETITOR_TEST.md');
