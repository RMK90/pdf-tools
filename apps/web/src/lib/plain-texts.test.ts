import {
  catalogues,
  guideContent,
  homeWords,
  idPhotoWords,
  toolContent,
  type Locale,
  type PageContent,
} from '@pdf-tools/i18n';
import { publishedGuides, guides, type Page } from '@pdf-tools/tools';
import { describe, expect, test } from 'vitest';
import { contentOf, listedTools, nameOf, pages, siteLocales, summaryOf } from './site.ts';
import { isOpen, writingRules } from './writing-rules.ts';

/** How a text sounds: the rules of docs/LANGUAGES.md, as far as a pattern can hold them. */

/** Tools whose texts are still being written, by their name, or a part of one, as in "pdf-to-word/more". */
const waitsFor: readonly string[] = [];

/** Languages whose texts nobody has read against these rules yet. */
const notYet: readonly Locale[] = [];

/** Here a language is a limit of the tool, or what sets it apart. */
const namesLanguages = ['repair-arabic', 'ocr', 'pdf-to-word', 'pdf-to-excel'];

const summaries: Readonly<Record<string, string>> = {
  merge: 'Combine PDFs into one file.',
  split: 'Split a PDF into several files.',
  'extract-pages': 'Save selected pages as a new PDF.',
  'delete-pages': 'Remove pages from a PDF.',
  reorder: 'Drag pages into a new order.',
  rotate: 'Rotate pages and save the PDF.',
  compare: 'Find the differences between two PDFs.',
  compress: 'Make a PDF smaller.',
  'compress-to-size': 'Compress a PDF to a size you set.',
  'compress-image': 'Make JPG and PNG files smaller.',
  'resize-image': 'Resize an image by pixels or file size.',
  'convert-image': 'Convert images to JPG, PNG or WebP.',
  'images-to-pdf': 'Combine images into one PDF.',
  'pdf-to-images': 'Save PDF pages as JPG or PNG.',
  'pdf-to-text': 'Copy the text of a PDF or save it as TXT.',
  'pdf-to-word': 'Turn a PDF into a Word file.',
  'pdf-to-excel': 'Turn the tables of a PDF into an Excel file.',
  ocr: 'Make a scanned PDF searchable.',
  'repair-arabic': 'Fix Arabic text that copies wrong from a PDF.',
  zip: 'Put files into one ZIP.',
  unzip: 'Open a ZIP and extract its files.',
  crop: 'Trim the margins of PDF pages.',
  'crop-image': 'Crop a photo to a shape or an exact size.',
  'add-text': 'Add text, ticks and dates to a PDF.',
  'header-footer': 'Add a title, page numbers or the date to every page.',
  'page-numbers': 'Add page numbers to a PDF.',
  watermark: 'Add text or a logo across the pages.',
  bates: 'Number several PDFs in one sequence.',
  repair: 'Recover pages from a damaged PDF.',
  protect: 'Lock a PDF with a password.',
  unlock: 'Remove the password from a PDF.',
  redact: 'Permanently remove text and images from a PDF.',
  inspect: 'Find and remove hidden data in a PDF.',
  metadata: "Edit or remove a PDF's metadata.",
  sign: 'Draw or type your signature on a PDF.',
  'fill-form': 'Fill in PDF form fields.',
  // On staging: the owner has not read this one yet.
  'edit-pdf': 'Add text to a PDF, sign it and arrange its pages.',
  flatten: 'Make form fields and comments permanent.',
};

const isWritten = (id: string) => !waitsFor.includes(id);
const toolPages = (locale: Locale) =>
  pages.filter((page) => page.locale === locale && page.tool && isWritten(page.id));
const sizesPages = (locale: Locale) =>
  pages.filter((page) => page.locale === locale && page.tablesOf !== undefined);

/** Every text below a value, with the path to it. Words that only the search reads are left out. */
function textsIn(value: unknown, path = ''): (readonly [path: string, text: string])[] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([name, one]) =>
    name === 'keywords' && Array.isArray(one) ? [] : textsIn(one, `${path}/${name}`),
  );
}

/** The text of a page. An option that waits on staging can have a text of its own for it. */
const textOf = (page: Page): PageContent =>
  page.id === 'pdf-to-word' && !isWritten('pdf-to-word/more')
    ? (toolContent[page.id]?.page[page.locale] ?? contentOf(page))
    : contentOf(page);
const pageTexts = (locale: Locale) =>
  [...toolPages(locale), ...sizesPages(locale)].flatMap((page) => textsIn(textOf(page), page.id));
/** What a tool and the frame around it say. The words about scans belong to the reading of scans. */
const screenTexts = (locale: Locale) => [
  ...Object.entries(toolContent)
    .filter(([id]) => isWritten(id))
    .flatMap(([id, { labels, name, summary }]) => {
      const { scans, more, ...own } = labels[locale];
      return textsIn(
        {
          ...own,
          ...(isWritten('ocr') && scans),
          ...(isWritten(`${id}/more`) && { more }),
          name: name[locale],
          summary: summary[locale],
        },
        id,
      );
    }),
  ...textsIn(catalogues[locale], 'messages'),
  ...textsIn({ ...idPhotoWords[locale], page: undefined }, 'id-photo'),
  ...textsIn(homeWords[locale], 'home'),
];
const guideTexts = (locale: Locale) =>
  // And the one that comes with the new home page.
  [...publishedGuides(guides, 'production').map(({ id }) => id), 'how-we-test'].flatMap((id) =>
    locale === 'en' || locale === 'ar' ? textsIn(guideContent[id]?.[locale], id) : [],
  );
