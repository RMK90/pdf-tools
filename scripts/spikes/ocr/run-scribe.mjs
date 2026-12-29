import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import scribe from 'scribe.js-ocr';
import { chosen, pictures, results, spike } from './pages.mjs';

/**
 * Reads the pictures with Scribe.js in Node, in its mode "quality": both models of Tesseract, compared.
 * "vanilla" is Tesseract as it is, inside of Scribe.js. None of the three starts with Arabic: its workers
 * always begin with both models, and the older one does not exist for Arabic.
 * Language data from this computer. It never tells which engine a word is from.
 *
 *   node scripts/spikes/ocr/run-scribe.mjs [--mode=quality|speed|vanilla] [--workers=3] [filters of pages.mjs]
 */
const asked = (name, otherwise) =>
  (process.argv.find((one) => one.startsWith(`--${name}=`)) ?? `=${otherwise}`).split('=')[1];
const mode = asked('mode', 'quality');
const folder = path.join(results, `scribe-${mode}`);
const data = path.join(spike, 'tessdata/scribe');
mkdirSync(folder, { recursive: true });
mkdirSync(data, { recursive: true });
const packages = path.join(import.meta.dirname, 'node_modules/@tesseract.js-data');
for (const lang of ['ara', 'eng', 'spa'])
  copyFileSync(
    path.join(packages, `${lang}/4.0.0/${lang}.traineddata.gz`),
    path.join(data, `${lang}.traineddata.gz`),
  );
// Tesseract unpacks its data into the folder it is started from.
process.chdir(data);
scribe.opt.langPath = data;
scribe.opt.workerN = Number(asked('workers', 3));

for (const { page, state, id } of chosen()) {
  const file = path.join(folder, `${id}.json`);
  if (existsSync(file)) continue;
  const name = `${id}.${state === 'clean' ? 'png' : 'jpg'}`;
  const doc = await scribe.openDocument([path.join(pictures, name)]);
  try {
    await doc.recognize({
      langs: [page.lang],
      ...(mode === 'vanilla' ? { vanillaMode: true } : { mode }),
    });
    writeFileSync(file, JSON.stringify({ text: await doc.exportData('txt') }));
  } catch (error) {
    // Kept too: that it gives nothing is a result.
    console.log(id, 'failed:', error.message);
    writeFileSync(file, JSON.stringify({ text: '', error: error.message }));
  }
  await doc.close();
}
await scribe.terminate();
