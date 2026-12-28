import { idPhotoWords, type Locale } from '@pdf-tools/i18n';
import {
  countryNames,
  countryOrder,
  millimetresOf,
  pixelsOf,
  sizesOf,
  type Grade,
  type PhotoCountry,
  type PhotoDocument,
  type PhotoSize,
} from '@pdf-tools/tools';
import type { PhotoMeasure } from '@pdf-tools/ui/id-photo-plan.ts';
import { measureText } from '@pdf-tools/ui/photo-size-text.ts';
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
  /** Of each size on paper: in centimetres, and in pixels at 300 dpi. */
  readonly also: readonly string[];
  /** Says who stands behind the size. The page explains each. */
  readonly mark: string;
}

const marks: Readonly<Record<Grade, string>> = { A: '', B: '†', C: '*' };

export function photoTables(locale: Locale) {
  const { documents: names, tool } = idPhotoWords[locale];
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
    return and.format([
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
    };
  };
  const cells = (country: PhotoCountry, kind: PhotoDocument['kind']) =>
    country.documents
      .filter((one) => one.kind === kind)
      .map((one) => ({
        ...cell(country, one),
        ...(one.name === kind ? {} : { name: names[one.name] }),
      }));
  const row = (country: PhotoCountry) => ({
    id: country.id,
    name: nameOf(country.id),
    passport: cells(country, 'passport'),
    idCard: cells(country, 'id-card'),
    visa: cells(country, 'visa'),
  });

  return {
    searched: searched.map(row),
    others: others.map(row),
    /** Only of the countries that this language searches for. The tool has all of them. */
    other: searched.flatMap((country) =>
      country.documents
        .filter(({ kind }) => !['passport', 'id-card', 'visa'].includes(kind))
        .map((document) => ({
          country: nameOf(country.id),
          document: names[document.name],
          size: cell(country, document),
        })),
    ),
  };
}
