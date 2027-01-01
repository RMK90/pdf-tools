import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ourFonts, pictureOf } from '../builder/pages.ts';
import { formFile } from './form.ts';
import { forms } from './forms.ts';

/** Writes the made forms and a picture of each: node scripts/spikes/forms/make.ts <folder> */
const folder = process.argv[2];
if (folder === undefined) throw new Error('Name a folder');
mkdirSync(folder, { recursive: true });
const fonts = ourFonts();
for (const [name, { pages, rtl = false }] of Object.entries(forms)) {
  const file = formFile(pages, fonts, { rtl });
  writeFileSync(path.join(folder, `${name}.pdf`), file);
  writeFileSync(path.join(folder, `${name}.png`), pictureOf(file, 0));
  console.log(`${name}: ${String(pages[0]?.fields.length)} fields, ${String(Math.round(file.length / 1024))} KB`);
}
