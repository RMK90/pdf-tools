import type { DocumentId, OnProgress, RemoteEngine } from '@pdf-tools/pdf-core';
import { isRearranged, isTurned, keptPages } from '@pdf-tools/ui';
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
    isNeeded: (task) => placesOn(task).length > 0,
    run: (engine, source, task, onProgress) =>
      engine.stamp(source, task.input.stamps?.contents ?? [], placesOn(task), onProgress),
  },
  // What is drawn over them, which stays something of its own that other programs can change.
  {
    isNeeded: (task) => drawnOn(task).length > 0,
    run: (engine, source, task, onProgress) =>
      engine.annotate(source, task.input.drawn?.contents ?? [], drawnOn(task), onProgress),
  },
  // Turns alone, in the file itself, so that it keeps the rest. Pages that are made anew are turned as they are made.
  {
    isNeeded: ({ pages }) => pages !== undefined && isTurned(pages) && !isRearranged(pages),
    run: (engine, source, { pages }) =>
      engine.turn(
        source,
        (pages?.items ?? []).flatMap(({ page, rotation }) =>
          rotation === 0 ? [] : [{ page, by: rotation }],
        ),
      ),
  },
];

/** What lay on a page that was deleted is not written anywhere. */
const placesOn = ({ input, pages }: Task) => onKept(input.stamps?.places ?? [], pages);
const drawnOn = ({ input, pages }: Task) => onKept(input.drawn?.annotations ?? [], pages);

function onKept<One extends { readonly page: number }>(all: readonly One[], pages: Task['pages']) {
  const kept = new Set(pages?.items.map(({ page }) => page));
  return all.filter(({ page }) => kept.has(page));
}

/**
 * Each part of the work in turn, and the pages at the end. So a text stays with its page. New pages are
 * only made when one was moved or deleted: that leaves out what belongs to the whole file, such as attachments
 * (docs/tools/pages.md), and writing on a page or turning it does not. All that is written goes into one copy,
 * so that no more than three documents are open at once.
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
