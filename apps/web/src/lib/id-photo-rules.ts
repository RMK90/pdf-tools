import { type Locale } from '@pdf-tools/i18n';
import {
  countriesInList,
  idPhotoCountries,
  millimetresOf,
  pixelsOf,
  statesRule,
  type PhotoSize,
} from '@pdf-tools/tools';
import { photoSizes } from '@pdf-tools/ui/id-photo-plan.ts';

/** Rules for the pages for ID photos, see "ID photos" in docs/KEYWORDS.md. For the tests only. */

/**
 * What these pages never say, in any form: that an office takes the result, or that the tool judges a
 * photo. A French booth is "agréée", which is its own name and says nothing about a photo.
 */
export const neverOnIdPhotos: Readonly<Record<Locale, RegExp>> = {
  en: /\b(accept\w*|approv\w*|complian\w*|comply|biometric\w*|official (?:photo|picture)s?|guarantee\w*|check(?:er|s)\b(?! with)|checks? (?:your|the) (?:photo|face)|valid(?:ate\w*)?)\b/i,
  ar: /(مقبول|معتمد|تقبله|يقبله|مطابق|بيومتري|رسمية للصورة|صورة رسمية|صور رسمية|مضمون|صالح|ضمان|نضمن|مدقق|فاحص|تتحقق من صور)/u,
  es: /(?<!\p{L})(acept\p{L}*|aprob\p{L}*|aprueb\p{L}*|homologad\p{L}*|cumpl\p{L}*|biométric\p{L}*|fotos? oficial(?:es)?|garanti\p{L}*|verificador\p{L}*|comprobador\p{L}*|válid[oa]s?)(?!\p{L})/iu,
  pt: /(?<!\p{L})(aceit\p{L}*|aprov\p{L}*|homologad\p{L}*|conforme|biométric\p{L}*|fotos? oficia(?:l|is)|garant\p{L}*|verificador\p{L}*|validador\p{L}*|válid[oa]s?)(?!\p{L})/iu,
  fr: /(?<!\p{L})(accept\p{L}*|approuv\p{L}*|homologu\p{L}*|conformes?|biométri\p{L}*|photos? officielles?|garanti\p{L}*|vérificateur\p{L}*|validée?s?|valables?)(?!\p{L})/iu,
  de: /(?<!\p{L})(akzeptier\p{L}*|anerkannt\p{L}*|genehmigt\p{L}*|zugelassen\p{L}*|konform\p{L}*|biometri\p{L}*|offizielle[ns]? (?:Foto|Bild|Passbild)\p{L}*|garant\p{L}*|geprüft\p{L}*|\p{L}*prüfer|gültig\p{L}*)(?!\p{L})/iu,
  it: /(?<!\p{L})(accett\p{L}*|approvat\p{L}*|omologat\p{L}*|conform[ei]|biometric\p{L}*|foto(?:tessere?)? ufficial[ei]|garanti\p{L}*|verificatore|validator\p{L}*|valid[oaie])(?!\p{L})/iu,
};

const authority = idPhotoCountries
  .flatMap(({ documents }) => documents)
  .filter((document) => statesRule(document));

/** A size in every unit that a page may write it in. */
function numbersOf(size: PhotoSize): number[] {
  const mm = millimetresOf(size);
  const { width, height } = pixelsOf(size);
  const paper = mm === undefined ? [] : [mm.width, mm.height];
  return [size.width, size.height, width, height, ...paper, ...paper.map((side) => side / 10)];
}

/** Figures of those pages that no row holds, each with the page that says it. */
const alsoRead: Readonly<Record<string, readonly number[]>> = {
  'the days on which they were read, December 2026': [2026],
  'stadt-koeln.de: no other photos since 1 May 2025': [1, 2025],
  'travel.state.gov, digital image requirements: up to 1200 x 1200 pixels': [1200],
  'travel.state.gov, photo examples: 2 x 2 inches or 51 x 51 mm': [51],
  'gov.br/pf: a photo is brought only for children under 5': [5],
  'poliziadistato.it: the face from the chin to the forehead': [70, 80],
  'cartaidentita.interno.gov.it: not older than 6 months': [6],
  'the names of the forms DS-160 and I-485': [160, 485],
  '35 x 45 mm in inches, rounded': [1.4, 1.8],
  'paper of 10 x 15 cm and A4, printed at 100 %': [10, 15, 4, 100],
  'print-sheet-plan.test.ts: photos of 3 x 4 cm on 10 x 15 cm': [9],
  'a kilobyte is 1,000 bytes, and 1,024 elsewhere': [1000, 1024],
  'a print of 4 x 6 inches': [4, 6],
  'the search "signature resize 10 to 20 kb"': [10, 20],
};

/** Every figure that a page for ID photos may state. A row that only sellers stand behind gives none. */
export function idPhotoFigures(locale: Locale): ReadonlySet<string> {
  const numbers = [
    ...authority.flatMap(({ size, head, kilobytes }) => [
      ...numbersOf(size),
      ...(size.dpi === undefined ? [] : [size.dpi]),
      ...(head === undefined ? [] : [head.from, head.to]),
      ...[kilobytes?.from, kilobytes?.to].flatMap((limit) =>
        limit === undefined ? [] : [limit, limit / 1000],
      ),
    ]),
    ...photoSizes.flatMap(({ size }) => numbersOf(size)),
    300,
    countriesInList,
    ...Object.values(alsoRead).flat(),
  ].map((number) => Number(number.toFixed(1)));
  const written = (useGrouping: 'auto' | false) =>
    new Intl.NumberFormat(locale, { numberingSystem: 'latn', useGrouping });
  return new Set(
    numbers.flatMap((number) => [written('auto').format(number), written(false).format(number)]),
  );
}
