import {
  markContent,
  marks,
  things,
  type CompressSettings,
  type FlattenSettings,
  type FormValues,
  type MergeOptions,
  type PageAnnotation,
  type RecognisedText,
  type SizeSettings,
  type StampPlace,
} from '@pdf-tools/pdf-core';
import { comparedContracts } from '../../../fixtures/compare.ts';
import { SECRET_BOX, secretPdf } from '../../../fixtures/redact.ts';
import { layouts } from '../../../fixtures/layouts.ts';
import { blocksPdf } from '../../../fixtures/blocks.ts';
import { freeTablesPdf } from '../../../fixtures/free-tables.ts';
import { boxedCases, boxedPdf } from '../../../fixtures/boxed.ts';
import { brokenArabicPdf, brokenKind, brokenKinds } from '../../../fixtures/broken-arabic.ts';
import { hardPages, hardPdf } from '../../../fixtures/hard-to-read.ts';
import { harderCases, hiddenCases, innocentCases, layerCases } from '../../../fixtures/hidden.ts';
import { damageCases } from '../../../fixtures/damage-cases.ts';
import { fieldsPng, photoJpeg } from '../../../fixtures/pictures.ts';
import { printedPages, printedPdf } from '../../../fixtures/printed-page.ts';
import { AWKWARD_PASSWORD, fixture, fixtures } from '../../../fixtures/index.ts';
import { layerCases as textLayers } from '../../../fixtures/text-layer.ts';
import { namedFontPdf } from '../../../fixtures/office.ts';
import { linePages, linesPdf } from '../../../fixtures/letters-invoices.ts';
import { excelPdf } from '../../../fixtures/excel.ts';
import { tableEdgesPdf } from '../../../fixtures/table-edges.ts';
import { wordPdf } from '../../../fixtures/word.ts';
import { PdfBuilder } from '../../../fixtures/builder.ts';
import { readerPdf } from '../../../fixtures/reader.ts';
import readArabic from '../../../fixtures/recognised/report-arabic.json' with { type: 'json' };
import readEnglish from '../../../fixtures/recognised/report-english.json' with { type: 'json' };
import type { Operation, PlannedPage, SuiteInput } from './suite.ts';

/** What a file holds is known only as far as its types go. A test holds it to the contract. */
const pagesOf = (recorded: unknown) => (recorded as RecognisedText).pages;

export interface GoldenCase {
  readonly name: string;
  readonly operation: Operation;
  readonly inputs: () => SuiteInput[];
}

const inputs = (names: readonly string[]) => () =>
  names.map((name) => {
    const { make, password } = fixture(name);
    return { bytes: make(), password };
  });

/** How large people see the pages of the fixture "geometry", in points. */
const GEOMETRY = [
  [595, 842],
  [792, 612],
  [420, 595],
  [842, 595],
  [595, 842],
  [842, 595],
  [200, 300],
  [300, 400],
] as const;
type Four = readonly [number, number, number, number];
const shareOfPage = ([width, height]: readonly [number, number], [x, y, w, h]: Four): Four => [
  x * width,
  y * height,
  w * width,
  h * height,
];

const merge = (names: readonly string[], options?: MergeOptions): GoldenCase => ({
  name: ['merge', ...(options ? [options.outline] : []), ...names].join('-'),
  operation: { type: 'merge', ...(options ? { options } : {}) },
  inputs: inputs(names),
});

const filledIn = {
  name: 'Zoë – 12 €',
  الاسم: 'محمد بن علي',
  agree: '',
  size: 'Large',
  country: ['Qatar'],
  colours: ['Red'],
};

/** What each box of text says. The file has to give back exactly this, see test/add-text.test.ts. */
export const typedTexts = [
  { text: 'Full name: Zoë Ünal', align: 'start' },
  { text: 'الاسم الكامل: محمد بن علي', align: 'start' },
  { text: 'افتح ملف PDF باستخدام Chrome (12) الآن', align: 'start' },
  { text: 'كَتَبَ مُحَمَّدٌ لا إلى الأَبَد', align: 'start' },
  { text: 'رقم 1234 و ١٢٣٤', align: 'start' },
  { text: 'Street 12\nشارع ١٢\nDoha', align: 'start' },
  { text: 'one\nand a longer line', align: 'center' },
  { text: 'واحد\nوسطر أطول منه', align: 'end' },
] as const;

/** The pairs that are drawn as one letter, beside numbers, a date and Latin words. */
export const pairTexts = [
  { text: 'لا يمكن إلغاء الطلب الآن', align: 'start' },
  { text: 'فلا ولأجل وللإبلاغ وللآباء', align: 'start' },
  { text: 'الأستاذ Karim Haddad رقم 12345', align: 'start', bold: true },
  { text: 'بتاريخ 29/12/2026 الإجمالي ١٢٣', align: 'start' },
] as const;

