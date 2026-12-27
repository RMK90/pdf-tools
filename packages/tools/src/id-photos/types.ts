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

/** What a document is called. Every language has its own words, see "content/id-photo" in packages/i18n. */
export type DocumentName =
  | 'passport'
  | 'passport-online'
  | 'id-card'
  | 'id-card-online'
  | 'visa'
  | 'visa-online'
  | 'driving-licence'
  | 'driving-licence-online'
  | 'residence-permit'
  | 'citizenship'
  | 'health-card'
  | 'green-card'
  | 'dv-lottery'
  | 'uscis-forms'
  | 'pr-card'
  | 'pr-card-online'
  | 'pan-photo'
  | 'pan-signature'
  | 'pan-card'
  | 'police-clearance'
  | 'carte-vitale'
  | 'transport-card'
  | 'age-card'
  | 'usual-photo'
  | 'work-card'
  | 'infantil'
  | 'credencial'
  | 'military-card'
  | 'absher'
  | 'work-permit'
  | 'emirates-id'
  | 'dni'
  | 'nie-tie';

/** Says that an office takes no photo that people made themselves, and what it is still good for. */
export type NoticeId =
  'ca-passport' | 'de-documents' | 'fr-documents' | 'fr-licence' | 'fr-vitale' | 'br-passport';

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
  readonly name: DocumentName;
  readonly size: PhotoSize;
  /** From the chin to the top of the head. */
  readonly head?: { readonly from: number; readonly to: number; readonly unit: 'mm' | 'percent' };
  /** Of the file, a kilobyte being 1,000 bytes. */
  readonly kilobytes?: { readonly from?: number; readonly to?: number };
  readonly isSignature?: true;
  readonly notHomeMade?: NoticeId;
  readonly grade: Grade;
  readonly source: string;
  readonly read: string;
}

export interface PhotoCountry {
  /** ISO 3166, or one of the two visas that people look for by themselves. */
  readonly id: string;
  readonly documents: readonly PhotoDocument[];
}
