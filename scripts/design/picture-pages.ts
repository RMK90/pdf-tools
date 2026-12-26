import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createTranslator, locales, type Locale } from '@pdf-tools/i18n';
import { markSvg } from '../../apps/web/src/lib/mark.ts';
import { markColoursIn, tokenIn, topColourIn } from '../../apps/web/src/lib/token-values.ts';

/** The pages that the icons and the pictures for sharing are taken of. */
export interface Picture {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly html: string;
  /** Where nothing is drawn stays see-through. */
  readonly transparent?: true;
}

export const PICTURES = new URL('../../apps/web/src/pictures/', import.meta.url);

/** What the committed pictures were made of. A test compares it with what they would be made of now. */
export interface Recorded {
  readonly name: string;
  readonly pictures: Readonly<Record<string, { readonly source: string; readonly file: string }>>;
}
export const recordedPictures = () =>
  JSON.parse(readFileSync(new URL('pictures.json', PICTURES), 'utf8')) as Recorded;

export const digest = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');

const tokens = readFileSync(
  new URL('../../packages/ui/src/tokens.css', import.meta.url),
  'utf8',
).replaceAll('\r', '');
const top = (name: string) => tokenIn(tokens, name, "[data-zone='top']");
const mark = markSvg(markColoursIn(tokens));

const fontFace = (family: string, file: string, weights: string) => {
  const url = new URL(
    `../../packages/ui/node_modules/@fontsource-variable/${file}`,
    import.meta.url,
  );
  return `@font-face { font-family: '${family}'; font-weight: ${weights}; src: url(data:font/woff2;base64,${readFileSync(url).toString('base64')}) format('woff2'); }`;
};
const fonts = [
  fontFace('Space Grotesk', 'space-grotesk/files/space-grotesk-latin-wght-normal.woff2', '300 700'),
  fontFace(
    'Noto Sans Arabic',
    'noto-sans-arabic/files/noto-sans-arabic-arabic-wght-normal.woff2',
    '100 900',
  ),
].join('\n');

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function icon(id: string, size: number, markSize: number, background?: string): Picture {
  const html = `<!doctype html>
<style>
body { margin: 0; block-size: 100vh; display: grid; place-content: center; background: ${background ?? 'transparent'} }
svg { display: block; inline-size: ${String(markSize)}px }
</style>
${mark}`;
  return {
    id,
    width: size,
    height: size,
    html,
    ...(background === undefined ? { transparent: true } : {}),
  };
}

function share(id: string, locale: Locale, name?: string): Picture {
  const line = createTranslator(locale)('share.line');
  const html = `<!doctype html>
<html lang="${locale}" dir="${locales[locale].dir}">
<meta charset="utf-8">
<style>
${fonts}
body {
  box-sizing: border-box; block-size: 100vh; margin: 0; padding: 0 96px;
  display: flex; flex-direction: column; justify-content: center; gap: 56px;
  background: ${topColourIn(tokens)}; color: ${top('color-heading')};
  font-family: 'Space Grotesk', 'Noto Sans Arabic';
}
.brand { display: flex; align-items: center; gap: 40px; font-size: 132px; font-weight: 700; line-height: 1 }
svg { display: block; inline-size: 148px }
p { margin: 0; font-size: 52px; font-weight: 500; line-height: 1.4; color: ${top('color-link')} }
</style>
<div class="brand">${mark}${name === undefined ? '' : `<bdi>${escape(name)}</bdi>`}</div>
<p>${escape(line)}</p>
</html>`;
  return { id, width: 1200, height: 630, html };
}

export function pictures(name: string): Picture[] {
  return [
    icon('favicon-32', 32, 32),
    // iOS rounds the corners itself and shows black where a picture is see-through.
    icon('apple-touch-icon', 180, 108, topColourIn(tokens)),
    // For the site as an app. Systems cut the last one to a shape of their own, so its mark stays
    // within the inner circle of 80%.
    icon('app-192', 192, 116, topColourIn(tokens)),
    icon('app-512', 512, 308, topColourIn(tokens)),
    icon('app-maskable-512', 512, 256, topColourIn(tokens)),
    ...(Object.keys(locales) as Locale[]).flatMap((locale) => [
      share(`share-${locale}`, locale, name),
      share(`plain-${locale}`, locale),
    ]),
  ];
}
