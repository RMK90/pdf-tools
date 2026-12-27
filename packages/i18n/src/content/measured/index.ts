import type { Locale } from '../../locales.ts';
import documents from './documents.json' with { type: 'json' };
import pictures from './pictures.json' with { type: 'json' };

/**
 * What "pnpm sizes:measure" found, in the form the pages for an exact need write it. Texts take
 * every figure from here. When a document no longer fits, or suddenly does, the build fails, since
 * the words around the figure would then be wrong. See docs/tools/measured-sizes.md.
 */
export type DocumentKind = 'typed' | 'scan' | 'photos';
export type PictureKind = 'busy' | 'calm';

/**
 * What can be seen on the test photographs, by the names in apps/web/src/lib/scene-words.ts. Nothing:
 * they are shapes that cover each other, drawn by fixtures/everyday.ts. Whoever puts in real
 * photographs lists here what is on them, and only then may a page name it.
 */
export const photoShows: readonly string[] = [];

/** How each language writes a figure. The digits are Western everywhere (SPECS.md 4.2). */
interface Figures {
  readonly kilo: string;
  readonly mega: string;
  /** Between width and height. */
  readonly by: string;
  /** Whether thousands are set apart, as "Intl" does it for the language. */
  readonly groups: boolean;
}
const figures: Readonly<Record<Locale, Figures>> = {
  en: { kilo: 'KB', mega: 'MB', by: ' by ', groups: true },
  ar: { kilo: 'كيلوبايت', mega: 'ميجابايت', by: ' × ', groups: false },
  es: { kilo: 'KB', mega: 'MB', by: ' por ', groups: true },
  de: { kilo: 'KB', mega: 'MB', by: ' × ', groups: true },
  it: { kilo: 'KB', mega: 'MB', by: ' per ', groups: true },
  fr: { kilo: 'Ko', mega: 'Mo', by: ' sur ', groups: true },
  pt: { kilo: 'KB', mega: 'MB', by: ' por ', groups: true },
};

const asNumber = (locale: Locale, value: number) =>
  new Intl.NumberFormat(locale, {
    numberingSystem: 'latn',
    // "auto" as each language does it: 1,000 in English, 1000 and 10.000 in Spanish.
    useGrouping: figures[locale].groups ? 'auto' : false,
  }).format(value);

/** Rounded, as no two documents are alike: "69 KB", "340 KB", "1.5 MB". */
export function sizeText(locale: Locale, bytes: number): string {
  const { kilo, mega } = figures[locale];
  if (bytes >= 995_000) {
    return `${asNumber(locale, Number((bytes / 1_000_000).toFixed(1)))} ${mega}`;
  }
  const step = bytes >= 100_000 ? 10 : 1;
  return `${String(Math.round(bytes / 1000 / step) * step)} ${kilo}`;
}

/** Of a variant: "100kb". */
const bytesOf = (target: string) =>
  parseInt(target, 10) * (target.endsWith('mb') ? 1_000_000 : 1000);

/** A smallest page takes this much, seen where even the last step was too large. */
function leastBytes(kind: 'scan' | 'photos'): number {
  const { after, pages } = resultOf(kind, 10, '100kb');
  return after / pages;
}

/** About as many pages as fit when pictures are brought down as far as the tool goes. */
export function mostPages(kind: 'scan' | 'photos', target: string): number {
  const pages = Math.floor(bytesOf(target) / leastBytes(kind));
  return pages < 20 ? pages : Math.floor(pages / 5) * 5;
}

function resultOf(kind: DocumentKind, pages: number, target: string) {
  const found = documents.documents.find(
    (result) => result.kind === kind && result.pages === pages && result.target === target,
  );
  if (found === undefined) throw new Error(`Not measured: ${target}, ${kind}, ${String(pages)}`);
  return found;
}

/** What documents come to at one target. */
export function documentsAt(locale: Locale, target: string) {
  const expected = (kind: DocumentKind, pages: number, reached: boolean) => {
    const found = resultOf(kind, pages, target);
    if (found.reached !== reached)
      throw new Error(`Rewrite the page for ${target}: ${kind}, ${String(pages)} pages`);
    return found;
  };
  return {
    /** The size of a document that fits. */
    fits: (kind: DocumentKind, pages: number) =>
      sizeText(locale, expected(kind, pages, true).after),
    /** The smallest size of one that does not. */
    misses: (kind: DocumentKind, pages: number) =>
      sizeText(locale, expected(kind, pages, false).after),
    before: (kind: DocumentKind, pages: number) =>
      sizeText(locale, resultOf(kind, pages, target).before),
    /** Dots per inch of the pictures in one that fits. */
    dpi: (kind: 'scan' | 'photos', pages: number) => String(expected(kind, pages, true).dpi),
    most: (kind: 'scan' | 'photos') => String(mostPages(kind, target)),
    leastPage: (kind: 'scan' | 'photos') => sizeText(locale, leastBytes(kind)),
  };
}

