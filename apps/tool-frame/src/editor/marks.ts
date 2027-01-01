import type { DocumentId, FileMarkChange, Promised, RemoteEngine } from '@pdf-tools/pdf-core';
import type { DrawnInput } from '@pdf-tools/ui';
import { checked } from '../checked.ts';

type GoneMarks = NonNullable<Promised['marks']>;

/** One of the files whose pages the result has, as it was opened, and what becomes of its marks. */
interface Source {
  readonly id: DocumentId;
  readonly changes: readonly FileMarkChange[];
  readonly drawn: DrawnInput | undefined;
}

/**
 * Looks for marks of the file that were removed, moved or given other words, in the file that is handed over (D-181,
 * docs/tools/edit-pdf-marks.md). One that stays can look just like one that is gone, or say the same.
 */
export async function lookAtMarks(
  engine: RemoteEngine,
  sources: readonly Source[],
  finished: Blob,
  /** An open file whose password it has. */
  like: DocumentId,
): Promise<void> {
  if (sources.every(({ changes }) => changes.length === 0)) return;
  const gone = (
    await Promise.all(sources.map(({ id, changes }) => engine.marksGone(id, changes)))
  ).flat();
  if (gone.length === 0) return;
  const twins = await Promise.all(
    sources.map(({ id, changes }) => engine.markTwins(id, changes, gone)),
  );
  const said = sources.flatMap(
    ({ drawn }) => drawn?.annotations.map((one) => ('text' in one ? one.text.trim() : '')) ?? [],
  );
  const marks: GoneMarks = gone.map((trace, at) => ({
    ...trace,
    most:
      twins.reduce((sum, counts) => sum + (counts[at] ?? 0), 0) +
      // Somebody can write the same again.
      (trace.text === undefined ? 0 : said.filter((text) => text === trace.text).length),
  }));
  await checked(engine, finished, { marks }, like);
}
