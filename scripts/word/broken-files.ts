import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { writeDocx } from '../../packages/pdf-core/src/docx/index.ts';
import { documentOf, makerOf, pageOf } from '../../packages/pdf-core/src/docx/made.ts';

/**
 * Word files that are broken on purpose, to see that `open-in-word.ps1` notices what Word says (S41).
 * `whole` is the same file unbroken. Usage: node scripts/word/broken-files.ts <folder>
 */
const [folder] = process.argv.slice(2);
if (folder === undefined) throw new Error('see the usage above');
const { says, title, section } = makerOf('ltr');
const parts = unzipSync(
  writeDocx(documentOf([pageOf(0, [section(1, title(1, 'A title'), says('A sentence.'))])])),
);
const page = 'word/document.xml';
const change = (how: (xml: string) => string) => ({
  ...parts,
  [page]: strToU8(how(strFromU8(parts[page] ?? new Uint8Array()))),
});
const without = (name: string) =>
  Object.fromEntries(Object.entries(parts).filter(([own]) => own !== name));
const files = {
  whole: parts,
  'cut-off': change((xml) => xml.slice(0, xml.length / 2)),
  'cell-without-paragraph': change((xml) =>
    xml.replace('<w:sectPr>', '<w:tbl><w:tr><w:tc></w:tc></w:tr></w:tbl><w:sectPr>'),
  ),
  'picture-that-is-missing': change((xml) =>
    xml.replace(
      '<w:sectPr>',
      '<w:p><w:hyperlink r:id="none"><w:r><w:t>x</w:t></w:r></w:hyperlink></w:p><w:sectPr>',
    ),
  ),
  'no-document': without(page),
};
mkdirSync(folder, { recursive: true });
for (const [name, own] of Object.entries(files))
  writeFileSync(path.join(folder, `${name}.docx`), zipSync(own));
