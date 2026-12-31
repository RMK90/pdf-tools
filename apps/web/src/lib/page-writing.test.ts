import {
  bodyText,
  catalogues,
  createTranslator,
  idPhotoWords,
  toolContent,
  type Locale,
} from '@pdf-tools/i18n';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { matches, matchesExact } from './search.ts';
import {
  contentOf,
  exactSearchTextOf,
  familyPages,
  groupPages,
  pages,
  relatedPages,
  searchTextOf,
  siteLocales,
} from './site.ts';
import { examples, writingRules } from './writing-rules.ts';

const wordsOf = (text: string) =>
  text.match(/[\p{L}\p{M}\p{N}]+(?:['’.,-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
const toolPages = (locale: Locale) =>
  pages.filter((page) => page.locale === locale && page.tool !== undefined);

/** The phrases of the columns "Also cover" in docs/KEYWORDS.md, by tool. */
function phrasesToCover(locale: Locale): readonly (readonly [tool: string, phrase: string])[] {
  const address = new URL('../../../../docs/KEYWORDS.md', import.meta.url);
  const cellsOf = (line: string) => line.split('|').map((cell) => cell.trim().replaceAll('`', ''));
  let columns: string[] = [];
  return readFileSync(address, 'utf8')
    .split('\n')
    .flatMap((line) => {
      if (!line.startsWith('|')) return [];
      const cells = cellsOf(line);
      if (cells.includes('Also cover')) columns = cells;
      const cell = (name: string) => cells[columns.indexOf(name)] ?? '';
      if (cell('Language') !== locale) return [];
      return cell('Also cover')
        .split(/[,،;]/)
        .map((phrase) => phrase.trim())
        .filter((phrase) => phrase !== '' && phrase !== '-')
        .map((phrase) => [cell('Tool'), phrase] as const);
    });
}

/** In every language of the site. */
const VIRUS = /vir[ue][ns]|vírus|فيروس/i;

/** The words of a text without the endings and beginnings that a sentence gives them. */
const plain = (text: string) =>
  // "2mb" is typed for "2 MB".
  (
    text
      .toLowerCase()
      .replace(/(\d)(?=\p{L})/gu, '$1 ')
      .match(/[\p{L}\p{M}\p{N}×'’]+/gu) ?? []
  ).map((word) =>
    word
      .replace(/\u064B\u0627$|\u0627\u064B$/, '')
      .replace(/[\u064B-\u0652]/g, '')
      .replace(/^(?:و|ب|ل)?ال(?=\p{L}{3})/u, '')
      // "un'immagine" is two words, in Italian and in French.
      .replace(/^\p{L}{1,4}['’](?=\p{L}{3})/u, '')
      .replace(/(?<=\p{L}{3})(?:s|ing)$/u, ''),
  );

/** Every text that a tool can show, as it stands there: buttons, options and their choices, titles. */
function namesOnScreen(locale: Locale): ReadonlySet<string> {
  const textsIn = (value: unknown): string[] =>
    typeof value === 'string'
      ? [value]
      : typeof value === 'object' && value !== null
        ? Object.values(value).flatMap(textsIn)
        : [];
  const tools = Object.values(toolContent).flatMap(({ labels, name, page }) => [
    labels[locale],
    name[locale],
    page[locale].h1,
  ]);
  const { documents, tool, tables } = idPhotoWords[locale];
  return new Set(textsIn([tools, catalogues[locale], documents, tool, tables.byCountry]));
}

// Pages for an exact need share their openings, so only the page of each tool is counted.
test('at most a quarter of the Arabic pages open with «يمكنك»', () => {
  const all = toolPages('ar').filter(({ variant }) => variant === undefined);
  const wordy = all.filter((page) => contentOf(page).intro.trim().startsWith('يمكنك'));
  expect(
    wordy.length,
    `Use a direct verb: ${wordy.map(({ id }) => id).join(', ')}`,
  ).toBeLessThanOrEqual(all.length / 4);
});

describe.each(siteLocales)('in %s', (locale) => {
  const {
    banned,
    privacy,
    ads: aboutAds,
    quoted,
    clicked,
    verdicts,
    promises,
    byHand,
    limits,
  } = writingRules[locale];

  test('every phrase that people search for finds its tool on the home page', () => {
    const phrases = phrasesToCover(locale);
    expect(phrases.length).toBeGreaterThan(15);
    const lost = phrases.filter(([id, phrase]) => {
      const own = toolPages(locale).filter(
        (page) => page.tool?.id === id.split('/')[0] && (!id.includes('/') || page.id === id),
      );
      return !own.some((page) =>
        page.variant === undefined
          ? matches(searchTextOf(page), phrase)
          : matchesExact(exactSearchTextOf(page), phrase),
      );
    });
    expect(lost).toEqual([]);
  });

  /** A label that changes must change in every text that names it, in every language. */
  test('what a page calls something on the screen is what the screen says', () => {
    const names = namesOnScreen(locale);
    const wrong = toolPages(locale).flatMap((page) => {
      const { description, intro, howTo, details, faq, goodToKnow } = contentOf(page);
      const texts = [description, intro, ...howTo, ...goodToKnow];
      for (const { text } of [...(details?.items ?? []), ...(details ? [details.next] : [])]) {
        texts.push(text);
      }
      for (const { question, answer, next } of faq) texts.push(question, answer, next?.text ?? '');
      const start = toolContent[page.tool?.id ?? '']?.labels[locale].start ?? '';
      const buttons = [start, ...[...names].filter((name) => name.includes(' '))];
      const found = (pattern: RegExp | undefined) =>
        pattern === undefined
          ? []
          : texts.flatMap((text) => [...text.matchAll(pattern)].map(([, name = '']) => name));
      return [
        ...found(quoted).filter((name) => !names.has(name) && !examples.includes(name)),
        ...found(clicked).filter((rest) => !buttons.some((name) => rest.startsWith(name))),
      ].map((name) => `${page.id}: ${name}`);
    });
    expect([...new Set(wrong)]).toEqual([]);
  });

  test('every phrase that people search for stands in one sentence of its page', () => {
    const missing = phrasesToCover(locale).flatMap(([id, phrase]) => {
      const page = toolPages(locale).find((one) => one.id === id);
      if (page === undefined) return [`no page: ${id}`];
      const { title, description } = contentOf(page);
      const sentences = [title, description, bodyText(contentOf(page))]
        .join('\n')
        .split(/[.!?؟:]\s|\n/)
        .map(plain);
      const words = plain(phrase);
      return sentences.some((sentence) => words.every((word) => sentence.includes(word)))
        ? []
        : [`${id}: ${phrase}`];
    });
    expect(missing).toEqual([]);
  });

  test('a page has at most three steps, of a few words each', () => {
    const wrong = toolPages(locale).flatMap((page) => {
      const { howTo } = contentOf(page);
      const long = howTo.filter((step) => wordsOf(step) > limits.stepWords);
      return howTo.length > limits.steps || long.length > 0 ? [{ page: page.id, long }] : [];
    });
    expect(wrong).toEqual([]);
  });

  test('a page answers three to five questions, briefly', () => {
    const wrong = toolPages(locale).flatMap((page) => {
      const { faq } = contentOf(page);
      const long = faq.filter(({ answer }) => wordsOf(answer) > limits.answerWords);
      return faq.length < 3 || faq.length > 5 || long.length > 0
        ? [{ page: page.id, questions: faq.length, long: long.map(({ answer }) => answer) }]
        : [];
    });
    expect(wrong).toEqual([]);
  });

  test('one question is about privacy, and none about ads', () => {
    const wrong = toolPages(locale).flatMap((page) => {
      const { faq } = contentOf(page);
      const about = faq.filter(({ question }) => privacy.test(question)).length;
      const ads = faq.filter(({ question }) => aboutAds.test(question)).length;
      return about !== 1 || ads > 0 ? [{ page: page.id, about, ads }] : [];
    });
    expect(wrong).toEqual([]);
  });

  test('no question is asked on more than two tools, apart from the one on privacy', () => {
    const askedOn = new Map<string, Set<string>>();
    for (const page of toolPages(locale)) {
      for (const { question } of contentOf(page).faq) {
        if (privacy.test(question)) continue;
        askedOn.set(question, (askedOn.get(question) ?? new Set()).add(page.tool?.id ?? ''));
      }
    }
    const often = [...askedOn].filter(([, tools]) => tools.size > 2).map(([question]) => question);
    expect(often).toEqual([]);
  });

  test('every page has one to five facts that are good to know, one line each', () => {
    const wrong = toolPages(locale).flatMap((page) => {
      const { goodToKnow } = contentOf(page);
      const long = goodToKnow.filter((line) => wordsOf(line) > limits.lineWords);
      const lines = goodToKnow.length;
      return lines === 0 || lines > limits.lines || long.length > 0
        ? [{ page: page.id, lines, long }]
        : [];
    });
    expect(wrong).toEqual([]);
  });

  test('no text sells, or uses a word that people do not', () => {
    const texts = [
      ...toolPages(locale).map((page) => bodyText(contentOf(page))),
      ...toolPages(locale).map((page) => contentOf(page).description),
      ...Object.values(toolContent).flatMap(({ labels, summary }) => [
        JSON.stringify(labels[locale]),
        summary[locale],
      ]),
      ...Object.values(catalogues[locale]).map((message) =>
        typeof message === 'string'
          ? message
          : Object.values(message as Record<string, string>).join('\n'),
      ),
    ];
    // Names of options in the code are not read by anyone.
    const read = texts.map((text) => text.replace(/"[\w-]+":/g, ''));
    expect(read.filter((text) => banned.test(text))).toEqual([]);
  });

  test('the tool for hidden data gives no verdict, and speaks of viruses in one question alone', () => {
    const page = toolPages(locale).find(({ id }) => id === 'inspect');
    if (page === undefined) return;
    const { title, description, h1, intro, howTo, goodToKnow, faq } = contentOf(page);
    const { labels, name, summary, keywords } = toolContent['inspect'] ?? {};
    const said = Object.entries(catalogues[locale]).filter(([key]) => key.startsWith('inspect.'));
    const others = faq.filter(({ question }) => !VIRUS.test(question));
    const own = [labels, name, summary, keywords].map((one) => one?.[locale]);
    const texts = [title, description, h1, intro, howTo, goodToKnow, others, own, said];
    // Names of options in the code are not read by anyone.
    const read = texts.map((text) => JSON.stringify(text));
    expect(read.filter((text) => verdicts.test(text) || VIRUS.test(text))).toEqual([]);
    expect(faq.length - others.length).toBe(1);
    const [about] = faq.filter(({ question }) => VIRUS.test(question));
    expect(verdicts.test(about?.answer ?? '')).toBe(false);
  });

  test('the tool that reads scans promises little, and says first what it cannot read', () => {
    const page = toolPages(locale).find(({ id }) => id === 'ocr');
    if (page === undefined) return;
    const { faq, ...rest } = contentOf(page);
    const { labels, name, summary, keywords } = toolContent['ocr'] ?? {};
    const own = [labels, name, summary, keywords].map((one) => one?.[locale]);
    const [first, ...others] = faq;
    const read = [rest, others, own].map((text) => JSON.stringify(text));
    expect(read.filter((text) => promises.test(text) || byHand.test(text))).toEqual([]);
    expect(byHand.test(first?.answer ?? '')).toBe(true);
    expect(promises.test(JSON.stringify(first))).toBe(false);
  });

  test('no page is thin', () => {
    const t = createTranslator(locale);
    const thin = toolPages(locale).flatMap((page) => {
      const links = [...familyPages(page), ...groupPages(page), ...relatedPages(page)];
      const words = wordsOf(
        [
          bodyText(contentOf(page)),
          t('tool.howTo'),
          t('tool.faq'),
          t('tool.goodToKnow'),
          t('tool.related'),
          ...new Set(links.map((link) => contentOf(link).h1)),
        ].join('\n'),
      );
      return words < limits.leastWords ? [`${page.id}: ${String(words)}`] : [];
    });
    expect(thin).toEqual([]);
  });
});

/** People in France type both forms of the unit. */
test.each([
  ['100 ko', '100kb'],
  ['100 kb', '100kb'],
  ['1 mo', '1mb'],
  ['1mo', '1mb'],
])('in French, "%s" finds the pages for that size and no other', (query, id) => {
  const found = pages
    .filter(({ locale, variant }) => locale === 'fr' && variant !== undefined)
    .filter((page) => matchesExact(exactSearchTextOf(page), query));
  expect(found.map(({ variant }) => variant?.id)).toEqual([id, id]);
  expect(found.map(({ tool }) => tool?.id).sort()).toEqual(['compress-to-size', 'resize-image']);
});