/** The same page with bold and regular boxes: Arabic, Latin and mixed lines. */
export const boldTexts = [
  { text: 'الاسم الكامل: محمد بن علي', align: 'start', bold: true },
  { text: 'Full name: Zoë Ünal', align: 'start', bold: true },
  { text: 'افتح ملف PDF باستخدام Chrome (12) ١٢', align: 'start', bold: true },
  { text: 'الاسم الكامل: محمد بن علي', align: 'start' },
  { text: 'Full name: Zoë Ünal', align: 'start' },
  { text: 'كَتَبَ لا إله\nand a second line', align: 'center', bold: true },
] as const;

/** Each has a file in packages/golden/golden, which Node and every browser must match. */
export const goldenCases: readonly GoldenCase[] = [
  ...fixtures
    .filter(({ error }) => error === undefined)
    .map(({ name }) => ({ name, operation: { type: 'save' } as const, inputs: inputs([name]) })),
  ...[
    ['plain', 'structure', 'forms'],
    ['geometry', 'images', 'scanned'],
    ['text-arabic', 'text-mixed'],
    // Both use the same names for fields, destinations and fonts.
    ['collision-first', 'collision-second'],
    ['forms', 'forms'],
    ['encrypted-aes-256', 'structure'],
    // Opens without a password, so it is used as it is, whatever its limits.
    ['encrypted-owner-only', 'plain'],
  ].map((names) => merge(names)),
  merge(['structure', 'plain'], { outline: 'nest', titles: ['Structure', 'ملف بلا إشارات'] }),
  merge(['structure', 'plain'], { outline: 'none' }),
  // The page tools: some pages of one or more files, in a new order, maybe turned.
  pages('reordered', ['form-pages'], [2, 0, 1]),
  pages('one-page-of-a-field-on-two', ['form-pages'], [1]),
  pages('without-the-first-chapter', ['structure'], [2, 3]),
  pages('without-a-linked-page', ['structure'], [0, 1, 3]),
  pages(
    'turned',
    ['structure'],
    [
      [0, 90],
      [1, 180],
      [2, 270],
      [3, 0],
    ],
  ),
  pages('from-two-files', ['structure', 'form-pages'], [[0, 3], { input: 1, page: 1 }, [0, 0]]),
  pages('encrypted', ['encrypted-aes-256'], [[0, 90]]),
  // The password rule (D-043): from RC4 to AES-256, with the same password.
  pages('encrypted-rc4', ['encrypted-rc4-40'], [0]),
  // Split plans (D-044): each part is one file of its pages in the order of the document. Two
  // neighbouring parts, a part of pages apart, and a later part listed first, from one file.
  pages('split-first-of-two-neighbours', ['structure'], [0, 1]),
  pages('split-second-of-two-neighbours', ['structure'], [2, 3]),
  pages('split-pages-apart', ['structure'], [0, 2]),
  pages('split-later-part-first', ['form-pages'], [1, 2]),
  // Reorder with turns and a deletion together (D-045).
  pages(
    'reordered-turned-without-one',
    ['structure'],
    [
      [3, 90],
      [0, 0],
      [2, 180],
    ],
  ),
  pages('split-part-encrypted', ['encrypted-aes-128'], [1]),
  // The parts of a split are made in one call.
  {
    name: 'parts-second-of-three',
    operation: { type: 'parts', groups: [[0, 1], [2, 3], [1]], part: 1 },
    inputs: inputs(['structure']),
  },
  {
    name: 'parts-by-size',
    operation: { type: 'parts-by-size', maxBytes: 45_000, part: 1 },
    inputs: inputs(['plain']),
  },
  // Compression: structure and text stay, pictures shrink (docs/tools/compress.md).
  compress('structure', { preset: 'balanced' }),
  compress('forms', { preset: 'strong' }),
  compress('photos', { preset: 'light' }),
  compress('mixed', { preset: 'balanced' }),
  compress('masks', { preset: 'strong' }),
  compress('scan-colour', { preset: 'balanced' }),
  compress('scanned', { preset: 'strong' }),
  compress('mixed', { preset: 'balanced', grayscale: true }, 'grey'),
  compress('structure', { preset: 'balanced', stripMetadata: true }, 'stripped'),
  compress('encrypted-aes-256', { preset: 'balanced' }),
  toSize('photos', { target: 400_000 }),
  toSize('scan-colour', { target: 12_000, rasterise: true }, 'as-pictures'),
  // Locking and unlocking (docs/tools/protection.md). Everything else in the file stays.
  protect('structure', 'secret'),
  protect('forms', 'كلمة سرّ 🔐'),
  protect('encrypted-rc4-128', AWKWARD_PASSWORD),
  protect('plain', '  two  words ', { print: true, copy: true, edit: true }),
  ...['rc4-40', 'rc4-128', 'aes-128', 'aes-256', 'awkward-password', 'owner-only'].map((name) =>
    unlock(`encrypted-${name}`),
  ),
  unlock('structure'),
  // Files that the engine opens by itself, that it does not, and that lost something for good.
  ...['wrong offsets', 'list of pages lost', 'cut in half', 'locked, wrong offsets'].map(repair),
  // Reading order (docs/tools/pdf-to-text.md): both directions, shapes for letters, turned pages.
  ...['text-arabic', 'text-mixed', 'text-arabic-digits', 'geometry', 'encrypted-aes-256'].map(
    (name): GoldenCase => ({
      name: `read-text-${name.replace('text-', '')}`,
      operation: { type: 'read-text' },
      inputs: inputs([name]),
    }),
  ),
  // A font that draws dots by themselves, as a browser prints it: only labels name its letters.
  {
    name: 'read-text-labels',
    operation: { type: 'read-text' },
    inputs: () => [{ bytes: brokenArabicPdf(brokenKind('printed-dots')) }],
  },
  // The same where the table names the shapes without their dots, and with vowel marks.
  {
    name: 'read-text-labels-dots',
    operation: { type: 'read-text' },
    inputs: () => [{ bytes: brokenArabicPdf(brokenKind('printed-bare')) }],
  },
  // Pages of public files that were read wrong, made small, for people and for the writer of Word files.
  ...hardPages.flatMap((page) =>
    (['read-text', 'blocks'] as const).map((type): GoldenCase => ({
      name: `${type}-hard-${page.name}`,
      operation: { type },
      inputs: () => [{ bytes: hardPdf(page) }],
    })),
  ),
  // Two versions of a file (docs/tools/compare.md): words, a drawing, a page put in, and Arabic.
  {
    name: 'compare-contract',
    operation: { type: 'compare' },
    inputs: () => comparedContracts().map((bytes) => ({ bytes })),
  },
  {
    name: 'compare-arabic',
    operation: { type: 'compare' },
    inputs: inputs(['text-arabic', 'text-mixed']),
  },
  // What is under a mark goes (docs/tools/redact.md): the words, and all else the file says.
  {
    name: 'redact-secret',
    operation: { type: 'redact', marks: [{ page: 0, box: SECRET_BOX }] },
    inputs: () => [{ bytes: secretPdf() }],
  },
  ...['text-arabic', 'geometry', 'forms', 'encrypted-aes-256'].map((name): GoldenCase => ({
    name: `redact-${name.replace('text-', '')}`,
    operation: {
      type: 'redact',
      marks: [{ page: 0, box: { x: 0.3, y: 0.05, width: 0.35, height: 0.2 } }],
    },
    inputs: inputs([name]),
  })),
  // What the editor shows to read (docs/tools/edit-pdf-reader.md): words, links and bookmarks.
  {
    name: 'reader-links-and-arabic',
    operation: { type: 'reader' },
    inputs: () => [{ bytes: readerPdf() }],
  },
  ...['geometry', 'text-mixed', 'encrypted-aes-256'].map((name): GoldenCase => ({
    name: `reader-${name}`,
    operation: { type: 'reader' },
    inputs: inputs([name]),
  })),
  // What pages do not show (docs/tools/inspect.md): each kind by itself, and a copy without it.
  ...[...hiddenCases, ...harderCases, ...layerCases, ...innocentCases].map(
    ({ name, make }): GoldenCase => ({
      name: `inspect-${name}`,
      operation: { type: 'inspect', choices: things },
      inputs: () => [{ bytes: make() }],
    }),
  ),
  // A box that fits the letters tightly, in four colours and thirteen heights, over three fonts.
  ...boxedCases.map((one): GoldenCase => ({
    name: `inspect-boxed-${one.name}`,
    operation: { type: 'inspect', choices: things },
    inputs: () => [{ bytes: boxedPdf(one).bytes }],
  })),
  ...['text-arabic', 'geometry', 'forms', 'encrypted-aes-256'].map((name): GoldenCase => ({
    name: `inspect-${name.replace('text-', '')}`,
    operation: {
      type: 'inspect',
      choices: things.filter((thing) => thing !== 'answers' && thing !== 'web-links'),
    },
    inputs: inputs([name]),
  })),
  // Arabic text that comes out broken, each way by itself (docs/tools/repair-arabic.md).
  ...brokenKinds.map((kind): GoldenCase => ({
    name: `repair-arabic-${kind.name}`,
    operation: { type: 'repair-arabic' },
    inputs: () => [{ bytes: brokenArabicPdf(kind) }],
  })),
  // Whole pages as Chrome prints them on A4: paragraphs in Cairo, and one with a table and a list.
  ...printedPages.map((page): GoldenCase => ({
    name: `repair-arabic-printed-${page.name}`,
    operation: { type: 'repair-arabic' },
    inputs: () => [{ bytes: printedPdf(page) }],
  })),
  ...['text-arabic', 'geometry', 'forms', 'encrypted-aes-256'].map((name): GoldenCase => ({
    name: `repair-arabic-${name.replace('text-', 'not-in-file-')}`,
    operation: { type: 'repair-arabic' },
    inputs: inputs([name]),
  })),
  // Recognised text over scans, unseen (docs/tools/text-layer.md).
  ...textLayers.map(({ name, make, recognised, password }): GoldenCase => ({
    name: `text-layer-${name}`,
    operation: { type: 'text-layer', recognised },
    inputs: () => [{ bytes: make(), password }],
  })),
  // What a Word file needs (docs/tools/pdf-to-blocks.md): by the places of the letters, and by the tags.
  ...[false, true].flatMap((isArabic) =>
    [false, true].map((isTagged): GoldenCase => ({
      name: `blocks-${isArabic ? 'arabic' : 'english'}-${isTagged ? 'tags' : 'places'}`,
      operation: { type: 'blocks' },
      inputs: () => [{ bytes: blocksPdf({ isArabic, isTagged }) }],
    })),
  ),
  // A table that neither a line nor a tag shows, and contents that are none.
  ...[false, true].map((isArabic): GoldenCase => ({
    name: `blocks-free-table-${isArabic ? 'arabic' : 'english'}`,
    operation: { type: 'blocks' },
    inputs: () => [{ bytes: freeTablesPdf(isArabic) }],
  })),
  // A total below the lines, a first row without figures, headings over several columns, upright names.
  ...[false, true].flatMap((isArabic): GoldenCase[] => {
    const language = isArabic ? 'arabic' : 'english';
    const inputs = () => [{ bytes: tableEdgesPdf(isArabic) }];
    return [
      { name: `blocks-table-edges-${language}`, operation: { type: 'blocks' }, inputs },
      {
        name: `excel-table-edges-${language}`,
        operation: { type: 'excel', what: 'tables', together: 'All tables' },
        inputs,
      },
    ];
  }),
  ...['geometry', 'forms', 'scanned', 'encrypted-aes-256', 'text-mixed'].map(
    (name): GoldenCase => ({
      name: `blocks-${name.replace('text-', '')}`,
      operation: { type: 'blocks' },
      inputs: inputs([name]),
    }),
  ),
  // How the pages look, too: headers and footers, places, shades and lines of tables, fonts.
  ...(['letter', 'letter-arabic', 'bill', 'benefits', 'paper'] as const).map(
    (name): GoldenCase => ({
      name: `blocks-layout-${name}`,
      operation: { type: 'blocks', keepsLayout: true },
      inputs: () => [{ bytes: layouts[name]() }],
    }),
  ),
  // Word files (docs/tools/pdf-to-word.md), also of a file with a password, and none of a scan.
  ...[false, true].map((isArabic): GoldenCase => ({
    name: `word-${isArabic ? 'arabic' : 'english'}`,
    operation: { type: 'word' },
    inputs: () => [{ bytes: wordPdf({ isArabic }) }],
  })),
  ...['scanned', 'encrypted-aes-256'].map((name): GoldenCase => ({
    name: `word-${name}`,
    operation: { type: 'word' },
    inputs: inputs([name]),
  })),
  // The same with the look of the pages: every word on its page, none lost and none twice.
  ...(['letter', 'letter-arabic', 'bill', 'benefits', 'paper'] as const).map(
    (name): GoldenCase => ({
      name: `word-layout-${name}`,
      operation: { type: 'word', keepsLayout: true },
      inputs: () => [{ bytes: layouts[name]() }],
    }),
  ),
  // Excel files (docs/tools/pdf-to-excel.md), alike.
  ...[false, true].flatMap((isArabic) =>
    (['tables', 'rows'] as const).map((what): GoldenCase => ({
      name: `excel-${what}-${isArabic ? 'arabic' : 'english'}`,
      operation: { type: 'excel', what },
      inputs: () => [{ bytes: excelPdf({ isArabic }) }],
    })),
  ),
  ...['scanned', 'encrypted-aes-256'].map((name): GoldenCase => ({
    name: `excel-${name}`,
    operation: { type: 'excel', what: 'rows' },
    inputs: inputs([name]),
  })),
  // Pages that were read from their images (docs/tools/scan-to-word.md): two of one language, or one
  // after a page with text of its own. How they were read is recorded, so nothing is read here.
  ...[
    { name: 'english', own: [], recognised: pagesOf(readEnglish) },
    { name: 'arabic', own: [], recognised: pagesOf(readArabic) },
    {
      name: 'mixed',
      own: ['This page has text of its own.', 'It is not read.'],
      recognised: pagesOf(readEnglish)
        .slice(1)
        .map((page) => ({ ...page, page: 1 })),
    },
  ].map(({ name, own, recognised }): GoldenCase => ({
    name: `word-read-${name}`,
    operation: { type: 'word', recognised },
    inputs: () => {
      const file = new PdfBuilder();
      file.addPage({ text: own });
      file.addPage();
      return [{ bytes: file.build() }];
    },
  })),
  // Text and lines on pages (docs/tools/stamps.md), also on turned and cropped ones.
  ...['plain', 'structure', 'geometry', 'encrypted-aes-256', 'forms'].map(stamp),
  // Lines, boxes, notes and stamps over pages (docs/tools/edit-pdf-draw.md).
  ...['plain', 'structure', 'geometry', 'encrypted-aes-256', 'forms'].map(annotate),
  // Marks along words, and the marks that a file has (docs/tools/edit-pdf-marks.md).
  ...['plain', 'geometry'].map(markWords),
  {
    name: 'change-marks',
    operation: {
      type: 'change-marks',
      changes: [
        { page: 0, kind: 'highlight', color: [0.65, 0.86, 1], text: 'Recoloured' },
        { page: 0, kind: 'caret', isRemoved: true },
        { page: 0, kind: 'box', by: [-20, 30], color: [0, 0.3, 0.8] },
        { page: 0, kind: 'arrow', by: [10, 10] },
        { page: 1, kind: 'note', isRemoved: true },
      ],
    },
    inputs: inputs(['marks']),
  },
  // Text that people type (docs/tools/add-text.md), on pages of every kind.
  ...['plain', 'structure', 'geometry', 'encrypted-aes-256', 'forms'].map((name) => addText(name)),
  addText('plain', boldTexts, 'bold-plain'),
  addText('plain', pairTexts, 'pairs-plain'),
  // What the tools with a switch for bold write (docs/tools/stamps.md), in both scripts.
  boldStamp(
    'watermark',
    [{ text: 'سري - Draft ١٢', size: 48, color: [0.73, 0.11, 0.11], direction: 'rtl' }],
    [{ at: [300, 300], anchor: [0.5, 0.5], size: [240, 48], rotation: -53, opacity: 0.3 }],
  ),
  boldStamp(
    'page-numbers',
    [
      { text: 'صفحة ١٢٣ من ٤٥٦', size: 11, color: [0.1, 0.1, 0.1], direction: 'rtl' },
      { text: 'Page 7 of 890', size: 11, color: [0.1, 0.1, 0.1], direction: 'ltr' },
    ],
    [
      { at: [150, 28], anchor: [0.5, 0] },
      { at: [150, 380], anchor: [0.5, 1] },
    ],
  ),
  boldStamp(
    'header-footer',
    [
      { text: 'تقرير PDF السنوي', size: 10, color: [0.1, 0.1, 0.1], direction: 'rtl' },
      { text: '٢٥ ديسمبر ٢٠٢٦', size: 10, color: [0.1, 0.1, 0.1], direction: 'rtl' },
      { text: 'Annual report: Zoë', size: 10, color: [0.1, 0.1, 0.1], direction: 'ltr' },
      { text: '1 / 3', size: 10, color: [0.1, 0.1, 0.1], direction: 'ltr' },
    ],
    [
      { at: [280, 28], anchor: [1, 0] },
      { at: [28, 60], anchor: [0, 0] },
      { at: [28, 350], anchor: [0, 1] },
      { at: [280, 380], anchor: [1, 1] },
    ],
  ),
  // Forms (docs/tools/forms.md).
  ...[false, true].flatMap((flatten) => [
    fill('forms', filledIn, flatten),
    fill(
      'form-detailed',
      { notes: 'سطر أول\nand a second', city: 'الدوحة', days: ['tu'] },
      flatten,
    ),
    fill('form-xfa', { name: 'Zoë' }, flatten),
    fill(
      'form-looks',
      {
        ...{ solid: 'Zoë', beveled: 'محمد', 'turned 90': 'Ann', cells: 'أبجد', lines: 'one\ntwo' },
        ...{ 'dashed list': ['ZA'], twice: ['QA'], several: ['OM', 'ZA'], 'code word': 'geheim' },
      },
      flatten,
    ),
    fill('forms', { ...filledIn, الاسم: 'علاء الأحمد' }, flatten, 'pairs'),
  ]),
  // Pages that are there twice in the editor (docs/tools/edit-pdf-pages.md, "A copy of a page").
  ...(
    [
      ['forms', [0]],
      ['form-pages', [0, 1]],
      ['marks', [0]],
      ['structure', [0, 2]],
      ['encrypted-aes-256', [0]],
    ] as const
  ).map(([name, copied]): GoldenCase => ({
    name: `copy-pages-${name}`,
    operation: { type: 'copy-pages', pages: copied },
    inputs: inputs([name]),
  })),
  // Other words in lines of the file, in fonts of both kinds (docs/tools/edit-pdf-line.md).
  ...(['word', 'writer'] as const).map((style): GoldenCase => ({
    name: `change-lines-${style}`,
    operation: {
      type: 'change-lines',
      changes: [
        { page: linePages.letter, from: '12 March 2026', to: '16 March 2026' },
        { page: linePages.letter, from: 'Dear Mr and Mrs Harper,', to: 'Dear Mrs Harper,' },
        { page: linePages.invoice, from: '192.00', to: '1192.00' },
        {
          page: linePages.linked,
          from: 'The opening times are on our website and at the door.',
          to: 'The new opening times are on our website and at the door.',
        },
        {
          page: linePages.turned,
          from: 'The page is turned in the file',
          to: 'The page is not turned in the file',
        },
      ],
    },
    inputs: () => [{ bytes: linesPdf(style) }],
  })),
  // Lines whose font lacks a letter, in one of ours: from a file, and from inside the engine.
  {
    name: 'change-lines-own-font',
    operation: {
      type: 'change-lines',
      changes: [
        { page: linePages.letter, from: '27 Mill Road', to: '27 Żółw Road', inOurs: true },
        {
          page: linePages.turned,
          from: 'The page is turned in the file',
          to: 'The żółty page is turned',
          inOurs: true,
        },
      ],
    },
    inputs: () => [{ bytes: linesPdf() }],
  },
  {
    name: 'change-lines-built-in-font',
    operation: {
      type: 'change-lines',
      changes: [{ page: 0, from: 'Invoice of March', to: 'Invoice of Март', inOurs: true }],
    },
    inputs: () => [{ bytes: namedFontPdf('Invoice of March') }],
  },
  {
    name: 'crop-turned',
    operation: { type: 'crop', crops: [{ page: 0, box: [40, 30, 300, 200] }] },
    inputs: inputs(['form-detailed']),
  },
  {
    name: 'crop-structure',
    operation: {
      type: 'crop',
      crops: [0, 2].map((page) => ({ page, box: [30, 40, 400, 300] as const })),
    },
    inputs: inputs(['structure']),
  },
  {
    // One box, as the same share of pages of every size, turned ones included.
    name: 'crop-mixed-sizes',
    operation: {
      type: 'crop',
      crops: GEOMETRY.map((size, page) => ({ page, box: shareOfPage(size, [0.1, 0.2, 0.6, 0.5]) })),
    },
    inputs: inputs(['geometry']),
  },
  {
    // The third page has a box of its own, and the fifth is left alone.
    name: 'crop-own-box',
    operation: {
      type: 'crop',
      crops: GEOMETRY.map((size, page) => ({
        page,
        box: shareOfPage(size, page === 2 ? [0.5, 0, 0.5, 0.25] : [0, 0, 0.75, 1]),
      })).filter(({ page }) => page !== 4),
    },
    inputs: inputs(['geometry']),
  },
  ...(['structure', 'geometry', 'encrypted-aes-256'] as const).map((name) => ({
    // In the file itself, which keeps all the rest: the pages are not made anew.
    name: `turn-${name}`,
    operation: {
      type: 'turn' as const,
      turns: [
        { page: 0, by: 90 },
        { page: 1, by: 180 },
      ],
    },
    inputs: inputs([name]),
  })),
  {
    name: 'properties-changed',
    operation: {
      type: 'set-properties',
      properties: { title: 'عنوان', author: 'Ann', subject: '', keywords: 'a, b' },
    },
    inputs: inputs(['structure']),
  },
  {
    name: 'properties-removed',
    operation: { type: 'set-properties', properties: 'remove' },
    inputs: inputs(['properties']),
  },
  flatten('forms', { forms: true, annotations: false }),
  flatten('structure', { forms: false, annotations: true }),
  flatten('form-pages', { forms: true, annotations: true }),
  // Pictures to pages and back (docs/tools/images.md).
  ...(
    [
      { page: 'image', orientation: 'auto', margin: 'none' },
      { page: 'a4', orientation: 'auto', margin: 'small' },
      { page: 'letter', orientation: 'portrait', margin: 'large' },
    ] as const
  ).map((layout): GoldenCase => ({
    name: `pictures-${layout.page}-${layout.orientation}-${layout.margin}`,
    operation: { type: 'pictures', layout },
    inputs: () => [photoJpeg({ orientation: 6 }), fieldsPng(true)].map((bytes) => ({ bytes })),
  })),
  ...(['png', 'jpg'] as const).map((format): GoldenCase => ({
    name: `page-picture-${format}`,
    operation: { type: 'page-picture', format: { format, dpi: 150 } },
    inputs: inputs(['structure']),
  })),
];

