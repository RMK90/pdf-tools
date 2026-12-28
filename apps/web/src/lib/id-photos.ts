import { idPhotoWords, longDate, type Locale } from '@pdf-tools/i18n';
import {
  countryNames,
  countryOrder,
  idPhotoCountries,
  millimetresOf,
  pixelsOf,
  sizesOf,
  statesRule,
  type Grade,
  type PhotoCountry,
  type PhotoDocument,
  type PhotoSize,
} from '@pdf-tools/tools';
import type { PhotoMeasure } from '@pdf-tools/ui/id-photo-plan.ts';
import { measureText } from '@pdf-tools/ui/photo-size-text.ts';
import { searchable } from './search.ts';
import { toolPage } from './site.ts';

export { photoLink } from './photo-link.ts';

/** The tables on the page of sizes (docs/tools/id-photos.md). */
export interface PhotoCell {
  /** Opens the tool with this country and document. The script of that page reads it. */
  readonly href: string;
  /** "35 × 45 mm", or in pixels where the office says pixels. Several sizes are joined by "or". */
  readonly text: string;
  /** Of the document, where the heading of the column does not say it. */
  readonly name?: string;
  /** Of each size on paper: in centimetres, and in pixels at 300 dpi. One in inches says millimetres too. */
  readonly also: readonly string[];
  /** Says who stands behind the size. The page explains each. */
  readonly mark: string;
  /** Where the size was read, and on which day. Only where an authority stands behind it. */
  readonly source?: { readonly url: string; readonly text: string };
}

/** Noon, so that it is the same day in every time zone in which the site may be built. */
const dayOf = (locale: Locale, read: string) => longDate(locale, new Date(`${read}T12:00:00Z`));

const marks: Readonly<Record<Grade, string>> = { A: '', B: '†', C: '*' };

export function photoTables(locale: Locale) {
  const { documents: names, tool, tables: words } = idPhotoWords[locale];
  const nameOf = countryNames(locale);
  const { searched, others } = countryOrder(locale, nameOf);
  const { path } = toolPage('crop-image/id-photo', locale);
  const or = new Intl.ListFormat(locale, { type: 'disjunction' });
  const and = new Intl.ListFormat(locale, { type: 'unit' });

  /** With spaces that may break, since a column is narrow on a phone. */
  const measured = (size: PhotoMeasure, isInCm = false) =>
    measureText(locale, tool, size, isInCm).replaceAll('\u00A0', ' ');
  const alsoOf = (size: PhotoSize) => {
    const paper = millimetresOf(size);
    if (paper === undefined) return [];
    const whole = { width: Math.round(paper.width), height: Math.round(paper.height) };
    return and.format([
      ...(size.unit === 'in' ? [measured({ unit: 'mm', ...whole })] : []),
      measured({ unit: 'mm', ...paper }, true),
      measured({ unit: 'px', ...pixelsOf(size) }),
    ]);
  };
  const cell = (country: PhotoCountry, document: PhotoDocument): PhotoCell => {
    const sizes = sizesOf(document);
    return {
      href: `${encodeURI(path)}#photo=${country.id}.${document.id}`,
      text: or.format(sizes.map((size) => measured(size))),
      also: sizes.flatMap(alsoOf),
      mark: marks[document.grade],
      ...(statesRule(document) && {
        source: {
          url: document.source,
          text: words.source.replace('{date}', dayOf(locale, document.read)),
        },
      }),
    };
  };
  const cells = (country: PhotoCountry, kind: PhotoDocument['kind']) =>
    country.documents
      .filter((one) => one.kind === kind)
      .map((one) => ({
        ...cell(country, one),
        ...(one.name === kind ? {} : { name: names[one.name] }),
      }));
  const short = new Intl.DisplayNames(locale, { type: 'region', style: 'short' });
  /** What the field above the tables looks through: also "UK", and the two letters of a country. */
  const searchOf = (country: PhotoCountry, documents: readonly PhotoDocument[]) =>
    searchable([
      nameOf(country.id),
      ...(country.id.length === 2 ? [country.id, short.of(country.id) ?? ''] : []),
      ...documents.map(({ name }) => names[name]),
    ]);
  const inColumns = ({ kind }: PhotoDocument) => ['passport', 'id-card', 'visa'].includes(kind);
  const row = (country: PhotoCountry) => ({
    id: country.id,
    name: nameOf(country.id),
    search: searchOf(country, country.documents.filter(inColumns)),
    passport: cells(country, 'passport'),
    idCard: cells(country, 'id-card'),
    visa: cells(country, 'visa'),
  });

  return {
    searched: searched.map(row),
    others: others.map(row),
    checked: words.checked.replace(
      '{date}',
      dayOf(
        locale,
        idPhotoCountries
          .flatMap(({ documents }) => documents.map(({ read }) => read))
          .reduce((one, other) => (one > other ? one : other)),
      ),
    ),
    /** Only of the countries that this language searches for. The tool has all of them. */
    other: searched.flatMap((country) =>
      country.documents
        .filter((document) => !inColumns(document))
        .map((document) => ({
          country: nameOf(country.id),
          document: names[document.name],
          search: searchOf(country, [document]),
          size: cell(country, document),
        })),
    ),
  };
}
