import {
  EngineError,
  type DocumentId,
  type LineChange,
  type LooksAtLines,
  type OnProgress,
  type PromisedPage,
  type RemoteEngine,
} from '@pdf-tools/pdf-core';
import type { AnswerReport, JobState } from '@pdf-tools/ui';
import type { Output, Task } from '../workspace.ts';

type Report = NonNullable<Extract<JobState, { type: 'done' }>['report']>;

/** The file does not show its lines as they were promised. */
class LinesRefused extends Error {}

/** The changed lines of one file, with its own numbers of pages. */
export const linesOf = ({ input }: Task): readonly LineChange[] => input.lines ?? [];

/** The engine compares each page with the file, and gives no copy if anything else would change. */
export async function changeLines(
  engine: RemoteEngine,
  source: DocumentId,
  task: Task,
  onProgress: OnProgress,
): Promise<DocumentId> {
  try {
    return await engine.changeLines(source, linesOf(task), onProgress);
  } catch (error) {
    throw error instanceof EngineError && error.code === 'still-there' ? new LinesRefused() : error;
  }
}

/** One file with changed lines, of which pages are in the finished one. */
interface Look {
  readonly opened: DocumentId;
  /** The copy whose pages went into the finished file. */
  readonly drawn: DocumentId;
  readonly changes: readonly LineChange[];
  /** For every page of the finished file, its number in this one, or undefined if it came from another. */
  readonly places: readonly (number | undefined)[];
}

interface Finished {
  readonly blob: Blob;
  /** Its pages were put together anew, so they can stand elsewhere, or be turned. */
  readonly isMoved: boolean;
  readonly looks: readonly Look[];
}

/**
 * Reads the finished file again (D-181), once for every file that lines were changed in: the new lines stand in it,
 * the old ones do not, and the pages beside them look as they did. Also says where the old words still are, since a
 * changed line takes them out of that line alone.
 */
export async function lookAtLines(
  engine: RemoteEngine,
  { blob, isMoved, looks }: Finished,
  onProgress: (look: number, share: number) => void,
): Promise<Report> {
  const left: LooksAtLines['left'][] = [];
  for (const [nth, { opened, drawn, changes, places }] of looks.entries()) {
    const own = await engine.lookAtLines(
      opened,
      blob,
      promisedPages(changes, places),
      { document: drawn, isMoved },
      (share) => {
        onProgress(nth, share);
      },
    );
    if (!own.isAsPromised) throw new LinesRefused();
    left.push(own.left);
    onProgress(nth, 1);
  }
  return {
    ...{ type: 'lines', outcome: 'done' },
    left: {
      words: [...new Set(left.flatMap(({ words }) => words))],
      pages: [...new Set(left.flatMap(({ pages }) => pages))].sort((a, b) => a - b),
      isUnseen: left.some(({ isUnseen }) => isUnseen),
    },
  };
}

/** Every page with a changed line, and the pages before and after it in its file. */
function promisedPages(changes: readonly LineChange[], places: Look['places']): PromisedPage[] {
  const byPage = Map.groupBy(changes, ({ page }) => page);
  const wanted = new Set([...byPage.keys()].flatMap((page) => [page - 1, page, page + 1]));
  return places.flatMap((from, page) =>
    from !== undefined && wanted.has(from) ? [{ page, from, changes: byPage.get(from) ?? [] }] : [],
  );
}

/** Without a file, only the reason. */
export async function orRefusal(work: Promise<Output>): Promise<Output> {
  try {
    return await work;
  } catch (error) {
    if (!(error instanceof LinesRefused)) throw error;
    const report: AnswerReport = { type: 'lines', outcome: 'refused' };
    return { report };
  }
}