function stamp(name: string): GoldenCase {
  return {
    name: `stamp-${name}`,
    operation: {
      type: 'stamp',
      contents: [
        {
          type: 'text',
          text: 'الصفحة 1 من 3 (Draft)',
          size: 14,
          color: [0.7, 0, 0],
          direction: 'rtl',
          align: 'start',
        },
        {
          type: 'strokes',
          size: [60, 30],
          color: [0, 0, 0.5],
          strokes: [{ width: 2, start: [2, 28], curves: [[20, -20, 40, 50, 58, 2]] }],
        },
      ],
      places: [
        { content: 0, page: 0, at: [100, 40] },
        { content: 1, page: 0, at: [100, 80], size: [120, 60], rotation: -20 },
        { content: 1, page: 0, at: [150, 150], opacity: 0.3, below: true },
      ],
    },
    inputs: inputs([name]),
  };
}

/** Marks along two lines, one from the left and one from the right, and along words that are turned. */
function markWords(name: string): GoldenCase {
  const pages = name === 'geometry' ? [0, 1, 2, 3, 4, 5, 6, 7] : [0];
  const areas = [
    { x: 20, y: 20, width: 100, height: 14 },
    { x: 20, y: 40, width: 60, height: 14, turn: 180 },
    { x: 140, y: 20, width: 14, height: 80, turn: 90 },
  ] as const;
  return {
    name: `mark-words-${name}`,
    operation: {
      type: 'annotate',
      contents: [],
      annotations: pages.flatMap((page): PageAnnotation[] => [
        { page, kind: 'highlight', fill: 'yellow', areas, text: 'ملاحظة - a note' },
        { page, kind: 'underline', color: [0.7, 0.05, 0.05], areas },
        { page, kind: 'strike', color: [0, 0, 0], areas },
      ]),
    },
    inputs: inputs([name]),
  };
}

