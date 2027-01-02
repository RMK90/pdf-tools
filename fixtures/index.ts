import { arabicLines, generateArabicPdf, type Line } from './arabic.ts';
import { collisionPdf } from './collisions.ts';
import {
  colourScanPdf,
  masksPdf,
  mixedLines,
  mixedPdf,
  optimisedPdf,
  photosPdf,
} from './compress.ts';
import { damage, damageKinds } from './damaged.ts';
import { encryptedPdf, type EncryptionMethod } from './encrypted.ts';
import { formLooksPdf } from './form-looks.ts';
import { formPagesPdf } from './form-pages.ts';
import { formPdf } from './forms.ts';
import { geometryPdf } from './geometry.ts';
import { imagesPdf, scannedPdf, scannedText } from './images.ts';
import { collect, generatePdf } from './pdf.ts';
import { marksPdf } from './marks.ts';
import { detailedFormPdf, xfaFormPdf } from './more-forms.ts';
import { propertiesPdf } from './properties.ts';
import { structurePdf } from './structure.ts';

export interface Fixture {
  readonly name: string;
  readonly make: () => Uint8Array<ArrayBuffer>;
  readonly password?: string;
  /** Why the engine cannot open it. */
  readonly error?: 'corrupt';
  /** What a person would type when reading the document. */
  readonly text?: string;
}

/** Holds everything that separates values in lists, option strings and spreadsheets. */
export const AWKWARD_PASSWORD = 'a,b;c="d" كلمة';

const encrypted = (name: string, method: EncryptionMethod, password: string): Fixture => ({
  name: `encrypted-${name}`,
  password,
  make: () => encryptedPdf({ method, user: password, owner: 'owner' }),
});

const lines = (name: string, isWanted: (line: string) => boolean): Fixture => {
  const chosen: Line[] = arabicLines.filter(({ source }) => isWanted(source));
  return {
    name: `text-${name}`,
    text: chosen.map(({ source }) => source).join('\n'),
    make: () => collect(generateArabicPdf(chosen, 'letters')),
  };
};

/** Every small synthetic document. Made on demand, never committed. */
export const fixtures: readonly Fixture[] = [
  {
    name: 'plain',
    make: () => collect(generatePdf({ kind: 'mixed', pages: 3, bytes: 60_000, label: 'Plain' })),
  },
  encrypted('rc4-40', 'rc4-40', 'secret'),
  encrypted('rc4-128', 'rc4-128', 'secret'),
  encrypted('aes-128', 'aes-128', 'secret'),
  encrypted('aes-256', 'aes-256', 'secret'),
  encrypted('awkward-password', 'aes-256', AWKWARD_PASSWORD),
  {
    name: 'encrypted-owner-only',
    make: () => encryptedPdf({ method: 'aes-128', user: '', owner: 'owner', allow: ['print'] }),
  },
  ...damageKinds.map((kind) => ({
    name: `damaged-${kind}`,
    make: () => damage(kind),
    ...(kind === 'truncated-in-dictionary' ? { error: 'corrupt' as const } : {}),
  })),
  { name: 'forms', make: formPdf },
  { name: 'form-pages', make: formPagesPdf },
  { name: 'form-detailed', make: detailedFormPdf },
  { name: 'form-looks', make: formLooksPdf },
  { name: 'form-xfa', make: () => xfaFormPdf('with-fields') },
  { name: 'form-xfa-only', make: () => xfaFormPdf('only') },
  { name: 'structure', make: structurePdf },
  { name: 'marks', make: marksPdf },
  { name: 'properties', make: () => propertiesPdf('list') },
  { name: 'properties-xmp', make: () => propertiesPdf('xmp') },
  { name: 'collision-first', make: () => collisionPdf('first') },
  { name: 'collision-second', make: () => collisionPdf('second') },
  { name: 'geometry', make: geometryPdf },
  { name: 'images', make: imagesPdf },
  { name: 'scanned', make: () => scannedPdf(2), text: scannedText(2) },
  // For compression: photographs, a colour scan, text with a photograph, a file that is small
  // already, and masks with CMYK and 1-bit pictures.
  { name: 'photos', make: photosPdf },
  { name: 'scan-colour', make: colourScanPdf },
  { name: 'mixed', make: mixedPdf, text: mixedLines.join('\n') },
  { name: 'optimised', make: optimisedPdf },
  { name: 'masks', make: masksPdf },
  lines('arabic', (line) => !/[A-Za-z0-9\u0660-\u0669\p{Mn}]/u.test(line)),
  lines('mixed', (line) => /[A-Za-z]/.test(line)),
  lines('arabic-digits', (line) => /[\u0660-\u0669]/.test(line)),
  lines('diacritics', (line) => /\p{Mn}/u.test(line)),
];

export function fixture(name: string): Fixture {
  const found = fixtures.find((item) => item.name === name);
  if (found === undefined) throw new Error(`There is no fixture "${name}"`);
  return found;
}
