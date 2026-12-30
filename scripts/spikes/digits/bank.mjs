import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';

/**
 * Digits, signs and words of free fonts as pictures, from which "train.mjs" puts numbers together. The
 * fonts are packages of this folder ("npm ci --ignore-scripts" here), and never part of the site.
 */
const packages = path.join(import.meta.dirname, 'node_modules/@expo-google-fonts');
/** Fonts that the reader is made from, and which of their weights. */
const seen = {
  alexandria: '35',
  amiri: '47',
  'aref-ruqaa': '47',
  'baloo-bhaijaan-2': '47',
  cairo: '3479',
  changa: '35',
  'el-messiri': '47',
  fustat: '47',
  'ibm-plex-sans-arabic': '3479',
  katibeh: '4',
  kufam: '4',
  lalezar: '4',
  lateef: '47',
  lemonada: '4',
  mada: '47',
  marhey: '4',
  'markazi-text': '47',
  'noto-naskh-arabic': '4567',
  'noto-nastaliq-urdu': '4',
  'noto-sans-arabic': '3479',
  rakkas: '4',
  'readex-pro': '35',
  rubik: '47',
  'scheherazade-new': '4567',
  vazirmatn: '3479',
  // Latin letters and 0 to 9 only, with the widths of Times, Arial and Calibri.
  tinos: '47',
  arimo: '47',
  carlito: '47',
};
/** Kept apart: the reader has never seen them. */
const unseen = {
  almarai: '47',
  beiruti: '4',
  harmattan: '47',
  mirza: '47',
  'noto-kufi-arabic': '47',
  tajawal: '47',
};
export const fontsOf = (part) =>
  Object.entries(part === 'unseen' ? unseen : seen).flatMap(([name, weights]) => {
    const folder = path.join(packages, name);
    return readdirSync(folder)
      .filter((one) => /^\d00[A-Za-z]+$/.test(one) && weights.includes(one[0]))
      .map((weight) => {
        const file = readdirSync(path.join(folder, weight)).find((one) => one.endsWith('.ttf'));
        return { name: `${name}-${weight}`, file: path.join(folder, weight, file) };
      });
  });

/** How many dots an em has in the pictures. Every number is made smaller from here. */
const EM = 64;
export const signs = '٠١٢٣٤٥٦٧٨٩0123456789۴۵۶۰۱۲۳۷۸۹.,٫٬،/:-–%٪()ر«»';

const alone = Array.from('ابتثجحخدذرزسشصضطظعغفقكلمنهويةىءأإآؤئ');
const joined = [
  'هـ',
  'ـه',
  'لا',
  'لل',
  'ال',
  'ول',
  'فل',
  'مم',
  'كم',
  'سم',
  'ق.م',
  'ج.م',
  'ص.ب',
  '(أ)',
  '(ب)',
  'أ.',
  'ب)',
];
/** Words of our own texts: those of the site. */
function words() {
  const texts = ['ar', 'en'].map((locale) =>
    readFileSync(
      path.join(import.meta.dirname, `../../../packages/i18n/src/messages/${locale}.ts`),
      'utf8',
    ),
  );
  const every = (text, of) => [...new Set(text.match(of))].sort();
  const some = (list, step) => list.filter((_, at) => at % step === 0);
  const arabic = every(texts[0], /[\u0621-\u064a]+[،.:]?/g);
  const latin = every(texts[1], /\b[A-Za-z]+\b/g);
  return {
    arabic: [...alone, ...joined, ...some(arabic, Math.ceil(arabic.length / 260))],
    latin: [
      ...Array.from('abdeghilnoqstzABDEGILOSTZ'),
      ...some(latin, Math.ceil(latin.length / 60)),
    ],
  };
}

