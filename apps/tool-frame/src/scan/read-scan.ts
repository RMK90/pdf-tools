import type { TextState } from '@pdf-tools/pdf-core';
import { isGivenUp, isHardToRead, type RecognisedPage } from '@pdf-tools/reading';
import type { ScanPages } from '@pdf-tools/ui';
import { resultName } from '../names.ts';
import type { Recogniser } from '../recognise/index.ts';
import type { Operation } from '../workspace.ts';

/** Writing the text over the pages and checking the copy follow. */
const SHARE_OF_READING = 0.9;

const isScan = (state: TextState) => state === 'none' || state === 'few';

/**
 * Reads the pages that have no text and writes it over them, unseen (docs/tools/ocr.md). The copy was
 * checked by the engine before it comes here (docs/tools/text-layer.md, "The check").
 */
export const readScan =
  (
    loaded: () => { readonly languages: readonly string[]; readonly recogniser: Recogniser },
  ): Operation =>
  async (engine, { ids: [id], names: [name] }, onProgress, { stop, cancelled }) => {
    if (id === undefined || name === undefined) throw new Error('This tool needs one open file');
    const states = await engine.textOnPages(id);
    const wanted = states.flatMap((state, page) => (isScan(state) ? [page] : []));
    if (wanted.length === 0) return { report: { type: 'scan', outcome: 'has-text' } };

    const { languages, recogniser } = loaded();
    const kept: RecognisedPage[] = [];
    onProgress(0, { done: 0, total: wanted.length });
    try {
      await recogniser.read(engine, id, {
        pages: wanted,
        signal: AbortSignal.any([stop, cancelled]),
        onPage: (done, total, page) => {
          kept.push(page);
          onProgress((done / total) * SHARE_OF_READING, { done, total });
        },
      });
    } catch (error) {
      // Whoever stopped it wants what there is.
      if (cancelled.aborted || !stop.aborted) throw error;
    }
    kept.sort((one, other) => one.page - other.page);
    onProgress(SHARE_OF_READING);

    const hadText = states.flatMap((state, page) => (isScan(state) ? [] : [page]));
    const text = {
      text: textOf(kept, hadText.length === 0 ? [] : (await engine.readText(id)).pages, hadText),
      textName: resultName(name, '.txt'),
    };
    const layer = await engine.addTextLayer(
      id,
      { languages, pages: kept.map(asSearched) },
      (share) => {
        onProgress(SHARE_OF_READING + share * (1 - SHARE_OF_READING));
      },
    );

    const givenUp = kept.filter(isGivenUp).map(({ page }) => page);
    const unread = kept.flatMap((one) => (isHardToRead(one) && !isGivenUp(one) ? [one.page] : []));
    const pages = (withoutWords: readonly number[]): ScanPages => ({
      unread,
      hadText,
      // One that lies on its side has words, only none that could be read.
      withoutWords: withoutWords.filter(
        (page) =>
          !unread.includes(page) &&
          !givenUp.includes(page) &&
          kept.some((one) => one.page === page),
      ),
      givenUp,
      notReached: wanted.filter((page) => !kept.some((one) => one.page === page)),
    });
    const reasons = new Set(kept.map(({ nothing }) => nothing));
    const reason = (['other-letters', 'turned'] as const).find((one) => reasons.has(one));
    switch (layer.outcome) {
      case 'nothing':
        return {
          report: {
            type: 'scan',
            outcome: 'no-words',
            ...(reason && { reason }),
            ...pages(layer.withoutWords),
          },
        };
      case 'refused':
        return {
          report: {
            type: 'scan',
            outcome: 'refused',
            page: layer.page,
            ...pages(emptyIn(kept)),
            ...text,
          },
        };
      case 'done':
        return {
          name: resultName(name, '-searchable.pdf'),
          blob: layer.file,
          report: {
            type: 'scan',
            outcome: 'done',
            added: layer.pages,
            wasSigned: layer.wasSigned,
            ...pages(layer.withoutWords),
            ...text,
          },
        };
    }
  };

/** Vowel marks of Arabic, and the stroke that makes a word longer. */
const MARKS = /[\u064B-\u0652\u0670\u0640]/gu;

/**
 * Nobody types vowel marks in a search, and Firefox takes the last one of a word for a word of its own, so
 * that no two words in a row are found. The marks are often read wrong too. The text by itself keeps them.
 */
const asSearched = (page: RecognisedPage): RecognisedPage => ({
  ...page,
  lines: page.lines.flatMap((line) => {
    const words = line.words.flatMap((word) => {
      const text = word.text.replaceAll(MARKS, '');
      return text === '' ? [] : [{ ...word, text }];
    });
    return words.length === 0 ? [] : [{ ...line, words }];
  }),
});

const emptyIn = (pages: readonly RecognisedPage[]) =>
  pages.flatMap(({ page, lines }) => (lines.length === 0 ? [page] : []));

/** Line by line, with an empty line between pages, as "pdf-to-text" has it. */
function textOf(
  read: readonly RecognisedPage[],
  own: readonly string[],
  hadText: readonly number[],
): string {
  const pages = new Map(hadText.map((page) => [page, own[page] ?? '']));
  for (const { page, lines } of read) {
    const words = lines.map((line) => line.words.map(({ text }) => text).join(' '));
    pages.set(page, words.join('\n'));
  }
  return [...pages]
    .sort(([one], [other]) => one - other)
    .flatMap(([, text]) => (text === '' ? [] : [text]))
    .join('\n\n');
}
