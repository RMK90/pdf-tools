import type { DocumentId, OnProgress, RemoteEngine } from '@pdf-tools/pdf-core';
import {
  isRearranged,
  isTurned,
  keptPages,
  type DrawnInput,
  type PageItem,
  type StampInput,
} from '@pdf-tools/ui';
import { resultName } from '../names.ts';
import { makeFrom, onePdf } from '../operations.ts';
import { pageSuffix } from '../split-plan.ts';
import type { NamedBlob, Task } from '../workspace.ts';
import { answersOf } from './added-fields.ts';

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
    run: (engine, source, { input }, onProgress) =>
      engine.stamp(source, input.stamps?.contents ?? [], input.stamps?.places ?? [], onProgress),
  },
  // What is drawn over them, which stays something of its own that other programs can change.
  {
    isNeeded: ({ input }) => (input.drawn?.annotations.length ?? 0) > 0,
    run: (engine, source, { input }, onProgress) =>
      engine.annotate(
        source,
        input.drawn?.contents ?? [],
        input.drawn?.annotations ?? [],
        onProgress,
      ),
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

/** A file that pages of the result come from: the one that was opened, or one whose pages were added. */
interface Source {
  readonly id: DocumentId;
  /** The number of its first page among all pages, and how many it has. */
  readonly first: number;
  readonly count: number;
  /** What there is to do in it, with its own numbers of pages and names of fields. */
  readonly task: Task;
}

const isIn = ({ first, count }: Pick<Source, 'first' | 'count'>, page: number) =>
  page >= first && page < first + count;

/** The files whose pages are kept, each with its part of the work. */
function sourcesOf(task: Task, kept: readonly PageItem[]): readonly Source[] {
  const { id, pages } = onePdf(task);
  const { added = [] } = task;
  const own = { id, key: undefined, first: 0, count: pages.own, hasFields: true };
  const numbers = new Set(kept.map(({ page }) => page));
  return [own, ...added]
    .filter((source) => kept.some(({ page }) => isIn(source, page)))
    .map(({ key, hasFields, ...source }) => ({
      ...source,
      task: {
        ...task,
        input: {
          stamps: stampsIn(task.input.stamps, source, numbers),
          drawn: drawnIn(task.input.drawn, source, numbers),
          formValues: answersOf(task.input.formValues, key),
          flattens: task.input.flattens === true && hasFields,
        },
      },
    }));
}

/** Of things on pages, those in one file. What lay on a page that was deleted is not written anywhere. */
function stampsIn(
  { contents, places }: StampInput = { contents: [], places: [] },
  source: Pick<Source, 'first' | 'count'>,
  kept: ReadonlySet<number>,
): StampInput {
  const here = thoseIn(places, source, kept);
  const used = [...new Set(here.map(({ content }) => content))];
  return {
    contents: used.flatMap((content) => contents[content] ?? []),
    places: here.map((place) => ({ ...place, content: used.indexOf(place.content) })),
  };
}

/** The same of what is drawn over them. Only stamps have a content. */
function drawnIn(
  { contents, annotations }: DrawnInput = { contents: [], annotations: [] },
  source: Pick<Source, 'first' | 'count'>,
  kept: ReadonlySet<number>,
): DrawnInput {
  const here = thoseIn(annotations, source, kept);
  const used = [...new Set(here.flatMap((one) => (one.kind === 'stamp' ? [one.content] : [])))];
  return {
    contents: used.flatMap((content) => contents[content] ?? []),
    annotations: here.map((one) =>
      one.kind === 'stamp' ? { ...one, content: used.indexOf(one.content) } : one,
    ),
  };
}

/** With the numbers that the pages have in that file. */
const thoseIn = <One extends { readonly page: number }>(
  all: readonly One[],
  source: Pick<Source, 'first' | 'count'>,
  kept: ReadonlySet<number>,
): readonly One[] =>
  all
    .filter(({ page }) => kept.has(page) && isIn(source, page))
    .map((one) => ({ ...one, page: one.page - source.first }));

/**
 * Each part of the work in turn, and the pages at the end. So a text stays with its page. New pages are
 * only made when one was added, moved or deleted: that leaves out what belongs to the whole file, such as
 * attachments (docs/tools/pages.md), and writing on a page or turning it does not. All that is written into a
 * file goes into one copy of it, so that no more than three documents are open at once, and with an added file
 * that is written on, two more.
 */
export async function saveEdited(
  engine: RemoteEngine,
  task: Task,
  onProgress: OnProgress,
): Promise<NamedBlob> {
  const { id, name, pages } = onePdf(task);
  const { only } = task.input;
  const all = keptPages(pages, 'act');
  const kept = only === undefined ? all : all.filter(({ page }) => only.includes(page));
  const makesPages = only !== undefined || isRearranged(pages);
  const sources = sourcesOf(task, kept).map((source) => ({
    ...source,
    needed: steps.filter(({ isNeeded }) => isNeeded(source.task)),
  }));
  const count = sources.reduce((sum, { needed }) => sum + needed.length, makesPages ? 1 : 0);
  // The button waits until there is something to save. All of that may have been on added pages that are gone.
  if (count === 0 && pages.shapes.length === pages.own) throw new Error('Nothing was changed');
  if (kept.length === 0) throw new Error('No page was chosen');
  let done = 0;
  const partOf = (index: number) => (share: number) => {
    onProgress((index + share) / count);
  };
  /** What each file has become, by its first page. */
  const written = new Map<number, DocumentId>();
  try {
    for (const { id: opened, first, task: own, needed } of sources) {
      written.set(first, opened);
      for (const { run } of needed) {
        const before = written.get(first) ?? opened;
        const after = await run(engine, before, own, partOf(done++));
        written.set(first, after);
        // The engine goes on in a copy that it made for the step before.
        if (before !== opened && before !== after) await engine.close(before);
      }
    }
    if (!makesPages) {
      const blob = await engine.save(written.get(0) ?? id, { protectLike: id });
      return { name: resultName(name, SUFFIX), blob };
    }
    const picks = kept.flatMap(({ page, rotation }) => {
      const source = sources.find((one) => isIn(one, page));
      const document = source && written.get(source.first);
      return source === undefined || document === undefined
        ? []
        : [{ document, page: page - source.first, rotation }];
    });
    const blob = await makeFrom(engine, picks, { like: id, onProgress: partOf(done) });
    const suffix = only === undefined ? SUFFIX : suffixOf(kept.map((item) => all.indexOf(item)));
    return { name: resultName(name, suffix), blob };
  } finally {
    for (const { id: opened, first } of sources) {
      const copy = written.get(first);
      if (copy !== undefined && copy !== opened) await engine.close(copy);
    }
  }
}

/** By the places of the pages in the file as it stands now, if they follow on from each other. */
const suffixOf = (positions: readonly number[]) =>
  positions.every((position, index) => position === (positions[0] ?? 0) + index)
    ? pageSuffix(positions)
    : '-extracted.pdf';
