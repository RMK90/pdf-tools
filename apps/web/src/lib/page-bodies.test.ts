import { bodyText, measuredFigures, photoShows, sharedShare } from '@pdf-tools/i18n';
import { describe, expect, test } from 'vitest';
import { sceneWords } from './scene-words.ts';
import { contentOf, pages, siteLocales } from './site.ts';

/**
 * A page for an exact need may have this share of the shorter page in common with any other page of
 * its language, counted in runs of four words. Steps, and how things were measured, are alike on
 * purpose.
 */
const MOST_SHARED = 0.4;
/** The pages of tools share steps and a few questions about files (D-086). */
const MOST_SHARED_BY_TOOLS = 0.6;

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

  test('a tool shares at most three questions with other tools', () => {
    const mains = bodies.filter((one) => one.variant === undefined && one.locale === locale);
    const answers = mains.flatMap((page) => contentOf(page).faq.map(({ answer }) => answer));
    const tooMany = mains
      .map((page) => {
        const shared = contentOf(page).faq.filter(
          ({ answer }) => answers.filter((other) => other === answer).length > 1,
        );
        return { page: page.id, shared: shared.length };
      })
      .filter(({ shared }) => shared > 3);
    expect(mains.length).toBeGreaterThan(20);
    expect(tooMany).toEqual([]);
  });

  test('every page for an exact need has facts, questions and a next step of its own', () => {
    for (const page of bodies.filter((one) => one.variant && one.locale === locale)) {
      const { details, faq } = contentOf(page);
      expect(details?.items.length, page.path).toBeGreaterThanOrEqual(3);
      expect(faq.length, page.path).toBeGreaterThanOrEqual(1);
      const next = details?.next.variant;
      if (next !== undefined)
        expect(
          page.tool?.variants?.flatMap(({ id, tables }) => [id, tables?.id]),
          page.path,
        ).toContain(next);
    }
  });

  test('a page about picture sizes names only what the test photographs show', () => {
    const sized = bodies.filter(
      (one) => one.tool?.id === 'resize-image' && one.variant && one.locale === locale,
    );
    expect(sized.length).toBeGreaterThan(7);
    const unseen = sized.flatMap((page) =>
      Object.entries(sceneWords[locale])
        .filter(([scene]) => !photoShows.includes(scene))
        .filter(([, words]) => words.test(bodyText(contentOf(page))))
        .map(([scene]) => `${page.id}: ${scene}`),
    );
    expect(unseen).toEqual([]);
  });

  test('every figure on those pages was measured', () => {
    // Those of the pages for ID photos come from the offices: "id-photo-pages.test.ts".
    const measured = bodies.filter((one) => one.variant && one.variant.idPhoto === undefined);
    for (const page of measured.filter((one) => one.locale === locale)) {
      const { details, faq, goodToKnow } = contentOf(page);
      const texts = [
        ...(details?.items.map(({ text }) => text) ?? []),
        details?.note ?? '',
        details?.next.text ?? '',
        ...faq.map(({ question, answer }) => `${question} ${answer}`),
        ...goodToKnow,
      ];
      const allowed = measuredFigures(locale);
      const unknown = texts.flatMap((text) =>
        (text.match(/\d+(?:[.,\u202F]\d+)*/g) ?? []).filter((figure) => !allowed.has(figure)),
      );
      expect(unknown, page.path).toEqual([]);
    }
  });
});
