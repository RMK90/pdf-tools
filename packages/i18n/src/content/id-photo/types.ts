/** What a document is called. The words of each language are those that people search for there. */
export type PhotoDocumentName =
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

/** An office that takes no photo that people made themselves. */
export type PhotoNoticeId =
  'ca-passport' | 'de-documents' | 'fr-documents' | 'fr-licence' | 'fr-vitale' | 'br-passport';

/** What the tool itself says while it makes an ID photo. Loaded only by the pages that need it. */
export interface PhotoToolWords {
  readonly country: string;
  readonly document: string;
  /** In place of a document, when a plain size was chosen. */
  readonly otherSize: string;
  readonly sizes: string;
  /** "{size}" is width by height. */
  readonly mm: string;
  readonly cm: string;
  readonly inch: string;
  readonly pixels: string;
  /** With "{pixels}" and "{dpi}". */
  readonly atDpi: string;
  readonly asked: string;
  readonly usual: string;
  readonly hintLines: string;
  readonly hintPlain: string;
  readonly top: string;
  readonly chin: string;
  readonly least: string;
  readonly most: string;
  readonly form: string;
  readonly formHint: string;
  readonly unit: string;
  readonly unitPixels: string;
  readonly unitCm: string;
  readonly width: string;
  readonly height: string;
  readonly signature: string;
  /** With "{size}", and the last two with "{pixels}". */
  readonly within: string;
  readonly tooSmall: string;
  readonly tooLarge: string;
  readonly sheet: string;
  readonly paper: string;
  readonly paperPhoto: string;
  readonly paperA4: string;
  readonly fileType: string;
  /** With "{count}". */
  readonly sheetCount: string;
  readonly sheetHint: string;
  readonly sheetSave: string;
}

export interface PhotoTableWords {
  readonly byCountry: string;
  readonly other: string;
  /** Says what the sign beside a size means, and what a click on a size does. */
  readonly note: string;
  readonly country: string;
  readonly passport: string;
  readonly idCard: string;
  readonly visa: string;
  readonly document: string;
  readonly size: string;
}

export interface IdPhotoWords {
  readonly documents: Readonly<Record<PhotoDocumentName, string>>;
  readonly notices: Readonly<Record<PhotoNoticeId, string>>;
  /** The two entries that are no country. */
  readonly visas: { readonly 'us-visa': string; readonly schengen: string };
  readonly tool: PhotoToolWords;
  readonly tables: PhotoTableWords;
}