/** One of each kind on every page that a file has, up to eight. */
function annotate(name: string): GoldenCase {
  const pages = name === 'geometry' ? [0, 1, 2, 3, 4, 5, 6, 7] : [0];
  const red = [0.7, 0.05, 0.05] as const;
  const wave = { start: [20, 60], curves: [[40, 20, 60, 100, 90, 60]] } as const;
  const word = { type: 'text', size: 18, color: red, bold: true, align: 'start' } as const;
  return {
    name: `annotate-${name}`,
    operation: {
      type: 'annotate',
      contents: [
        { ...word, text: 'معتمد', direction: 'auto', frame: { line: 2, space: [9, 1] } },
        {
          type: 'code',
          // Not a code, only its squares.
          rows: [
            [true, false, true],
            [false, true, false],
            [true, true, false],
          ],
          text: 'https://example.com/',
        },
      ],
      annotations: pages.flatMap((page): PageAnnotation[] => [
        { page, kind: 'ink', color: [0, 0, 0], line: 2, strokes: [wave] },
        { page, kind: 'line', color: red, line: 1, from: [20, 110], to: [90, 110] },
        { page, kind: 'arrow', color: red, line: 4, from: [20, 150], to: [90, 125] },
        {
          ...{ page, kind: 'box', color: red, line: 1, fill: 'yellow' },
          area: { x: 100, y: 20, width: 60, height: 30 },
        },
        {
          ...{ page, kind: 'oval', color: red, line: 2 },
          area: { x: 100, y: 60, width: 60, height: 30 },
        },
        { page, kind: 'note', color: red, at: [170, 20], text: 'ملاحظة - a note' },
        {
          ...{ page, kind: 'stamp', content: 0, name: 'Approved' },
          ...{ at: [20, 170], size: [70, 30] },
        },
        {
          ...{ page, kind: 'stamp', content: 1, name: 'Code' },
          ...{ at: [190, 200], size: [80, 90], rotation: 90 },
        },
      ]),
    },
    inputs: inputs([name]),
  };
}

