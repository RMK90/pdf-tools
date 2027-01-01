import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync } from 'node:zlib';
import { cutFont } from './cut.ts';

/**
 * Makes the fonts that a changed line can be set in (docs/tools/edit-pdf-line.md):
 *
 *   node scripts/fonts/line-fonts.ts
 *
 * They are cut down from Carlito and Gelasio, and have other names, since "Carlito" is a reserved one. The
 * files are in the repository, and a test makes them again and compares.
 */
const core = new URL('../../packages/pdf-core/', import.meta.url);
const { resolve } = createRequire(new URL('package.json', core));
const folder = fileURLToPath(new URL('src/lines/fonts/', core));

const range = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, by) => first + by);
/** Latin letters of Europe, Greek and Cyrillic, and the signs that letters and invoices have. */
export const LETTERS: readonly number[] = [
  ...range(0x20, 0x7e),
  ...range(0xa0, 0x17f),
  ...[0x192, 0x1a0, 0x1a1, 0x1af, 0x1b0, 0x259, 0x18f],
  ...range(0x218, 0x21b),
  ...range(0x384, 0x3ce),
  ...range(0x400, 0x45f),
  ...[0x490, 0x491, 0x1e9e, 0x1ef2, 0x1ef3],
  ...range(0x1e80, 0x1e85),
  ...range(0x2010, 0x2015),
  ...range(0x2018, 0x201e),
  ...[0x2020, 0x2021, 0x2022, 0x2026, 0x2030, 0x2032, 0x2033, 0x2039, 0x203a, 0x2044],
  ...[0x20ac, 0x20ba, 0x20bd, 0x2116, 0x2122, 0x2126, 0x2190, 0x2191, 0x2192, 0x2193],
  ...[0x2202, 0x2206, 0x2211, 0x2212, 0x221a, 0x221e, 0x2248, 0x2260, 0x2264, 0x2265],
];

const styles = [
  ['regular', '400Regular', 'Regular'],
  ['bold', '700Bold', 'Bold'],
  ['italic', '400Regular_Italic', 'Italic'],
  ['bold-italic', '700Bold_Italic', 'Bold Italic'],
] as const;
const LICENCE =
  'This Font Software is licensed under the SIL Open Font License, Version 1.1. https://openfontlicense.org';
const fonts = [
  {
    ...{ own: 'sans', family: 'Even Line Sans', from: 'Carlito' },
    copyright:
      'Copyright 2013 The Carlito Project Authors (https://github.com/googlefonts/carlito). Cut down and renamed.',
  },
  {
    ...{ own: 'serif', family: 'Even Line Serif', from: 'Gelasio' },
    copyright:
      'Copyright 2022 The Gelasio Project Authors (https://github.com/SorkinType/Gelasio). Cut down and renamed.',
  },
] as const;

export const lineFonts = fonts.flatMap(({ own, family, from, copyright }) =>
  styles.map(([name, file, style]) => ({
    path: path.join(folder, `${own}-${name}.ttf`),
    make: () =>
      cutFont(
        readFileSync(
          resolve(`@expo-google-fonts/${from.toLowerCase()}/${file}/${from}_${file}.ttf`),
        ),
        LETTERS,
        { family, style, copyright, licence: LICENCE },
      ),
  })),
);

if (import.meta.main) {
  mkdirSync(folder, { recursive: true });
  const sizes = lineFonts.map(({ path: to, make }) => {
    const bytes = make();
    writeFileSync(to, bytes);
    return {
      font: path.basename(to),
      KB: bytes.length / 1000,
      packed: brotliCompressSync(bytes).length / 1000,
    };
  });
  console.table(sizes);
  const all = (of: 'KB' | 'packed') => sizes.reduce((sum, one) => sum + one[of], 0).toFixed(0);
  console.log(`${all('KB')} KB, ${all('packed')} KB on the way`);
}
