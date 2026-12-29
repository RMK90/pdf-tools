import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../..');

/** Where the files stand. In a second worktree, they are in the first: name it in PDF_TOOLS_FILES. */
const files = process.env['PDF_TOOLS_FILES'] ?? root;
export const publicFiles = path.join(files, 'public-files');
export const spikeFiles = path.join(files, 'spike-files/word');

export interface Sample {
  readonly name: string;
  readonly file: string;
  readonly isArabic: boolean;
  /** Counted from 1. */
  readonly pages: readonly number[];
}

const made = (name: string) => path.join(spikeFiles, 'made', `${name}.pdf`);
const open = (name: string) => path.join(publicFiles, `${name}.pdf`);
const sample = (isArabic: boolean, name: string, file: string, ...pages: number[]): Sample => ({
  name,
  file,
  isArabic,
  pages,
});

/** The yardstick: ten files with Arabic text and ten others. Of a long file, the pages named here. */
export const samples: readonly Sample[] = [
  sample(true, 'made-ar', made('made-ar'), 1, 2),
  sample(true, 'constitution', open('apps-who-int-gb-bd-PDF-bd47-AR-constitution-ar-pdf'), 4),
  sample(true, 'WHA75', open('apps-who-int-gb-ebwha-pdf-files-WHA75-A75-1-ar-pdf'), 4),
  sample(true, 'WHA76', open('apps-who-int-gb-ebwha-pdf-files-WHA76-A76-4-ar-pdf'), 11),
  sample(true, 'ca9692ar', open('www-fao-org-3-ca9692ar-ca9692ar-pdf'), 21),
  sample(true, 'cb4474ar', open('www-fao-org-3-cb4474ar-cb4474ar-pdf'), 21),
  sample(true, 'p1ar', open('www-irs-gov-pub-irs-pdf-p1ar-pdf'), 1),
  sample(
    true,
    'M-618',
    open('www-uscis-gov-sites-default-files-document-guides-M-618-a-pdf'),
    21,
    30,
  ),
  sample(true, 'pub-450', open('www-wipo-int-edocs-pubdocs-ar-wipo-pub-450-2020-pdf'), 7),
  sample(true, 'pub-909', open('www-wipo-int-edocs-pubdocs-ar-wipo-pub-909-2016-pdf'), 9),
  sample(false, 'made-en', made('made-en'), 1, 2),
  sample(
    false,
    'plos',
    open(
      'journals-plos-org-plosmedicine-article-file-id-10-1371-journal-pmed-0020124-type-printable',
    ),
    2,
  ),
  sample(false, 'cpi', open('www-bls-gov-news-release-pdf-cpi-pdf'), 3, 9),
  sample(false, 'fips-197', open('nvlpubs-nist-gov-nistpubs-FIPS-NIST-FIPS-197-upd1-pdf'), 14),
  sample(
    false,
    'sp800-88',
    open('nvlpubs-nist-gov-nistpubs-SpecialPublications-NIST-SP-800-88r1-pdf'),
    42,
  ),
  sample(false, 'boe', open('www-boe-es-buscar-pdf-1978-BOE-A-1978-31229-consolidado-pdf'), 4),
  sample(false, 'basic-law', open('www-gesetze-im-internet-de-englisch-gg-englisch-gg-pdf'), 6),
  sample(false, 'ecb', open('www-ecb-europa-eu-pub-pdf-annrep-ecb-ar2022-8ae51d163b-en-pdf'), 30),
  sample(false, 'gao', open('www-gao-gov-assets-gao-23-105562-pdf'), 8, 12),
  sample(false, 'steo', open('www-eia-gov-outlooks-steo-pdf-steo-full-pdf'), 5),
];

// For mupdf-docx.py: node scripts/spikes/word/files.ts > list.json
if (process.argv[1] === import.meta.filename) console.log(JSON.stringify(samples));
