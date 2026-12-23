import { bodyText, measuredFigures, sharedShare } from '@pdf-tools/i18n';
import { describe, expect, test } from 'vitest';
import { contentOf, pages, siteLocales } from './site.ts';

/**
 * A page for an exact need may have this share of the shorter page in common with any other page of
 * its language, counted in runs of four words. Steps, and how things were measured, are alike on
 * purpose.
 */
const MOST_SHARED = 0.4;
/** The pages of tools share questions about files and pages. No more than they did in S14. */
const MOST_SHARED_BY_TOOLS = 0.86;

const bodies = pages.filter(({ tool }) => tool !== undefined);

describe.each(siteLocales)('in %s', (locale) => {
  test('no page says what another one says', () => {
    const texts = bodies
      .filter((page) => page.locale === locale)
      .map((page) => ({
        id: page.id,
        isVariant: page.variant !== undefined,
        text: bodyText(contentOf(page)),
      }));
    const alike = texts.flatMap((first, at) =>
      texts
        .slice(at + 1)
        .map((second) => ({
          pages: `${first.id} and ${second.id}`,
          share: Number(sharedShare(first.text, second.text).toFixed(2)),
          most: first.isVariant || second.isVariant ? MOST_SHARED : MOST_SHARED_BY_TOOLS,
        }))
        .filter(({ share, most }) => share > most),
    );
    expect(alike).toEqual([]);
  });

  test('every page for an exact need has facts, questions and a next step of its own', () => {
    for (const page of bodies.filter((one) => one.variant && one.locale === locale)) {
      const { details, faq } = contentOf(page);
      expect(details?.items.length, page.path).toBeGreaterThanOrEqual(3);
      expect(faq.length, page.path).toBeGreaterThanOrEqual(1);
      const next = details?.next.variant;
      if (next !== undefined)
        expect(
          page.tool?.variants?.map(({ id }) => id),
          page.path,
        ).toContain(next);
    }
  });

  test('every figure on those pages was measured', () => {
    for (const page of bodies.filter((one) => one.variant && one.locale === locale)) {
      const { details, faq } = contentOf(page);
      const texts = [
        ...(details?.items.map(({ text }) => text) ?? []),
        details?.note ?? '',
        details?.next.text ?? '',
        ...faq.map(({ question, answer }) => `${question} ${answer}`),
      ];
      const allowed = measuredFigures(locale);
      const unknown = texts.flatMap((text) =>
        (text.match(/\d+(?:[.,]\d+)*/g) ?? []).filter((figure) => !allowed.has(figure)),
      );
      expect(unknown, page.path).toEqual([]);
    }
  });
});
