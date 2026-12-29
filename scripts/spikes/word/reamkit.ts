import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as mupdf from 'mupdf';
import { samples } from './files.ts';
import { tableSamples } from './tables/files.ts';

/**
 * What Reamkit 1.40.1 (MIT) makes of the yardstick (S39): PDF to .docx, once with the tags of the file and
 * once without. Its pages are cut out first, since it always converts a whole file. It is no package of
 * this repository: install it elsewhere, with "npm install --ignore-scripts reamkit@1.40.1".
 * Usage: node scripts/spikes/word/reamkit.ts <folder with node_modules> <folder for the results>
 */
interface Ream {
  readonly losses: readonly { feature: string }[];
  convertWithReport(target: 'docx'): Promise<{ bytes: Uint8Array; losses: { feature: string }[] }>;
}
const [installed, results] = process.argv.slice(2);
if (installed === undefined || results === undefined) throw new Error('see the usage above');
const module = path.join(installed, 'node_modules/reamkit/dist/esm/index.js');
const { Ream } = (await import(pathToFileURL(module).href)) as {
  Ream: { parse(bytes: Uint8Array): Ream };
};
// It would fetch fonts by itself. Nothing may be asked for here.
globalThis.fetch = () => Promise.reject(new Error('no network'));

/** Takes tags of other pages out. Says whether anything is left of this one. */
function prune(tag: mupdf.PDFObject, kept: ReadonlySet<number>, from?: number): boolean {
  if (tag.isNumber()) return from !== undefined && kept.has(from);
  if (tag.isArray()) {
    for (let at = tag.length - 1; at >= 0; at--)
      if (!prune(tag.get(at), kept, from)) tag.delete(at);
    return tag.length > 0;
  }
  if (!tag.isDictionary()) return false;
  const page = tag.get('Pg');
  const own = page.isIndirect() ? page.asIndirect() : from;
  if (tag.get('MCID').isNumber() || !tag.get('Obj').isNull())
    return own !== undefined && kept.has(own);
  return prune(tag.get('K'), kept, own);
}

/** Only these pages, with everything they inherit, and with their tags or with none. */
function cut(bytes: Uint8Array, pages: readonly number[], keepsTags: boolean): Uint8Array {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (document === null) throw new Error('not a PDF');
  const root = document.getTrailer().get('Root');
  const kids = document.newArray();
  const tree = document.addObject(document.newDictionary());
  for (const number of pages) {
    const page = document.findPage(number - 1);
    for (const key of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) {
      const value = page.getInheritable(key);
      if (!value.isNull()) page.put(key, value);
    }
    page.put('Parent', tree);
    kids.push(page);
  }
  tree.put('Type', document.newName('Pages'));
  tree.put('Kids', kids);
  tree.put('Count', pages.length);
  root.put('Pages', tree);
  for (const key of ['Outlines', 'Names', 'Dests', 'PageLabels', 'OpenAction']) root.delete(key);
  const kept = new Set(pages.map((_, at) => kids.get(at).asIndirect()));
  if (keepsTags) prune(root.get('StructTreeRoot', 'K'), kept);
  else for (const key of ['StructTreeRoot', 'MarkInfo']) root.delete(key);
  return document.saveToBuffer('garbage=1,compress').asUint8Array().slice();
}

for (const [folder, keepsTags] of [
  ['reamkit-tags', true],
  ['reamkit-places', false],
] as const) {
  await mkdir(path.join(results, folder), { recursive: true });
  for (const { name, file, pages } of [...samples, ...tableSamples]) {
    const own = cut(await readFile(file), pages, keepsTags);
    const { bytes, losses } = await Ream.parse(own).convertWithReport('docx');
    await writeFile(path.join(results, folder, `${name}.docx`), bytes);
    const said = [...new Set(losses.map(({ feature }) => feature))].join(', ');
    console.log(`${folder} ${name}: ${String(bytes.length)} bytes; ${said}`);
  }
}
