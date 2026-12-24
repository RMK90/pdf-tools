import { createTranslator, type Locale } from '@pdf-tools/i18n';
import recorded from '../pictures/pictures.json';
import { config } from './site.ts';

/** The picture that a message or a post shows beside a link to the site. */
export const SHARE_SIZE = { width: 1200, height: 630 } as const;
export const sharePath = (locale: Locale) => `/share-${locale}.png`;

/**
 * The pictures are committed and hold the name of the public site. A site with another name, such as
 * a copy that someone else runs, gets the pictures without a name.
 */
const isNamed = config.SITE_NAME === recorded.name;
export const shareFile = (locale: Locale) => `${isNamed ? 'share' : 'plain'}-${locale}`;

export function shareAlt(locale: Locale): string {
  const line = createTranslator(locale)('share.line');
  return isNamed ? `${config.SITE_NAME} - ${line}` : line;
}
