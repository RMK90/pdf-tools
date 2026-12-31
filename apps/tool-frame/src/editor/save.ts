import type { DocumentId, OnProgress, RemoteEngine } from '@pdf-tools/pdf-core';
import { isRearranged, keptPages } from '@pdf-tools/ui';
import { resultName } from '../names.ts';
import { makeFrom, onePdf } from '../operations.ts';
import type { NamedBlob, Task } from '../workspace.ts';

const SUFFIX = '-edited.pdf';

/** One kind of work, in a copy of what the one before has made. */
interface Step {
  readonly isNeeded: (task: Task) => boolean;
  readonly run: (
    engine: RemoteEngine,
    source: DocumentId,
    task: Task,
    onProgress: OnProgress,
  ) => Promise<DocumentId>;
}

/** In this order every place is still where it was drawn (docs/studies/editor.md). */
const steps: readonly Step[] = [
  // The answers in fields.
  {
    isNeeded: ({ input }) =>
      Object.keys(input.formValues ?? {}).length > 0 || input.flattens === true,
    run: (engine, source, { input }) =>
      engine.fillForm(source, input.formValues ?? {}, { flatten: input.flattens === true }),
  },
  // What lies on the pages.
  {
    isNeeded: ({ input }) => (input.stamps?.places.length ?? 0) > 0,
    run: (engine, source, { input }, onProgress) => {
      const { contents, places } = input.stamps ?? { contents: [], places: [] };
      return engine.stamp(source, contents, places, onProgress);
    },
  },
];

/**
 * Each part of the work in turn, and the pages at the end. So a text stays with its page. New pages are
 * only made when one was changed: that leaves out what belongs to the whole file, such as attachments
 * (docs/tools/pages.md), and writing on a page does not. All that is written goes into one copy, so
 * that no more than three documents are open at once.
 */
export async function saveEdited(
  engine: RemoteEngine,
  task: Task,
  onProgress: OnProgress,
): Promise<NamedBlob> {
  const { id, name, pages } = onePdf(task);
  const needed = steps.filter(({ isNeeded }) => isNeeded(task));
  const makesPages = isRearranged(pages);
  const count = needed.length + (makesPages ? 1 : 0);
  // The button waits until there is something to save.
  if (count === 0) throw new Error('Nothing was changed');
  const partOf = (index: number) => (done: number) => {
    onProgress((index + done) / count);
  };
  let source = id;
  try {
    for (const [index, { run }] of needed.entries()) {
      const before = source;
      source = await run(engine, before, task, partOf(index));
      // The engine goes on in a copy that it made for the step before.
      if (before !== id && before !== source) await engine.close(before);
    }
    const blob = makesPages
      ? await makeFrom(engine, source, keptPages(pages, 'act'), {
          like: id,
          onProgress: partOf(needed.length),
        })
      : await engine.save(source, { protectLike: id });
    return { name: resultName(name, SUFFIX), blob };
  } finally {
    if (source !== id) await engine.close(source);
  }
}
