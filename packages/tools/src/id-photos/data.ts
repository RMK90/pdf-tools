import type { PhotoDocumentName } from '@pdf-tools/i18n';
import type { PhotoDocument, PhotoKind, PhotoSize } from './types.ts';

/**
 * What offices ask for, country by country. The one place for these figures: the tool, the tables and
 * the texts of the pages all come from here. How a row gets its grade: docs/tools/id-photos.md.
 */

const size = (text: string): PhotoSize => {
  const [, width, height, unit = 'mm'] = /^([\d.]+)x([\d.]+)(in|px)?$/.exec(text) ?? [];
  if (width === undefined || height === undefined) throw new Error(`Not a size: ${text}`);
  return { unit: unit as PhotoSize['unit'], width: Number(width), height: Number(height) };
};

/** One commercial list. It says what is usually asked for, and never what the rule is. */
const LIST = {
  grade: 'C',
  source: 'https://visafoto.com/requirements',
  read: '2026-12-27',
} as const;
const official = (grade: 'A' | 'B', source: string, read = '2026-12-28') =>
  ({ grade, source, read }) as const;

type Rest = Partial<Omit<PhotoDocument, 'kind' | 'name'>>;
/** The name is the id too, unless the id says it more plainly. */
const row = (
  kind: PhotoKind,
  name: PhotoDocumentName,
  measures: string,
  { id = name, ...rest }: Rest = {},
): PhotoDocument => ({ ...LIST, id, kind, name, size: size(measures), ...rest });

const US_PHOTOS = official(
  'A',
  'https://travel.state.gov/content/travel/en/passports/how-apply/photos.html',
  '2026-12-27',
);
const DS_160 =
  'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html';
const US_HEAD = { from: 25, to: 35, unit: 'mm' } as const;
const usVisas = [
  row('visa', 'visa', '2x2in', { ...US_PHOTOS, head: US_HEAD }),
  row('visa', 'visa-online', '600x600px', {
    // Read by the planning chat: square, up to 1200 x 1200 pixels, and at most 240 kB.
    ...official('A', DS_160),
    head: { from: 50, to: 69, unit: 'percent' },
    headSource: official('B', DS_160),
    kilobytes: { to: 240 },
  }),
];

