import { UNREAD_LIMIT, type RecognisedPage } from '@pdf-tools/reading';
import type { ReadForWord } from '@pdf-tools/ui';
import { resultName } from '../names.ts';
import type { Recogniser } from '../recognise/index.ts';
import type { Operation } from '../workspace.ts';

/** Writing the Word file and checking it follow. */
const SHARE_OF_READING = 0.9;

/**
 * A Word file whose pages without text were read from their images first (docs/tools/scan-to-word.md). Whoever
 * stops the reading gets a file with the pages that were read. The others stay images in it.
 */
export const scanToWord =
  (
    loaded: () => { readonly languages: readonly string[]; readonly recogniser: Recogniser },
  ): Operation =>
  async (engine, { ids: [id], names: [name], options }, onProgress, { stop, cancelled }) => {
    if (id === undefined || name === undefined) throw new Error('This tool needs one open file');
    const states = await engine.textOnPages(id);
    const wanted = states.flatMap((state, page) =>
      state === 'none' || state === 'few' ? [page] : [],
    );
    const pages: RecognisedPage[] = [];
    const share = wanted.length === 0 ? 0 : SHARE_OF_READING;
    let reading: ReadForWord | undefined;
    if (wanted.length > 0) {
      const { languages, recogniser } = loaded();
      onProgress(0, { done: 0, total: wanted.length });
      try {
        await recogniser.read(engine, id, {
          pages: wanted,
          signal: AbortSignal.any([stop, cancelled]),
          onPage: (done, total, page) => {
            pages.push(page);
            onProgress((done / total) * share, { done, total });
          },
        });
      } catch (error) {
        // Whoever stopped it wants what there is.
        if (cancelled.aborted || !stop.aborted) throw error;
      }
      pages.sort((one, other) => one.page - other.page);
      onProgress(share);
      reading = { languages, ...whatBecameOf(wanted, pages) };
    }

    const keepsLayout = options['result'] === 'layout';
    const write = keepsLayout ? engine.toWordWithLayout : engine.toWord;
    const result = await write(id, pages, (written) => {
      onProgress(share + written * (1 - share));
    });
    const more = reading === undefined ? {} : { reading };
    if (result.outcome === 'nothing') return { report: { type: 'word', ...result, ...more } };
    const { file, differs, ...found } = result;
    return {
      name: resultName(name, '.docx'),
      blob: file,
      report: {
        type: 'word',
        ...found,
        ...(keepsLayout ? { keepsLayout } : {}),
        differs: differs.map(({ page }) => page),
        ...more,
      },
    };
  };

function whatBecameOf(wanted: readonly number[], pages: readonly RecognisedPage[]) {
  const numbersOf = (some: readonly RecognisedPage[]) => some.map(({ page }) => page);
  const unread = numbersOf(pages.filter((page) => page.unread > UNREAD_LIMIT));
  const empty = numbersOf(pages.filter(({ lines }) => lines.length === 0));
  return {
    read: numbersOf(pages.filter(({ lines }) => lines.length > 0)),
    unread,
    // One that lies on its side has words, only none that could be read.
    withoutWords: empty.filter((page) => !unread.includes(page)),
    notReached: wanted.filter((page) => !pages.some((one) => one.page === page)),
  };
}
