import { createTranslator, LINK, type Locale } from '@pdf-tools/i18n';

/** What a page of a tool says when something failed. */
export interface FailureWords {
  readonly notStarted: string;
  readonly retry: string;
  /** With LINK where the name of another page goes. */
  readonly tryRepair: string;
}
export type AllFailureWords = Readonly<Partial<Record<Locale, FailureWords>>>;

/**
 * These words never stand in the file of a page. A program that runs no script, such as the crawler of an
 * assistant, took them for what the page says: that the tool fails to load. So they are in the script of the
 * page, which writes them when they are true, and in its styles, for a page whose script did not arrive.
 */
export function failureWords(locales: readonly Locale[]): AllFailureWords {
  return Object.fromEntries(
    locales.map((locale) => {
      const t = createTranslator(locale);
      const words: FailureWords = {
        notStarted: t('tool.notStarted'),
        retry: t('tool.retry'),
        tryRepair: t('tool.tryRepair', { page: LINK }),
      };
      return [locale, words];
    }),
  );
}

/** The name under which a page asks for the styles that "astro.config.ts" makes of these words. */
export const FAILURE_STYLES = 'virtual:failure-words.css';

/** Without the script, the styles show the message, see "global.css". Here they give it its words. */
export const failureStyles = (all: AllFailureWords): string =>
  Object.entries(all)
    .flatMap(([locale, { notStarted, retry }]) =>
      [
        ['p', notStarted],
        ['button', retry],
      ].map(
        ([element = '', text = '']) =>
          `:lang(${locale}) [data-recovery] > ${element}:empty::before { content: ${quoted(text)} }`,
      ),
    )
    .join('\n');

const quoted = (text: string) => `"${text.replace(/["\\]/g, '\\$&')}"`;