function boldStamp(
  tool: string,
  texts: readonly {
    readonly text: string;
    readonly size: number;
    readonly color: readonly [number, number, number];
    readonly direction: 'ltr' | 'rtl';
  }[],
  places: readonly Omit<StampPlace, 'content' | 'page'>[],
): GoldenCase {
  return {
    name: `${tool}-bold-plain`,
    operation: {
      type: 'stamp',
      contents: texts.map((one) => ({ type: 'text', align: 'start', bold: true, ...one })),
      places: places.map((place, content) => ({ content, page: 0, ...place })),
    },
    inputs: inputs(['plain']),
  };
}

function addText(
  name: string,
  texts: typeof typedTexts | typeof boldTexts | typeof pairTexts = typedTexts,
  suffix = name,
): GoldenCase {
  const colours = [
    [0, 0, 0],
    [0.05, 0.15, 0.6],
    [0.7, 0.05, 0.05],
  ] as const;
  const text = { type: 'text', size: 9, direction: 'auto', maxWidth: 190 } as const;
  const white = { background: [1, 1, 1] } as const;
  // The crop box of one page is only 200 by 300 points, so everything stays inside that.
  const pages = name === 'geometry' ? [0, 1, 2, 3, 4, 5, 6, 7] : [0];
  const heights = texts.map((one) => one.text.split('\n').length * 16 + 4);
  const top = (at: number) => 20 + heights.slice(0, at).reduce((sum, height) => sum + height, 0);
  return {
    name: `add-text-${suffix}`,
    operation: {
      type: 'stamp',
      contents: [
        ...texts.map((one, at) => ({
          ...text,
          ...one,
          color: colours[at % colours.length] ?? colours[0],
          ...(at === 2 ? white : {}),
        })),
        ...marks.map((mark, at) => markContent(mark, colours[at] ?? colours[0])),
      ],
      places: pages.flatMap((page) => [
        ...texts.map((_, content) => ({
          content,
          page,
          at: [5, top(content)] as const,
          isContent: true,
        })),
        ...marks.map((_, at) => ({
          content: texts.length + at,
          page,
          at: [20 + at * 20, 270] as const,
          size: [14, 14] as const,
          isContent: true,
        })),
      ]),
    },
    inputs: inputs([name]),
  };
}

