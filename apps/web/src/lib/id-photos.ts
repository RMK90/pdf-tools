import { idPhotoWords, type Locale } from '@pdf-tools/i18n';
import {
  countryNames,
  countryOrder,
  pixelsOf,
  statesRule,
  type PhotoCountry,
  type PhotoDocument,
} from '@pdf-tools/tools';
import type { PhotoMeasure } from '@pdf-tools/ui/id-photo-plan.ts';
import { measureText } from '@pdf-tools/ui/photo-size-text.ts';

export { photoLink } from './photo-link.ts';

/** The tables on the main page for ID photos (docs/tools/id-photos.md). */
export interface PhotoCell {
  /** Opens the tool with this country and document. The script of the page reads it. */
  readonly href: string;
  /** "35 × 45 mm", or in pixels where the office says pixels. */
  readonly text: string;
  /** Of the document, where the heading of the column does not say it. */
  readonly name?: string;
  /** At 300 dpi, for a size on paper. */
  readonly pixels?: string;
  /** Whether an authority says so. The others are marked. */
  readonly isRule: boolean;
}

export function photoTables(locale: Locale) {
  const { documents: names, tool } = idPhotoWords[locale];
  const nameOf = countryNames(locale);
  const { searched, others } = countryOrder(locale, nameOf);

  /** With spaces that may break, since a column is narrow on a phone. */
  const measured = (size: PhotoMeasure) =>
    measureText(locale, tool, size).replaceAll('\u00A0', ' ');
  const cell = (country: PhotoCountry, document: PhotoDocument): PhotoCell => {
    const { size } = document;
    return {
      href: `#photo=${country.id}.${document.id}`,
      text: measured(size),
      ...(size.unit === 'px' ? {} : { pixels: measured({ unit: 'px', ...pixelsOf(size) }) }),
      isRule: statesRule(document),
    };
  };
  const cells = (country: PhotoCountry, kind: PhotoDocument['kind']) =>
    country.documents
      .filter((one) => one.kind === kind)
      .map((one) => ({
        ...cell(country, one),
        ...(one.name === kind ? {} : { name: names[one.name] }),
      }));

  return {
    byCountry: [...searched, ...others].map((country) => ({
      id: country.id,
      name: nameOf(country.id),
      passport: cells(country, 'passport'),
      idCard: cells(country, 'id-card'),
      visa: cells(country, 'visa'),
    })),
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