/** Rounded, except for a side that kept all of its pixels. */
function sideText(locale: Locale, side: number): string {
  if (side === pictures.photo.width || side === pictures.photo.height || side <= 640) {
    const isExact = side > 640 || side === 480 || side === 640;
    return asNumber(locale, isExact ? side : Math.round(side / 10) * 10);
  }
  const step = side < 1000 ? 10 : 50;
  return asNumber(locale, Math.round(side / step) * step);
}

const pixels = (locale: Locale, { width, height }: { width: number; height: number }) =>
  `${sideText(locale, width)}${figures[locale].by}${sideText(locale, height)}`;

/** What the photographs come to at one target. */
export function picturesAt(locale: Locale, target: string) {
  const at = (kind: PictureKind) => {
    const found = pictures.pictures.find((one) => one.kind === kind && one.target === target);
    if (found === undefined) throw new Error(`Not measured: ${target}, ${kind}`);
    return found;
  };
  return {
    /** Width and height: "690 by 920". */
    pixels: (kind: PictureKind) => pixels(locale, at(kind)),
    quality: (kind: PictureKind) => String(at(kind).quality),
    size: (kind: PictureKind) => sizeText(locale, at(kind).after),
    before: (kind: PictureKind) => sizeText(locale, at(kind).before),
    /** For words that are true only while a photograph keeps every pixel, or does not. */
    keepsPixels: (kind: PictureKind) => at(kind).width === pictures.photo.width,
  };
}

/** The photograph that goes in. */
export const photoText = (locale: Locale) => ({
  pixels: pixels(locale, pictures.photo),
  megapixels: String(Math.round((pictures.photo.width * pictures.photo.height) / 1_000_000)),
});

export const wideShape = pictures.wide;

/** A photograph in a format, and the PDF made from it. */
export function formatOf(locale: Locale, format: 'jpg' | 'png' | 'webp') {
  const found = pictures.formats.find((one) => one.format === format);
  if (found === undefined) throw new Error(`Not measured: ${format}`);
  return { file: sizeText(locale, found.before), pdf: sizeText(locale, found.pdf) };
}

/** A page of a PDF as a picture. */
export function pagePicture(
  locale: Locale,
  kind: 'typed' | 'scan',
  format: 'jpg' | 'png',
  dpi: 72 | 150 | 300,
) {
  const found = documents.pagePictures.find(
    (one) => one.kind === kind && one.format === format && one.dpi === dpi,
  );
  if (found === undefined) throw new Error(`Not measured: ${kind}, ${format}, ${String(dpi)}`);
  const { width, height, bytes } = found;
  return {
    size: sizeText(locale, bytes),
    pixels: `${asNumber(locale, width)}${figures[locale].by}${asNumber(locale, height)}`,
  };
}

/** Every figure that a page may state, worked out from the data alone. For the test of the pages. */
export function measuredFigures(locale: Locale): ReadonlySet<string> {
  const { documents: results, pagePictures } = documents;
  const targets = [...results, ...pictures.pictures].map(({ target }) => target);
  const texts = [
    ...results.flatMap(({ pages, before, after, dpi }) => [
      asNumber(locale, pages),
      sizeText(locale, before),
      sizeText(locale, after),
      String(dpi ?? ''),
    ]),
    ...targets.flatMap((target) => target.split('x')),
    ...results.flatMap(({ target }) => [
      String(mostPages('scan', target)),
      String(mostPages('photos', target)),
    ]),
    sizeText(locale, leastBytes('scan')),
    sizeText(locale, leastBytes('photos')),
    ...pagePictures.flatMap(({ dpi, width, height, bytes }) => [
      String(dpi),
      asNumber(locale, width),
      asNumber(locale, height),
      sizeText(locale, bytes),
    ]),
    ...pictures.pictures.flatMap((one) => [
      pixels(locale, one),
      String(one.quality),
      sizeText(locale, one.before),
      sizeText(locale, one.after),
    ]),
    ...pictures.formats.flatMap(({ before, pdf }) => [
      sizeText(locale, before),
      sizeText(locale, pdf),
    ]),
    photoText(locale).pixels,
    photoText(locale).megapixels,
    String(pictures.wide.shownHeight),
    String(pictures.wide.keptWidth),
  ];
  return new Set(texts.flatMap((text) => text.match(/\d+(?:[.,\u202F]\d+)*/g) ?? []));
}