function fill(name: string, values: FormValues, isFlat: boolean, label = name): GoldenCase {
  return {
    name: `fill-${isFlat ? 'flat-' : ''}${label}`,
    operation: { type: 'fill-form', values, flatten: isFlat },
    inputs: inputs([name]),
  };
}

function flatten(name: string, settings: FlattenSettings): GoldenCase {
  return {
    name: `flatten-${name}`,
    operation: { type: 'flatten', settings },
    inputs: inputs([name]),
  };
}

function compress(name: string, settings: CompressSettings, label?: string): GoldenCase {
  return {
    name: ['compress', settings.preset, ...(label ? [label] : []), name].join('-'),
    operation: { type: 'compress', settings },
    inputs: inputs([name]),
  };
}

function protect(
  name: string,
  password: string,
  forbid = { print: false, copy: false, edit: false },
): GoldenCase {
  return {
    name: `protect-${name}`,
    operation: { type: 'protect', password, forbid },
    inputs: inputs([name]),
  };
}

/** A case of fixtures/damage-cases.ts, by its name there. */
function repair(name: string): GoldenCase {
  return {
    name: `repair-${name.replaceAll(/\W+/g, '-')}`,
    operation: { type: 'repair' },
    inputs: () => {
      const found = damageCases().find((item) => item.name === name);
      if (found === undefined) throw new Error(`There is no case "${name}"`);
      return [{ bytes: found.file, password: found.password }];
    },
  };
}

function unlock(name: string): GoldenCase {
  return { name: `unlock-${name}`, operation: { type: 'unlock' }, inputs: inputs([name]) };
}

function toSize(name: string, settings: SizeSettings, label?: string): GoldenCase {
  return {
    name: ['compress-to', String(settings.target), ...(label ? [label] : []), name].join('-'),
    operation: { type: 'compress-to-size', settings },
    inputs: inputs([name]),
  };
}

/**
 * A case of "assemble". A page is its number, [page, rotation] of the first input, or a full entry.
 * For two inputs, [input, page] pairs are written as entries to keep them apart from rotations.
 */
function pages(
  name: string,
  names: readonly string[],
  picks: readonly (number | readonly [number, number] | PlannedPage)[],
): GoldenCase {
  const planned = picks.map((pick): PlannedPage => {
    if (typeof pick === 'number') return { input: 0, page: pick };
    if ('input' in pick) return pick;
    return names.length > 1
      ? { input: pick[0], page: pick[1] }
      : { input: 0, page: pick[0], rotation: pick[1] };
  });
  return {
    name: `pages-${name}`,
    operation: { type: 'assemble', pages: planned },
    inputs: inputs(names),
  };
}
