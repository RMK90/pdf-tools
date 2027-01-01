import type { Locale } from '@pdf-tools/i18n/words';
import type { RecognisedLine, RecognisedPage } from '@pdf-tools/reading';

type LatinLocale = Exclude<Locale, 'ar'>;

/**
 * Common words of each language: those of any text, the months, and what stands at the head of tables. A word
 * of two languages stands with both. English has a few that others would seem to have alone, such as "die".
 */
const common: Readonly<Record<LatinLocale, string>> = {
  en: `the of and to a in for or is be as on you that by are your with if this from shall may not an it at any
    all than which more such their its was no has will must time but these also each who name were they when
    use used can have under other into see per do we our been so about between after before over only one two
    first last new year years month date day total amount number price sales income cost item description
    january february march april june july august september october november december quarter page table
    die war man hat was gut kind sure pour son ton sale sales come me us he she his her share result change`,
  de: `der die das den dem des und oder von zu zur zum im in mit für auf aus bei ist sind ein eine einer einem
    einen eines nicht nach durch über vom an als auch wird werden wurde sich es er sie wir ihr hat haben sowie
    kann daß dass vor bis seit ohne gegen unter zwischen wenn nur noch mehr so um davon insgesamt
    januar jänner februar märz april mai juni juli august september oktober november dezember monat jahr jahre
    summe gesamt betrag anteil umsatz ergebnis preis menge anzahl datum einnahmen ausgaben zusammen übertrag
    bezeichnung veränderung millionen tausend quartal zahl kosten`,
  es: `de la el los las del al en y que un una por para con se su sus es son no como más o entre sobre sin
    este esta estos según desde hasta otros otras cada ha han será fue ser también pero si lo le
    enero febrero marzo abril mayo junio julio agosto septiembre setiembre octubre noviembre diciembre mes año
    años total precio precios importe cantidad número fecha ingresos gastos producción variación resultado
    ventas millones miles pesetas euros trimestre provincia provincias`,
  fr: `le la les des du de et en un une dans par pour sur au aux que qui est sont ce cette ces ne pas il elle
    ou avec se sa son ses leur leurs plus être a été ont selon entre sans mais dont tout même sous après
    janvier février mars avril mai juin juillet août septembre octobre novembre décembre mois année années ans
    total prix montant nombre date recettes dépenses ventes résultat variation part ensemble millions milliers
    francs trimestre`,
  it: `il lo la i gli le di del dello della dei degli delle e ed che in nel nella nei nelle un una uno per con
    su sul sulla al alla ai alle dal dalla da si è sono non come più o anche tra fra se ha hanno essere
    questo questa gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre
    dicembre mese anno anni totale totali prezzo prezzi importo importi numero data spese spesa entrate vendite
    risultato variazione variazioni quota milioni migliaia lire trimestre esercizi`,
  pt: `o a os as do da dos das de e em no na nos nas um uma que para por pelo pela com se ao aos à às não ou
    como mais é são foi ser seu sua seus entre sobre sem até este esta segundo também
    janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro mês meses ano
    anos total preço preços valor valores número data receitas despesas produção variação resultado vendas
    milhões milhares cruzeiros escudos trimestre especificação`,
};

const ACCENT = /\p{M}/gu;
/** Without its accents, as an engine that does not know them may give it. */
const bare = (word: string) => word.normalize('NFD').replace(ACCENT, '');
/** With a sign for every letter that has an accent: which one, the engine of another language may not know. */
const veiled = (word: string) =>
  Array.from(word.normalize('NFC'), (letter) =>
    letter.normalize('NFD').length > 1 ? '*' : letter,
  ).join('');

type Forms = ReadonlySet<string>;
const formsOf = (words: string): Forms =>
  new Set(words.split(/\s+/u).flatMap((word) => [word, bare(word), veiled(word)]));
let known: ReadonlyMap<LatinLocale, Forms> | undefined;
const has = (forms: Forms, word: string) =>
  forms.has(word) || (veiled(word) !== word && forms.has(veiled(word)));

function formsFor(chosen: readonly string[]) {
  known ??= new Map(
    (Object.keys(common) as LatinLocale[]).map((language) => [language, formsOf(common[language])]),
  );
  const all = [...known];
  return {
    own: all.flatMap(([language, forms]) => (chosen.includes(language) ? [forms] : [])),
    others: all.filter(([language]) => !chosen.includes(language)),
  };
}

