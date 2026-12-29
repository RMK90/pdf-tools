import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { files } from './paths.mjs';

/** Writes the fonts inside ZetaOffice's data file as files of their own, for the other engines. */
const data = readFileSync(path.join(files, 'zeta', 'soffice.data'));
const { files: list } = JSON.parse(
  readFileSync(path.join(files, 'zeta', 'soffice.data.js.metadata'), 'utf8'),
);
const folder = '/instdir/share/fonts/truetype/';
mkdirSync(path.join(files, 'fonts'), { recursive: true });
let count = 0;
let size = 0;
for (const { filename, start, end } of list) {
  if (!filename.startsWith(folder) || !/\.(ttf|otf)$/.test(filename)) continue;
  writeFileSync(path.join(files, 'fonts', path.basename(filename)), data.subarray(start, end));
  count += 1;
  size += end - start;
}
console.log(`${count} fonts, ${size} bytes`);
