import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { loadFonts } from '../../../packages/pdf-core/src/text/fonts.ts';
import { setByBlocks } from './by-blocks.ts';
import { pictureOf, writePages } from './pages.ts';
import { readBack } from './read-back.ts';
import { invoiceArabic, letterArabic } from './samples.ts';

/**
 * Arabic documents in another pair of fonts, and whether our reader gets every word back. The engine keeps
 * a font by its name, so one pair for each run:
 * node scripts/spikes/builder/pair.ts amiri noto-serif <picture.png>
 */
const [arabic, latin, picture] = process.argv.slice(2);
if (arabic === undefined || latin === undefined || picture === undefined)
  throw new Error('Name an Arabic font, a Latin one and a picture');

const fileOf = (name: string, style: string) => {
  const folder = path.join(import.meta.dirname, 'node_modules/@expo-google-fonts', name, style);
  const [file] = readdirSync(folder).filter((one) => one.endsWith('.ttf'));
  if (file === undefined) throw new Error(`No font in ${folder}`);
  return readFileSync(path.join(folder, file));
};
const fonts = loadFonts(() => ({
  arabic: fileOf(arabic, '400Regular'),
  latin: fileOf(latin, '400Regular'),
  arabicBold: fileOf(arabic, '700Bold'),
  latinBold: fileOf(latin, '700Bold'),
}));

for (const sample of [letterArabic(3), invoiceArabic(6)]) {
  const file = writePages(setByBlocks(sample, fonts), fonts);
  const { words, missing } = readBack(file, sample);
  if (sample.rows === undefined) writeFileSync(picture, pictureOf(file, 0));
  console.log(
    `${arabic}, ${latin}, ${sample.name}: ${String(file.length)} bytes, ${String(words.length - missing.length)} of ${String(words.length)} words, not: ${[...new Set(missing)].slice(0, 8).join(' ')}`,
  );
}
