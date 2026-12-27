import { isLocale, type Locale } from '@pdf-tools/i18n/words';

const languageOf = (choice: string): Locale | undefined => {
  const name = choice.replace(/^words-/, '');
  return isLocale(name) ? name : undefined;
};

/**
 * Of the choices that name languages, that of the page and English. The others are folded away. One
 * that reads like another is left out: "Página 1 de 9" is both Spanish and Portuguese.
 */
export function inOwnLanguage(
  choices: readonly string[],
  own: Locale,
  labelOf: (choice: string) => string | undefined = (choice) => choice,
) {
  const first = [...new Set<Locale>([own, 'en'])];
  const of = (locale: Locale) => choices.filter((choice) => languageOf(choice) === locale);
  const shown = [
    ...choices.filter((choice) => languageOf(choice) === undefined),
    ...first.flatMap((locale) => of(locale)),
  ];
  const read = new Set(shown.map(labelOf));
  const others = choices.filter((choice) => {
    if (shown.includes(choice) || read.has(labelOf(choice))) return false;
    read.add(labelOf(choice));
    return true;
  });
  return { shown, others };
}
