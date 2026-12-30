/**
 * Writes ZIP files with the writer of the tool, for other programs to open: node make.ts <folder>
 * Then others.py opens them in Python, and 7z and the shell of Windows by hand (docs/tools/zip.md).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { writeZip } from '../../../packages/pdf-core/src/zip/write/index.ts';

const [folder = ''] = process.argv.slice(2);
if (folder === '') throw new Error('Name a folder');
mkdirSync(folder, { recursive: true });
const text = 'سطر من النص، and one of English.\n';
const files = [
  { name: 'letter.txt', of: text.repeat(2000) },
  { name: 'خطاب إلى المدير.txt', of: text.repeat(50) },
  { name: 'Prüfung é.bin', of: crypto.getRandomValues(new Uint8Array(40_000)) },
  { name: 'empty.txt', of: '' },
].map(({ name, of }) => ({
  name,
  file: new Blob([of]),
  modified: new Date(2026, 11, 30, 9, 41, 12),
}));
for (const kind of ['none', 'strong', 'weak'] as const) {
  const password = kind === 'none' ? undefined : { kind, text: 'Open-Sesame 7!' };
  const zip = await writeZip(files, { password });
  writeFileSync(path.join(folder, `${kind}.zip`), new Uint8Array(await zip.arrayBuffer()));
}
