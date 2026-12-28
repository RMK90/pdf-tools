import type { PhotoDocumentName, PhotoNoticeId } from '@pdf-tools/i18n';

export const kinds = [
  'passport',
  'id-card',
  'visa',
  'driving-licence',
  'residence-permit',
  'citizenship-immigration',
  'health-card',
  'tax-card',
  'other-card',
  'cv',
] as const;
export type PhotoKind = (typeof kinds)[number];

export interface PhotoSize {
  readonly unit: 'mm' | 'in' | 'px';
  readonly width: number;
  readonly height: number;
  /** Dots per inch, where the authority asks for others than 300. */
  readonly dpi?: number;
}

/**
 * A: a page or document of the authority itself, read on the day given. B: an official document seen in
 * search results or read by others. C: what a company that sells photos says. Only A and B are rules;
 * C is "the size usually asked for".
 */
export type Grade = 'A' | 'B' | 'C';

export interface PhotoDocument {
  /** Once in its country. */
  readonly id: string;
  readonly kind: PhotoKind;
  readonly name: PhotoDocumentName;
  readonly size: PhotoSize;
  /** Other sizes that offices ask for, for the same document. Only of grade C, or one would be the rule. */
  readonly alternates?: readonly PhotoSize[];
  /** From the chin to the top of the head. */
  readonly head?: { readonly from: number; readonly to: number; readonly unit: 'mm' | 'percent' };
  /** Where the size of the head was read, when that was another page. */
  readonly headSource?: { readonly grade: Grade; readonly source: string; readonly read: string };
  /** Of the file, a kilobyte being 1,000 bytes. */
  readonly kilobytes?: { readonly from?: number; readonly to?: number };
  readonly isSignature?: true;
  /** The office takes no photo that people made themselves. The words are in packages/i18n. */
  readonly notHomeMade?: PhotoNoticeId;
  readonly grade: Grade;
  readonly source: string;
  readonly read: string;
}

export interface PhotoCountry {
  /** ISO 3166, or one of the two visas that people look for by themselves. */
  readonly id: string;
  readonly documents: readonly PhotoDocument[];
}
