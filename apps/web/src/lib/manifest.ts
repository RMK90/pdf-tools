import { createTranslator, locales, type Locale } from '@pdf-tools/i18n';
import { TOP_COLOUR } from './colours.ts';
import { config } from './site.ts';

/** The committed icons for the site as an app, see scripts/design/pictures.ts. */
export const APP_ICONS = [
  { file: 'app-192', size: 192, purpose: 'any' },
  { file: 'app-512', size: 512, purpose: 'any' },
  { file: 'app-maskable-512', size: 512, purpose: 'maskable' },
] as const;

export const manifestPath = (locale: Locale) => `/${locale}/manifest.webmanifest`;

/**
 * What a browser needs to install the site, in one language. It keeps nothing and needs no service
 * worker. Never add "file_handlers" or "share_target": both hand documents to this page instead of
 * the tool frame, see docs/THREAT_MODEL.md.
 */
export function webManifest(locale: Locale) {
  const home = `/${locale}/`;
  return {
    id: home,
    name: config.SITE_NAME,
    short_name: config.SITE_NAME,
    description: createTranslator(locale)('home.description'),
    lang: locale,
    dir: locales[locale].dir,
    start_url: home,
    // The whole site, so that the other language and the notices open in the same window.
    scope: '/',
    display: 'standalone',
    theme_color: TOP_COLOUR,
    background_color: TOP_COLOUR,
    icons: APP_ICONS.map(({ file, size, purpose }) => ({
      src: `/${file}.png`,
      sizes: `${String(size)}x${String(size)}`,
      type: 'image/png',
      purpose,
    })),
  };
}