const DE_OFFICE = official(
  'B',
  'https://www.stadt-koeln.de/politik-und-verwaltung/presse/mitteilungen/27532/index.html',
);
const deDocument = {
  ...DE_OFFICE,
  head: { from: 32, to: 36, unit: 'mm' },
  notHomeMade: 'de-documents',
} as const;
const frDocument = {
  ...official('A', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F10619'),
  head: { from: 32, to: 36, unit: 'mm' },
  notHomeMade: 'fr-documents',
} as const;
const PAN = official('A', 'https://tin.tin.proteantech.in/pan/InstructionDSC.html');
const MEXICO = official('B', 'https://consulmex.sre.gob.mx/dallas/', '2026-12-27');
const BAHRAIN = official('B', 'https://www.iga.gov.bh/', '2026-12-27');

/** Documents that were looked at one by one. The first of a country is the one searched for most. */
export const detailed: Readonly<Record<string, readonly PhotoDocument[]>> = {
  US: [
    row('passport', 'passport', '2x2in', { ...US_PHOTOS, head: US_HEAD }),
    ...usVisas,
    row('residence-permit', 'green-card', '2x2in', {
      ...official('A', 'https://www.uscis.gov/sites/default/files/document/forms/i-485instr.pdf'),
      head: US_HEAD,
    }),
    row('visa', 'dv-lottery', '600x600px', {
      ...official(
        'A',
        'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos.html',
        '2026-12-27',
      ),
      kilobytes: { to: 240 },
    }),
    row('citizenship-immigration', 'citizenship', '2x2in'),
    row('citizenship-immigration', 'uscis-forms', '2x2in'),
  ],
  'us-visa': usVisas,
  schengen: [
    row('visa', 'visa', '35x45', {
      ...official(
        'A',
        'https://mzv.gov.cz/jnp/en/information_for_aliens/supporting_documents_overview/photo.html',
      ),
    }),
  ],
  GB: [
    row('passport', 'passport', '35x45', {
      ...official('A', 'https://www.gov.uk/photos-for-passports/photo-requirements'),
      head: { from: 29, to: 34, unit: 'mm' },
    }),
    row('passport', 'passport-online', '600x750px', {
      ...official('A', 'https://www.gov.uk/photos-for-passports'),
      kilobytes: { from: 50, to: 10_000 },
    }),
    row('driving-licence', 'driving-licence', '35x45'),
    row('residence-permit', 'residence-permit', '35x45'),
    row('other-card', 'transport-card', '35x45'),
  ],
  CA: [
    row('passport', 'passport', '50x70', {
      ...official(
        'A',
        'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/photos.html',
      ),
      head: { from: 31, to: 36, unit: 'mm' },
      notHomeMade: 'ca-passport',
    }),
    row('residence-permit', 'pr-card', '50x70'),
    row('residence-permit', 'pr-card-online', '1200x1680px'),
    row('citizenship-immigration', 'citizenship', '50x70'),
    row('health-card', 'health-card', '50x70'),
  ],
  AU: [
    row('passport', 'passport', '35x45', {
      ...official('B', 'https://www.passports.gov.au/passport-photos', '2026-12-27'),
      head: { from: 32, to: 36, unit: 'mm' },
    }),
    row('citizenship-immigration', 'citizenship', '35x45'),
    row('driving-licence', 'driving-licence', '35x45'),
    row('other-card', 'age-card', '35x45'),
  ],
  IN: [
    row('passport', 'passport-online', '630x810px', {
      ...official('A', 'https://hcigaborone.gov.in/'),
      head: { from: 80, to: 85, unit: 'percent' },
    }),
    row('passport', 'passport', '2x2in', {
      ...official('B', 'https://www.indianembassyberlin.gov.in/', '2026-12-27'),
    }),
    row('tax-card', 'pan-photo', '25x35', {
      ...PAN,
      size: { ...size('25x35'), dpi: 200 },
      kilobytes: { to: 20 },
    }),
    row('tax-card', 'pan-signature', '45x20', {
      ...PAN,
      size: { ...size('45x20'), dpi: 200 },
      kilobytes: { to: 10 },
      isSignature: true,
    }),
    row('tax-card', 'pan-card', '35x45', {
      ...official(
        'A',
        'https://www.pan.utiitsl.com/downloadFile?FileName=Form%2093%20Instructions.pdf',
      ),
    }),
    row('driving-licence', 'driving-licence', '35x45'),
    row('driving-licence', 'driving-licence-online', '420x525px'),
    row('other-card', 'police-clearance', '35x35'),
  ],
  // The health card first: people may take that photo themselves, and its size is a rule (owner).
  DE: [
    row('health-card', 'health-card', '35x45', {
      ...official('A', 'https://www.aok.de/pk/versichertenservice/foto-gesundheitskarte/'),
    }),
    row('driving-licence', 'driving-licence', '35x45'),
    row('id-card', 'id-card', '35x45', deDocument),
    row('passport', 'passport', '35x45', deDocument),
    row('residence-permit', 'residence-permit', '35x45', deDocument),
    row('other-card', 'transport-card', '35x45'),
  ],
  FR: [
    row('id-card', 'id-card', '35x45', frDocument),
    row('passport', 'passport', '35x45', frDocument),
    row('driving-licence', 'driving-licence', '35x45', {
      ...official('B', 'https://permisdeconduire.ants.gouv.fr/aide-et-contact/demarches-en-ligne'),
      notHomeMade: 'fr-licence',
    }),
    row('health-card', 'carte-vitale', '35x45', {
      ...official('B', 'https://didacticiel.ameli.fr/assures/ordinateur/'),
      kilobytes: { from: 50, to: 2000 },
      notHomeMade: 'fr-vitale',
    }),
    row('other-card', 'transport-card', '25x30'),
  ],
  IT: [
    row('passport', 'passport', '35x45', {
      ...official('A', 'https://www.poliziadistato.it/articolo/10301'),
    }),
    row('id-card', 'id-card', '35x45', {
      ...official(
        'A',
        'https://www.cartaidentita.interno.gov.it/richiedi/modalita-di-acquisizione-delle-foto/',
      ),
    }),
    row('driving-licence', 'driving-licence', '35x45'),
  ],
  ES: [
    row('id-card', 'dni', '26x32', {
      id: 'id-card',
      ...official('A', 'https://www.boe.es/buscar/act.php?id=BOE-A-2025-6601'),
    }),
    row('passport', 'passport', '26x32', {
      ...official('B', 'https://www.caib.es/', '2026-12-27'),
    }),
    row('driving-licence', 'driving-licence', '26x32'),
    row('residence-permit', 'nie-tie', '26x32'),
  ],
  PT: [row('residence-permit', 'residence-permit', '35x45')],
  BR: [
    row('other-card', 'usual-photo', '30x40'),
    row('driving-licence', 'driving-licence', '30x40'),
    row('other-card', 'work-card', '30x40'),
    row('passport', 'passport', '50x70', {
      ...official('A', 'https://www.gov.br/pf/pt-br/assuntos/passaporte/links/lista-geral'),
      notHomeMade: 'br-passport',
    }),
  ],
  MX: [
    row('other-card', 'infantil', '25x30', MEXICO),
    row('passport', 'passport', '35x45', MEXICO),
    row('other-card', 'credencial', '35x50', {
      ...official('B', 'https://www.upibi.ipn.mx/', '2026-12-27'),
    }),
    row('other-card', 'military-card', '35x45'),
  ],
  MA: [row('residence-permit', 'residence-permit', '35x45')],
  SA: [
    row('id-card', 'id-card', '40x60'),
    row('id-card', 'absher', '480x640px'),
    row('other-card', 'work-permit', '40x60'),
  ],
  AE: [
    row('id-card', 'emirates-id', '35x45', {
      ...official('B', 'https://icp.gov.ae/wp-content/uploads/2021/11/icao_english.pdf'),
    }),
    row('passport', 'passport', '35x45', {
      ...official('A', 'https://icp.gov.ae/en/faq/'),
    }),
    row('residence-permit', 'residence-permit', '40x60'),
    row('driving-licence', 'driving-licence', '40x60'),
  ],
  BH: [
    row('id-card', 'id-card', '40x60', BAHRAIN),
    row('id-card', 'id-card-online', '933x1244px', { ...BAHRAIN, kilobytes: { to: 2000 } }),
  ],
  TR: [
    row('residence-permit', 'residence-permit', '50x60'),
    row('driving-licence', 'driving-licence', '50x60'),
  ],
  PK: [
    row('id-card', 'id-card', '35x45'),
    row('id-card', 'id-card-online', '350x467px'),
    row('driving-licence', 'driving-licence', '35x45'),
  ],
  PH: [row('driving-licence', 'driving-licence', '1x1in')],
  CN: [row('driving-licence', 'driving-licence', '22x32')],
  CO: [row('other-card', 'usual-photo', '30x40')],
};

/**
 * Passport, ID card and visa of every country in the list. Several sizes where it names several. What it
 * calls the ID card of CA, MX, US and GB is another document, which is above.
 */
export const listed: Readonly<Record<string, string>> = {
  AF: '50x50 40x45 | 30x40 | -',
  DZ: '35x45 | 35x45 | -',
  AR: '40x40 | 40x40 | -',
  AM: '- | 30x40 | -',
  AU: '35x45 | - | 35x45 1200x1600px',
  AT: '35x45 | 35x45 | -',
  AZ: '- | 30x40 | -',
  BS: '2x2in 480x640px | - | -',
  BH: '40x60 | 240x320px | -',
  BD: '40x50 | - | -',
  BB: '50x50 | - | -',
  BY: '40x50 | - | -',
  BE: '35x45 | 35x45 | -',
  BZ: '2x2in | - | -',
  BJ: '35x45 | - | -',
  BT: '35x45 | - | -',
  BO: '40x50 | 30x30 | -',
  BW: '30x40 | - | -',
  BR: '50x70 | 30x40 | 431x531px 2x2in',
  BN: '40x52 | - | -',
  BG: '35x45 | 35x45 | -',
  BF: '35x45 | - | -',
  KH: '40x60 | - | -',
  CM: '35x45 40x40 40x50 2x2in | - | -',
  CA: '50x70 | - | 35x45',
  TD: '50x50 | - | -',
  CL: '45x45 | - | -',
  CN: '33x48 | 26x32 | 33x48 420x560px',
  CO: '- | 40x50 | -',
  CD: '35x45 | - | -',
  CG: '35x45 40x40 2x2in | - | -',
  CR: '50x50 | 40x45 30x35 | -',
  HR: '35x45 | 35x45 | -',
  CY: '40x50 | 35x45 | -',
  CZ: '35x45 | 35x45 | -',
  DK: '35x45 | 35x45 | -',
  DJ: '35x35 | 35x35 | -',
  DM: '38x45 | - | -',
  DO: '2x2in | - | -',
  EG: '40x60 | - | 40x60 2x2in',
  EE: '40x50 | 40x50 | -',
  ET: '30x40 | - | -',
  FJ: '35x45 | - | -',
  FI: '36x47 | 36x47 | -',
  FR: '35x45 | 35x45 | 35x45',
  GE: '35x45 | 35x45 | -',
  DE: '35x45 | 35x45 | 35x45',
  GH: '35x45 | - | -',
  GR: '40x60 | 36x36 | -',
  GD: '1.5x2in | - | -',
  GT: '26x32 | - | -',
  GY: '26x32 35x45 | - | -',
  HK: '40x50 | 40x50 | -',
  HU: '35x45 | 35x45 | -',
  IS: '35x45 | 35x45 | -',
  IN: '2x2in 35x45 | - | 2x2in 190x190px',
  ID: '2x2in | - | 30x40 35x45 40x60 2x2in',
  IQ: '35x45 50x50 | 35x45 | -',
  IE: '35x45 715x951px | - | -',
  IT: '35x45 | 35x45 | -',
  JM: '35x45 | - | -',
  JP: '35x45 | 35x45 | 45x45 35x45 2x2in',
  JO: '35x45 | 35x45 | -',
  KZ: '35x45 | 35x45 | -',
  KE: '2x2in 35x45 | 35x45 | 500x500px',
  KW: '40x60 | 40x60 | -',
  KG: '40x60 | - | -',
  LA: '40x60 | - | -',
  LV: '35x45 | - | -',
  LB: '35x45 | 35x45 | -',
  LR: '35x45 | - | -',
  LY: '40x60 | 40x60 | -',
  LI: '35x45 | 35x45 | -',
  LT: '40x60 35x45 | 40x60 | -',
  LU: '35x45 | - | -',
  MO: '35x45 | 35x45 | -',
  MG: '40x40 | 40x40 | -',
  MW: '35x45 | - | -',
  MY: '35x50 | - | -',
  MV: '35x45 | - | -',
  MT: '30x40 35x45 | - | -',
  MR: '35x45 | 35x45 | -',
  MU: '35x45 | - | -',
  MX: '35x45 | - | -',
  MD: '- | 30x40 | 35x45',
  MN: '35x45 413x531px | 40x60 | 30x40',
  ME: '- | - | 35x45',
  MA: '35x45 | 35x45 | 35x45',
  MZ: '- | - | 35x45',
  MM: '35x45 | - | 38x46 38x48 2x2in',
  NA: '37x52 2x2in | - | 37x52 35x45',
  NP: '35x45 | - | 35x45 2x2in',
  NL: '35x45 | 35x45 | 35x45',
  NZ: '35x45 900x1200px | 35x45 | 35x45 900x1200px',
  NI: '40x50 | - | -',
  NE: '- | - | 2x2in',
  NG: '35x45 600x800px | - | 35x45',
  NO: '35x45 | - | 35x45',
  OM: '40x60 | 40x60 | 40x60',
  PK: '35x45 | 35x45 | 35x45 2x2in',
  PS: '35x45 | 35x45 | 30x40',
  PA: '35x45 | - | 2x2in',
  PG: '35x45 | 35x45 | -',
  PY: '35x45 | - | 50x50',
  PE: '- | 35x45 | 35x45 2x2in',
  PH: '35x45 | - | 35x45 2x2in',
  PL: '35x45 | 35x45 | 35x45',
  PT: '35x45 | 32x32 30x40 | 35x45 30x40',
  QA: '38x48 2x2in | 38x48 | 38x48',
  RO: '35x45 | 30x40 | 30x40',
  RU: '35x45 | 30x40 | 35x45 450x600px',
  RW: '- | - | 2x2in',
  SA: '40x60 | 40x60 | 2x2in 200x200px',
  RS: '50x50 | - | 35x45',
  SC: '35x45 | - | -',
  SL: '- | - | 35x45',
  SG: '35x45 400x514px | 35x45 | 35x45 400x514px',
  SK: '- | 30x35 | 30x35',
  SI: '35x45 | 35x45 | 35x45',
  SO: '- | 40x60 | 35x45',
  ZA: '35x45 | 35x45 | 35x45',
  KR: '35x45 | 35x45 | 35x45',
  ES: '26x32 | 26x32 | 35x45 2x2in',
  LK: '35x45 | 35x45 | 35x45',
  SD: '40x50 | 40x50 | 40x50',
  SR: '35x45 35x50 | - | 35x45',
  SE: '35x45 | 35x45 | 35x45',
  CH: '35x45 | 35x45 | 35x45',
  SY: '40x60 40x40 2x2in | 40x60 | 40x60',
  TW: '35x45 2x2in | 2x2in 25x30 | 35x45',
  TJ: '35x45 | - | 50x60',
  TZ: '40x45 | - | 40x45',
  TH: '- | - | 40x60 35x45 2x2in',
  TG: '35x45 | - | 35x45',
  TN: '35x45 | 35x45 | 35x45',
  TR: '50x60 | 50x60 | 50x60',
  TM: '30x40 | - | 50x60',
  UG: '2x2in | - | 2x2in',
  UA: '35x45 | - | 30x40 450x600px',
  AE: '40x60 | 40x60 35x45 | 43x55 300x369px 2x2in',
  GB: '35x45 | - | 35x45',
  US: '2x2in | - | 2x2in 600x600px',
  UZ: '35x45 | 35x45 | 35x45',
  VE: '- | - | 30x40',
  VN: '40x60 30x40 | 30x40 | 40x60 2x2in',
  YE: '40x60 | 40x60 | 40x60',
  ZM: '38x51 | - | 35x45 2x2in',
  ZW: '35x45 | - | 35x45',
};

/** The rows of the list for a country, without the kinds that were looked at one by one. */
export function listedRows(country: string, known: readonly PhotoDocument[]): PhotoDocument[] {
  const columns = (listed[country] ?? '- | - | -').split(' | ');
  return (['passport', 'id-card', 'visa'] as const).flatMap((kind, column) => {
    if (known.some((document) => document.kind === kind && document.name !== 'dv-lottery'))
      return [];
    const sizes = (columns[column] ?? '-').split(' ').filter((text) => text !== '-');
    // A size in pixels is for an upload, which is another way to hand the photo in.
    return [
      { name: kind, own: sizes.filter((text) => !text.endsWith('px')) },
      { name: `${kind}-online` as const, own: sizes.filter((text) => text.endsWith('px')) },
    ].flatMap(({ name, own: [first, ...others] }) =>
      first === undefined
        ? []
        : [row(kind, name, first, others.length === 0 ? {} : { alternates: others.map(size) })],
    );
  });
}
