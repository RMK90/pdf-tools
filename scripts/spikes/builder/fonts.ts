import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import * as mupdf from 'mupdf';

/**
 * Size, letters and joining of fonts that a builder could ship, and a sheet with a line of each:
 * node scripts/spikes/builder/fonts.ts <picture.png>, after "npm install --ignore-scripts" in this folder
 */
const packages = path.join(import.meta.dirname, 'node_modules/@expo-google-fonts');
const FONTS = [
  ['noto-sans', '400Regular'],
  ['noto-sans', '400Regular_Italic'],
  ['noto-serif', '400Regular'],
  ['noto-serif', '700Bold'],
  ['noto-serif', '400Regular_Italic'],
  ['source-serif-4', '400Regular'],
  ['caladea', '400Regular'],
  ['caladea', '700Bold'],
  ['caladea', '400Regular_Italic'],
  ['vazirmatn', '400Regular'],
  ['amiri', '400Regular'],
  ['amiri', '700Bold'],
  ['noto-naskh-arabic', '400Regular'],
  ['scheherazade-new', '400Regular'],
  ['markazi-text', '400Regular'],
  ['ibm-plex-sans-arabic', '400Regular'],
  ['cairo', '400Regular'],
  ['tajawal', '400Regular'],
] as const;

const LATIN =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ÄÖÜäöüßàâçéèêëîïôûùÿœæñ¿¡ãõáíóúìò';
const ARABIC = 'ابتثجحخدذرزسشصضطظعغفقكلمنهويىةءآأإؤئ،؛؟٠١٢٣٤٥٦٧٨٩٪٫٬';
const PERSIAN = 'پچژگکی۰۱۲۳۴۵۶۷۸۹';
/** Euro, pound, dollar, the older sign of the rial, and that of the Saudi riyal from Unicode 17. */
const MONEY = '€£$\uFDFC\u20C1';
const SAMPLE = 'الأسعار شاملة الضريبة، ولا تُقبل الإعادة بعد ثلاثين يومًا. لله الأمر كلُّه';

const fileOf = (name: string, style: string) => {
  const folder = path.join(packages, name, style);
  const [file] = readdirSync(folder).filter((one) => one.endsWith('.ttf'));
  if (file === undefined) throw new Error(`No font in ${folder}`);
  return readFileSync(path.join(folder, file));
};

/** How many signs the layout engine takes for a text, and how many of them stand for no letter. */
function joined(
  name: string,
  font: mupdf.Font,
  text: string,
): readonly [all: number, nameless: number] {
  mupdf.installLoadFontFunction((asked) => (asked === name ? font : null));
  const html = `<html><head><style>body { font-family: "${name}" }</style></head><body><p dir="rtl">${text}</p></body></html>`;
  const document = mupdf.Document.openDocument(new TextEncoder().encode(html), 'text/html');
  document.layout(2000, 1000, 20);
  let [all, nameless] = [0, 0];
  const device = new mupdf.Device({
    fillText: (drawn) => {
      drawn.walk({
        showGlyph: (_font, _matrix, glyph, unicode) => {
          if (glyph < 0) return;
          all++;
          if (unicode <= 0 || unicode === 0xfffd) nameless++;
        },
      });
    },
  });
  document.loadPage(0).run(device, mupdf.Matrix.identity);
  device.close();
  document.destroy();
  return [all, nameless];
}

console.log(
  'Font | KB | KB with Brotli | Latin | Arabic | Persian | money | digits of one width | signs of a sample, without a letter',
);
const loaded = FONTS.map(([name, style]) => {
  const file = fileOf(name, style);
  const font = new mupdf.Font(`${name}-${style}`, file);
  const lacks = (letters: string) =>
    Array.from(letters).filter((letter) => font.encodeCharacter(letter.codePointAt(0) ?? 0) === 0);
  const said = (letters: string) => {
    const missing = lacks(letters);
    return missing.length === 0
      ? 'all'
      : missing.length > 12
        ? `lacks ${String(missing.length)}`
        : `lacks ${missing.map((one) => `U+${(one.codePointAt(0) ?? 0).toString(16)}`).join(' ')}`;
  };
  const packed = brotliCompressSync(file, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } });
  const widths = new Set(
    Array.from('0123456789', (one) => font.advanceGlyph(font.encodeCharacter(one)).toFixed(3)),
  );
  const signs =
    lacks(ARABIC).length === 0 ? joined(`${name}-${style}`, font, SAMPLE).join(', ') : '-';
  console.log(
    [
      `${name} ${style}`,
      Math.round(file.length / 1000),
      Math.round(packed.length / 1000),
      said(LATIN),
      said(ARABIC),
      said(PERSIAN),
      said(MONEY),
      widths.size === 1 ? 'yes' : 'no',
      signs,
    ].join(' | '),
  );
  return { name: `${name}-${style}`, font, hasArabic: lacks(ARABIC).length === 0 };
});

const picture = process.argv[2];
if (picture !== undefined) {
  mupdf.installLoadFontFunction((asked) => loaded.find(({ name }) => name === asked)?.font ?? null);
  const lines = loaded.map(
    ({ name, hasArabic }) =>
      `<p style="font-family: '${name}'">Invoice 2026-17, 3,900.00 EUR ${hasArabic ? 'فاتورة رقم ٢٠٢٦، المبلغ المستحق ثلاثون يومًا' : ''} (${name})</p>`,
  );
  const html = `<html><head><style>p { margin: 6px }</style></head><body>${lines.join('')}</body></html>`;
  const document = mupdf.Document.openDocument(new TextEncoder().encode(html), 'text/html');
  document.layout(760, 1000, 15);
  writeFileSync(
    picture,
    document.loadPage(0).toPixmap(mupdf.Matrix.scale(1.6, 1.6), mupdf.ColorSpace.DeviceRGB).asPNG(),
  );
}
