import { bodyText, catalogues, createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { contentOf, familyPages, groupPages, pages, relatedPages, siteLocales } from './site.ts';

/** How this site writes, see "Writing" in docs/KEYWORDS.md. */
const LIMITS = { steps: 3, stepWords: 14, answerWords: 35, lineWords: 28, lines: 5 };
const LEAST_WORDS = 180;

const wordsOf = (text: string) =>
  text.match(/[\p{L}\p{M}\p{N}]+(?:['’.,-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
const toolPages = (locale: Locale) =>
  pages.filter((page) => page.locale === locale && page.tool !== undefined);

/** Words that sell, and words that people do not use for what they mean. */
const BANNED = {
  en: /\b(easily|simply|seamless(ly)?|effortless(ly)?|powerful|pictures?|gr[ae]y|declines?|dots per inch)\b/i,
  ar: /(?<!\p{L})(بسهولة|ببساطة|بسلاسة|بلا عناء|ترفض الأداة|لا تقبل الأداة)(?!\p{L})/u,
} as const;
const PRIVACY = {
  en: /\b(uploaded|offline)\b/i,
  ar: /(تُرفع|يُرفع|بدون إنترنت|دون إنترنت)/,
} as const;
const ADS = { en: /\bads?\b/i, ar: /إعلان/ } as const;

/** The phrases of the column "Also cover" in docs/KEYWORDS.md, by tool. */
function phrasesToCover(locale: Locale): readonly (readonly [tool: string, phrase: string])[] {
  const address = new URL('../../../../docs/KEYWORDS.md', import.meta.url);
  const rows = readFileSync(address, 'utf8')
    .split('\n')
    .filter((line) => /^\| [a-z][a-z-]* \|/.test(line))
    .filter((line) => /\p{Script=Arabic}/u.test(line) === (locale === 'ar'));
  return rows.flatMap((row) => {
    const cells = row.split('|').map((cell) => cell.trim());
    const phrases = (cells.at(-2) ?? '').split(/[,،]/).map((phrase) => phrase.trim());
    return phrases.filter(Boolean).map((phrase) => [cells[1] ?? '', phrase] as const);
  });
}

/** The words of a text without the endings and beginnings that a sentence gives them. */
const plain = (text: string) =>
  (text.toLowerCase().match(/[\p{L}\p{M}\p{N}×'’]+/gu) ?? []).map((word) =>
    word
      .replace(/\u064B\u0627$|\u0627\u064B$/, '')
      .replace(/[\u064B-\u0652]/g, '')
      .replace(/^(?:و|ب|ل)?ال(?=\p{L}{3})/u, '')
      .replace(/(?<=\p{L}{3})(?:s|ing)$/u, ''),
  );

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
  test('every phrase that people search for stands in one sentence of its page', () => {
    const missing = phrasesToCover(locale).flatMap(([id, phrase]) => {
      const page = toolPages(locale).find(({ tool, variant }) => tool?.id === id && !variant);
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
      const long = howTo.filter((step) => wordsOf(step) > LIMITS.stepWords);
      return howTo.length > LIMITS.steps || long.length > 0 ? [{ page: page.id, long }] : [];
    });
    expect(wrong).toEqual([]);
  });

  test('a page answers three to five questions, briefly', () => {
    const wrong = toolPages(locale).flatMap((page) => {
      const { faq } = contentOf(page);
      const long = faq.filter(({ answer }) => wordsOf(answer) > LIMITS.answerWords);
      return faq.length < 3 || faq.length > 5 || long.length > 0
        ? [{ page: page.id, questions: faq.length, long: long.map(({ answer }) => answer) }]
        : [];
    });
    expect(wrong).toEqual([]);
  });

  test('one question is about privacy, and none about ads', () => {
    const wrong = toolPages(locale).flatMap((page) => {
      const { faq } = contentOf(page);
      const about = faq.filter(({ question }) => PRIVACY[locale].test(question)).length;
      const ads = faq.filter(({ question }) => ADS[locale].test(question)).length;
      return about !== 1 || ads > 0 ? [{ page: page.id, about, ads }] : [];
    });
    expect(wrong).toEqual([]);
  });

  test('no question is asked on more than two tools, apart from the one on privacy', () => {
    const askedOn = new Map<string, Set<string>>();
    for (const page of toolPages(locale)) {
      for (const { question } of contentOf(page).faq) {
        if (PRIVACY[locale].test(question)) continue;
        askedOn.set(question, (askedOn.get(question) ?? new Set()).add(page.tool?.id ?? ''));
      }
    }
    const often = [...askedOn].filter(([, tools]) => tools.size > 2).map(([question]) => question);
    expect(often).toEqual([]);
  });

  test('every page has one to five facts that are good to know, one line each', () => {
    const wrong = toolPages(locale).flatMap((page) => {
      const { goodToKnow } = contentOf(page);
      const long = goodToKnow.filter((line) => wordsOf(line) > LIMITS.lineWords);
      const lines = goodToKnow.length;
      return lines === 0 || lines > LIMITS.lines || long.length > 0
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
    expect(read.filter((text) => BANNED[locale].test(text))).toEqual([]);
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
      return words < LEAST_WORDS ? [`${page.id}: ${String(words)}`] : [];
    });
    expect(thin).toEqual([]);
  });
});