export function bankOf(fonts) {
  const parts = [];
  let length = 0;
  const { arabic, latin } = words();
  /** The ink of a picture, from 0 for paper to 255, with its place against the start and the line. */
  const kept = (pixmap, startX, baseline, advance) => {
    const [width, height, stride] = [pixmap.getWidth(), pixmap.getHeight(), pixmap.getStride()];
    const pixels = pixmap.getPixels();
    let [left, top, right, bottom] = [width, height, 0, 0];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        if (pixels[y * stride + x] < 250) {
          left = Math.min(left, x);
          right = Math.max(right, x + 1);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y + 1);
        }
    if (right <= left) return undefined;
    const dots = new Uint8Array((right - left) * (bottom - top));
    for (let y = top; y < bottom; y++)
      for (let x = left; x < right; x++)
        dots[(y - top) * (right - left) + x - left] = 255 - pixels[y * stride + x];
    const at = length;
    parts.push(dots);
    length += dots.length;
    return {
      at,
      width: right - left,
      height: bottom - top,
      left: left - startX,
      top: top - baseline,
      advance,
    };
  };
  /**
   * The percent sign of old print, which no free font has: a long thin stroke that goes below the line, and
   * two small dots. "tall" is the height of a digit.
   */
  const oldPercents = (tall) =>
    [
      [1.05, 0.5, 0.05, 0.075],
      [1.1, 0.6, 0.07, 0.09],
      [1, 0.45, 0.09, 0.1],
      [1.2, 0.65, 0.055, 0.1],
    ].map(([high, wide, stroke, dot]) => {
      const [height, width, half, radius] = [high, wide, stroke / 2, dot].map((one) => one * tall);
      const [across, down] = [Math.ceil(width + 2), Math.ceil(height + 2)];
      const picture = new Uint8Array(across * down);
      const long = Math.hypot(width, height);
      for (let y = 0; y < down; y++)
        for (let x = 0; x < across; x++) {
          const [u, v] = [x - 0.5, y - 0.5];
          const toStroke = Math.abs((u - width) * height + v * width) / long - half;
          const toDots = [
            [0.14, 0.2],
            [0.86, 0.8],
          ].map(([a, b]) => Math.hypot(u - a * width, v - b * height) - radius);
          const isInside = v >= 0 && v <= height;
          const near = Math.min(isInside ? toStroke : 9, ...toDots);
          picture[y * across + x] = 255 * Math.min(1, Math.max(0, 0.5 - near));
        }
      const at = length;
      parts.push(picture);
      length += picture.length;
      const top = -Math.round(0.8 * tall);
      return { at, width: across, height: down, left: 2, top, advance: across + 4 };
    });
  const faces = fonts.map(({ name, file }) => {
    const font = new mupdf.Font(name, readFileSync(file));
    const glyphs = {};
    for (const sign of signs) {
      const glyph = font.encodeCharacter(sign.codePointAt(0));
      if (glyph === 0) continue;
      const box = [0, 0, 3 * EM, 3 * EM];
      const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceGray, box, false);
      pixmap.clear(255);
      const device = new mupdf.DrawDevice(mupdf.Matrix.identity, pixmap);
      const text = new mupdf.Text();
      text.showGlyph(font, [EM, 0, 0, -EM, EM, 2 * EM], glyph, sign.codePointAt(0), 0);
      device.fillText(text, mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, [0], 1);
      device.close();
      const one = kept(pixmap, EM, 2 * EM, font.advanceGlyph(glyph, 0) * EM);
      if (one) glyphs[sign] = one;
      for (const used of [device, text, pixmap]) used.destroy();
    }
    mupdf.installLoadFontFunction((wanted) => (wanted === name ? font : null));
    const pictures = (list) =>
      list.flatMap((word) => {
        const html = `<html><head><style>@page { margin: 0 } body { margin: 0; font-family: ${name} } p { margin: 0; white-space: pre; font-size: ${EM}px; line-height: 3 }</style></head><body><p dir="ltr">${word}</p></body></html>`;
        const document = mupdf.Document.openDocument(new TextEncoder().encode(html), 'text/html');
        document.layout(EM * 14, EM * 4, EM);
        const page = document.loadPage(0);
        let [baseline, isWhole] = [undefined, true];
        const finder = new mupdf.Device({
          fillText(text) {
            text.walk({
              showGlyph(used, matrix, glyph) {
                baseline ??= matrix[5];
                if (glyph === 0 || used.pointer !== font.pointer) isWhole = false;
              },
            });
          },
        });
        page.run(finder, mupdf.Matrix.identity);
        finder.close();
        const pixmap = page.toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false);
        const one =
          isWhole && baseline !== undefined ? kept(pixmap, 0, Math.round(baseline), 0) : undefined;
        for (const used of [finder, pixmap, page, document]) used.destroy();
        return one ? [one] : [];
      });
    const arabicWords = glyphs['٠'] ? pictures(arabic) : [];
    const percents = glyphs['٣'] ? oldPercents(glyphs['٣'].height) : [];
    return {
      name,
      glyphs,
      percents,
      arabic: arabicWords,
      latin: glyphs.A || true ? pictures(latin) : [],
    };
  });
  const dots = new Uint8Array(new SharedArrayBuffer(length));
  let at = 0;
  for (const part of parts) {
    dots.set(part, at);
    at += part.length;
  }
  return { em: EM, faces, dots };
}