const wordsOf = (line: RecognisedLine): string[] =>
  line.words.flatMap(({ text }) => text.toLowerCase().match(/\p{L}[\p{L}\p{M}]*/gu) ?? []);

/** What speaks for each language that was not chosen, and what against it. The likeliest first. */
function counted(
  words: readonly string[],
  own: readonly Forms[],
  languages: readonly (readonly [LatinLocale, Forms])[],
) {
  const isOwn = (word: string) => own.some((forms) => has(forms, word));
  return languages
    .map(([language, forms]) => {
      const theirs = words.filter((word) => has(forms, word) && !isOwn(word));
      const ours = words.filter((word) => isOwn(word) && !has(forms, word));
      return { language, theirs: theirs.length, kinds: new Set(theirs).size, ours: ours.length };
    })
    .sort((a, b) => b.theirs - a.theirs);
}

/** So many different words of the other language that none of the chosen ones has. */
const LEAST = 4;
/** How many times as many as there are that only the chosen ones have, or that speak for a third language. */
const MORE = 3;
const CLEARLY = 1.5;
/** Of all words with letters, on a page that was read as Arabic. */
const LATIN = 0.9;
/** Of all words with letters. */
const SHARE = 0.08;

/**
 * The language that fits the words of these pages better than those that were chosen. "other" where the letters
 * themselves are others. In doubt it is undefined: a wrong hint sends people to read their file again for
 * nothing (docs/tools/scan-to-excel.md, "The language").
 */
export function betterLanguage(
  pages: readonly RecognisedPage[],
  chosen: readonly string[],
): Locale | 'other' | undefined {
  const others = pages.filter(({ nothing }) => nothing === 'other-letters').length;
  if (others * 2 > pages.length) return 'other';
  const { own, others: languages } = formsFor(chosen);
  const words = pages.flatMap(({ lines }) => lines.flatMap(wordsOf));
  // With Arabic alone, no word of its own can speak against another language. Its letters do.
  const latin = words.filter((word) => /\p{Script=Latin}/u.test(word)).length;
  if (own.length === 0 && latin < words.length * LATIN) return undefined;
  const [best, next] = counted(words, own, languages);
  if (best === undefined) return undefined;
  const fits =
    best.kinds >= LEAST &&
    best.theirs >= best.ours * MORE &&
    best.theirs >= words.length * SHARE &&
    best.theirs >= (next?.theirs ?? 0) * CLEARLY;
  return fits ? best.language : undefined;
}

/** Of a part of a page, which has fewer words, more is asked. */
const PART = { lines: 3, kinds: 5, share: 0.25 } as const;

/**
 * A second language on one of these pages, as in a German table below an English one: lines in a row that speak
 * for it, while the page as a whole does not. Ask "betterLanguage" first.
 */
export function languageOfPart(
  pages: readonly RecognisedPage[],
  chosen: readonly string[],
): Locale | undefined {
  const { own, others } = formsFor(chosen);
  // With Arabic alone there is nothing that could speak against it.
  if (own.length === 0) return undefined;
  for (const { lines } of pages) {
    const all = lines.map(wordsOf);
    for (const language of others) {
      const words = likeliestPart(all, own, language);
      if (words.length < PART.lines) continue;
      const [best, next] = counted(words.flat(), own, others);
      if (
        best?.language === language[0] &&
        best.kinds >= PART.kinds &&
        best.theirs >= best.ours * MORE &&
        best.theirs >= words.flat().length * PART.share &&
        best.theirs >= (next?.theirs ?? 0) * CLEARLY
      )
        return best.language;
    }
  }
  return undefined;
}

/** The lines in a row that speak most for a language. */
function likeliestPart(
  lines: readonly (readonly string[])[],
  own: readonly Forms[],
  language: readonly [LatinLocale, Forms],
): readonly (readonly string[])[] {
  let [from, sum, most] = [0, 0, 0];
  let part: readonly [number, number] = [0, 0];
  for (const [at, words] of lines.entries()) {
    const [said] = counted(words, own, [language]);
    if (sum <= 0) [from, sum] = [at, 0];
    sum += (said?.theirs ?? 0) - (said?.ours ?? 0) * MORE;
    if (sum > most) [most, part] = [sum, [from, at + 1]];
  }
  return lines.slice(...part);
}
