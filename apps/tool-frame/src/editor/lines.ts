import {
  EngineError,
  type DocumentId,
  type LineChange,
  type OnProgress,
  type PromisedPage,
  type RemoteEngine,
} from '@pdf-tools/pdf-core';
import { isRearranged, type AnswerReport, type JobState } from '@pdf-tools/ui';
import type { Output, Task } from '../workspace.ts';

type Report = NonNullable<Extract<JobState, { type: 'done' }>['report']>;

/** The file does not show its lines as they were promised. */
class LinesRefused extends Error {}

/** The changed lines of pages that are still there. */
export function linesOn({ input, pages }: Task): readonly LineChange[] {
  const kept = new Set(pages?.items.map(({ page }) => page));
  return (input.lines ?? []).filter(({ page }) => kept.has(page));
}

/** The engine compares each page with the file, and gives no copy if anything else would change. */
export async function changeLines(
  engine: RemoteEngine,
  source: DocumentId,
  task: Task,
  onProgress: OnProgress,
): Promise<DocumentId> {
  try {
    return await engine.changeLines(source, linesOn(task), onProgress);
  } catch (error) {
    throw error instanceof EngineError && error.code === 'still-there' ? new LinesRefused() : error;
  }
}

/**
 * Reads the finished file again (D-181): the new lines stand in it, the old ones do not, and the pages beside
 * them look as they did. Also says where the old words still are, since a changed line takes them out of that
 * line alone.
 */
export async function lookAtLines(
  engine: RemoteEngine,
  task: Task,
  { blob, drawn }: { readonly blob: Blob; readonly drawn: DocumentId },
  onProgress: OnProgress,
): Promise<Report> {
  const [file] = task.ids;
  if (file === undefined) throw new Error('There is no file');
  const { isAsPromised, left } = await engine.lookAtLines(
    file,
    blob,
    promisedPages(task),
    { document: drawn, isMoved: task.pages !== undefined && isRearranged(task.pages) },
    onProgress,
  );
  if (!isAsPromised) throw new LinesRefused();
  onProgress(1);
  return { type: 'lines', outcome: 'done', left };
}

/** Every page with a changed line, and the pages before and after it in the file. */
function promisedPages(task: Task): PromisedPage[] {
  const changes = Map.groupBy(linesOn(task), ({ page }) => page);
  const wanted = new Set([...changes.keys()].flatMap((page) => [page - 1, page, page + 1]));
  return (task.pages?.items ?? []).flatMap(({ page: from }, page) =>
    wanted.has(from) ? [{ page, from, changes: changes.get(from) ?? [] }] : [],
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
