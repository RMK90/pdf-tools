import type { Locale } from '@pdf-tools/i18n';
import { detailed, listed, listedRows } from './data.ts';
import type { PhotoCountry, PhotoDocument, PhotoSize } from './types.ts';

export * from './types.ts';

/** The visas that people look for by themselves come first, and then every country. */
export const idPhotoCountries: readonly PhotoCountry[] = [
  ...new Set(['us-visa', 'schengen', ...Object.keys(listed), ...Object.keys(detailed)]),
].map((id) => {
  const known = detailed[id] ?? [];
  return { id, documents: [...known, ...listedRows(id, known)] };
});

/** Whether a page may state the size as what the office asks for. */
export const statesRule = ({ grade }: PhotoDocument): boolean => grade !== 'C';

const MM_PER_INCH = 25.4;
export const PHOTO_DPI = 300;

export function pixelsOf({ unit, width, height, dpi = PHOTO_DPI }: PhotoSize): {
  readonly width: number;
  readonly height: number;
} {
  if (unit === 'px') return { width, height };
  const inches = unit === 'in' ? 1 : MM_PER_INCH;
  const pixels = (length: number) => Math.round((length / inches) * dpi);
  return { width: pixels(width), height: pixels(height) };
}

/** On paper. Undefined for a size in pixels, which no paper has. */
export function millimetresOf({
  unit,
  width,
  height,
}: PhotoSize): { readonly width: number; readonly height: number } | undefined {
  if (unit === 'px') return undefined;
  const scale = unit === 'in' ? MM_PER_INCH : 1;
  return { width: width * scale, height: height * scale };
}

/** What people search for in each language, most of all first (docs/unseenkit-id-photo-pages.md). */
const searchedIn: Readonly<Record<Locale, readonly string[]>> = {
  en: ['US', 'GB', 'IN', 'CA', 'AU', 'us-visa', 'schengen', 'AE', 'NG', 'NZ', 'SG', 'PK', 'PH'],
  ar: [
    'SA',
    'EG',
    'us-visa',
    'schengen',
    'AE',
    'YE',
    'SY',
    'JO',
    'PS',
    'DZ',
    'MA',
    'KW',
    'BH',
    'TR',
  ],
  es: ['ES', 'MX', 'AR', 'CO', 'us-visa', 'schengen', 'VE', 'PE', 'CL', 'CN', 'CA', 'PY'],
  pt: ['BR', 'PT', 'us-visa', 'schengen', 'CN', 'CA', 'MX', 'ES'],
  fr: ['FR', 'CA', 'MA', 'us-visa', 'schengen', 'DZ', 'BE', 'CH', 'IN', 'SA', 'CN'],
  de: ['DE', 'AT', 'CH', 'us-visa', 'IN', 'TH', 'VN', 'ID'],
  it: ['IT', 'us-visa', 'schengen', 'IN', 'EG', 'KE', 'ID', 'CH'],
};

/** The countries in the order of a language, whose names the caller knows. */
export function countryOrder(locale: Locale, nameOf: (id: string) => string) {
  const first = searchedIn[locale];
  const { compare } = new Intl.Collator(locale);
  return {
    searched: first.flatMap((id) => idPhotoCountries.find((country) => country.id === id) ?? []),
    others: idPhotoCountries
      .filter(({ id }) => !first.includes(id))
      .sort((one, other) => compare(nameOf(one.id), nameOf(other.id))),
  };
}

/** The same check for the address of a page, a message to the frame and a link. */
export const findDocument = (country: string, document: string): PhotoDocument | undefined =>
  idPhotoCountries.find(({ id }) => id === country)?.documents.find(({ id }) => id === document);