const allTexts = (locale: Locale) => [
  ...pageTexts(locale),
  ...screenTexts(locale),
  ...guideTexts(locale),
];

const found = (texts: readonly (readonly [string, string])[], pattern: RegExp) =>
  texts.filter(([, text]) => pattern.test(text)).map((one) => one.join(': '));

const wordsOf = (text: string): readonly string[] =>
  text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
/** The words of a line that its heading does not have. */
const newIn = (line: string, heading: string) =>
  wordsOf(line).filter((word) => !wordsOf(heading).includes(word));

const sentencesOf = (text: string) =>
  text.split(/(?<=[.!?؟…])["”»“]?\s+/u).filter((sentence) => sentence !== '');

test('every language has its rules, apart from those that nobody has read yet', () => {
  expect(siteLocales.filter(isOpen).sort()).toEqual([...notYet].sort());
});

test('the line below each tool is the one that was chosen', () => {
  const tools = listedTools('en').filter(({ page }) => page.variant === undefined);
  const lines = tools.map(({ page }) => [page.id, summaryOf(page)] as const);
  expect(lines.length).toBeGreaterThan(34);
  const chosen = lines.map(([id]) => [id, summaries[id]] as const);
  expect(lines.filter(([id]) => isWritten(id))).toEqual(chosen.filter(([id]) => isWritten(id)));
});

test('the page of each Arabic tool says the name of the format as people pronounce it once', () => {
  const ids = ['split', 'delete-pages', 'sign', 'add-text', 'fill-form', 'page-numbers'];
  for (const page of toolPages('ar').filter(({ id }) => ids.includes(id))) {
    const { intro, description, ...body } = { ...contentOf(page), keywords: [] };
    expect(intro + description, page.path).not.toContain('بي دي اف');
    expect(JSON.stringify(body).split('بي دي اف'), page.path).toHaveLength(2);
  }
});

describe.each(siteLocales.filter((locale) => !isOpen(locale)))('in %s', (locale) => {
  const { limits, plain } = writingRules[locale];
  const intros = [...toolPages(locale), ...sizesPages(locale)].map(
    (page) => [page.id, textOf(page).intro] as const,
  );

  test('the line below a tool is one short sentence', () => {
    const lines = listedTools(locale)
      .filter(({ page }) => isWritten(page.id))
      .map(({ page }) => [page.id, summaryOf(page)] as const);
    const wrong = lines.filter(
      ([, line]) =>
        !line.endsWith('.') ||
        sentencesOf(line).length > 1 ||
        Array.from(line).length > limits.summary,
    );
    expect(wrong).toEqual([]);
  });

  test('a line says more than the name above it', () => {
    const same = listedTools(locale)
      .filter(({ page }) => isWritten(page.id))
      .filter(({ page }) => newIn(summaryOf(page), nameOf(page)).length === 0);
    expect(same.map(({ page }) => page.id)).toEqual([]);
  });

  test('an intro has two sentences at most, and says more than its heading', () => {
    const long = intros.filter(([, intro]) => sentencesOf(intro).length > limits.introSentences);
    expect(long).toEqual([]);
    const same = toolPages(locale).filter((page) => {
      const { h1, intro } = textOf(page);
      return newIn(intro, h1).length < 6;
    });
    expect(same.map(({ id }) => id)).toEqual([]);
  });

  test('no intro is woven around a search phrase, or asks', () => {
    expect(found(intros, plain.woven)).toEqual([]);
  });

  test('only the line below the file field and one question say that nothing is uploaded', () => {
    const read = pageTexts(locale).filter(
      ([path]) =>
        !path.includes('/faq/') &&
        !path.endsWith('/description') &&
        // The owner has chosen this title.
        path !== 'edit-pdf/title',
    );
    const own = screenTexts(locale).filter(
      // Each home page says it once itself: the older one has no file field, and the other has a card.
      ([path]) =>
        ![
          'messages/files.promise',
          'messages/home.pointUploads',
          'home/card/uploads',
          'home/ticks/tested',
        ].includes(path),
    );
    expect(found([...read, ...own, ...guideTexts(locale)], plain.uploads)).toEqual([]);
    expect(plain.uploads.test(catalogues[locale]['files.promise'])).toBe(true);
  });

  test('a language is named only where it is a limit or a difference', () => {
    const heads = toolPages(locale)
      .filter(({ tool }) => !namesLanguages.includes(tool?.id ?? ''))
      .flatMap((page) => {
        const { title, description, h1, intro }: PageContent = textOf(page);
        const summary = page.variant ? '' : summaryOf(page);
        return textsIn({ title, description, h1, intro, summary }, page.id);
      });
    expect(found(heads, plain.languages)).toEqual([]);
  });

  test('every text has the ordinary word of the trade', () => {
    expect(found(allTexts(locale), plain.stiff)).toEqual([]);
  });

  test('every text has the short forms that people write', () => {
    expect(found(allTexts(locale), plain.longForms ?? /(?!)/)).toEqual([]);
  });
});
