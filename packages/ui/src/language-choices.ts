import { isLocale, type Locale } from '@pdf-tools/i18n/words';

const languageOf = (choice: string): Locale | undefined => {
  const name = choice.replace(/^words-/, '');
  return isLocale(name) ? name : undefined;
};

/** Of the choices that name languages, that of the page and English. The others are folded away. */
export function inOwnLanguage(choices: readonly string[], own: Locale) {
  const first = [...new Set<Locale>([own, 'en'])];
  const of = (locale: Locale) => choices.filter((choice) => languageOf(choice) === locale);
  return {
    shown: [
      ...choices.filter((choice) => languageOf(choice) === undefined),
      ...first.flatMap((locale) => of(locale)),
    ],
    others: choices.filter((choice) => {
      const locale = languageOf(choice);
      return locale !== undefined && !first.includes(locale);
    }),
  };
}
