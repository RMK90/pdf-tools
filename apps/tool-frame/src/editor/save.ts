import type {
  DocumentId,
  FormValues,
  OnProgress,
  PageCrop,
  RemoteEngine,
} from '@pdf-tools/pdf-core';
import {
  boxOf,
  isRearranged,
  isTurned,
  keptPages,
  originOf,
  type DrawnInput,
  type PageItem,
  type StampInput,
} from '@pdf-tools/ui';
import { resultName } from '../names.ts';
import { makeFrom, onePdf } from '../operations.ts';
import { pageSuffix } from '../split-plan.ts';
import type { NamedBlob, Task } from '../workspace.ts';
import { answersOf } from './added-fields.ts';
import { isFinished, type Finish } from './finish.ts';
import { changeLines, linesOf, lookAtLines, lookAtLinesAgain } from './lines.ts';
import { lookAtMarks } from './marks.ts';

const SUFFIX = '-edited.pdf';
/** The work on the finished file takes about as long as so many kinds of work on its pages. */
const FINISH = 4;

/** Whether the pages of the result are made anew: some alone are saved, or they are others than in the file. */
const makesPages = ({ pages, input }: Task): boolean =>
  input.only !== undefined || (pages !== undefined && isRearranged(pages));

/** What there is to do in one file, with its own numbers of pages and names of fields. */
interface OwnTask extends Task {
  readonly crops: readonly PageCrop[];
}

/** One kind of work, in a copy of what the one before has made. */
interface Step {
  readonly isNeeded: (task: OwnTask) => boolean;
  readonly run: (
    engine: RemoteEngine,
    source: DocumentId,
    task: OwnTask,
    onProgress: OnProgress,
  ) => Promise<DocumentId>;
}

/** In this order every place is still where it was drawn (docs/studies/editor.md). */
const steps: readonly Step[] = [
  // Lines of the file. They are found by their place in the file as it was opened.
  {
    isNeeded: (task) => linesOf(task).length > 0,
    run: changeLines,
  },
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
  // The marks that the file has. Before new ones come, which would change their places in the list of a page.
  {
    isNeeded: ({ input }) => (input.fileMarks?.length ?? 0) > 0,
    run: (engine, source, { input }) => engine.changeMarks(source, input.fileMarks ?? []),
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
  // What stays of the pages. After everything that is put on them, whose places count from the corner of the page as
  // it was. Before the turns, since a page is cropped as it is in its file, whichever way it is turned here.
  {
    isNeeded: ({ crops }) => crops.length > 0,
    run: (engine, source, { crops }) => engine.crop(source, crops),
  },
  // Turns alone, in the file itself, so that it keeps the rest. Pages that are made anew are turned as they are made.
  {
    isNeeded: (task) => task.pages !== undefined && isTurned(task.pages) && !makesPages(task),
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
  /** As it was opened, or with copies of its pages after them all. */
  readonly id: DocumentId;
  /** Opened here, and closed here. */
  readonly isOwn: boolean;
  /** Of every page that is kept, the number in this file, by the one among all pages. */
  readonly numbers: Numbers;
  readonly task: OwnTask;
}
type Numbers = ReadonlyMap<number, number>;

/** The files whose pages are kept, each with its part of the work. */
async function sourcesOf(
  engine: RemoteEngine,
  task: Task,
  kept: readonly PageItem[],
): Promise<readonly Source[]> {
  const { id, pages } = onePdf(task);
  const { added = [], input } = task;
  const own = { id, key: undefined, first: 0, count: pages.own, hasFields: true };
  const crops = (input.crops ?? []).flatMap(({ page, share }): PageCrop[] => {
    const shape = pages.shapes[page];
    if (shape === undefined) return [];
    const { x, y, width, height } = boxOf(share, shape);
    return [{ page, box: [x, y, width, height] }];
  });
  const sources: Source[] = [];
  for (const { id: opened, key, first, count, hasFields } of [own, ...added]) {
    const numbers = new Map<number, number>();
    /** In the order of their numbers, so that the same copies are made of the same pages each time. */
    const copies: { readonly page: number; readonly origin: number }[] = [];
    for (const { page } of kept) {
      const origin = originOf(pages, page) - first;
      if (origin < 0 || origin >= count) continue;
      if (pages.copies.has(page)) copies.push({ page, origin });
      else numbers.set(page, origin);
    }
    copies.sort((one, other) => one.page - other.page);
    for (const [at, { page }] of copies.entries()) numbers.set(page, count + at);
    if (numbers.size === 0) continue;
    const isOwn = copies.length > 0;
    const document = isOwn
      ? await engine.openWithCopies(
          opened,
          copies.map(({ origin }) => origin),
        )
      : opened;
    const answers = {
      ...answersOf(input.formValues, key),
      ...(isOwn &&
        (await answersOnCopies(engine, document, input.formValues, { key, numbers, copies }))),
    };
    sources.push({
      ...{ id: document, isOwn, numbers },
      task: {
        ...task,
        crops: thoseIn(crops, numbers),
        input: {
          lines: thoseIn(input.lines ?? [], numbers),
          fileMarks: thoseIn(input.fileMarks ?? [], numbers),
          stamps: stampsIn(input.stamps, numbers),
          drawn: drawnIn(input.drawn, numbers),
          formValues: answers,
          flattens: input.flattens === true && hasFields,
          ...(input.only && { only: input.only }),
        },
      },
    });
  }
  return sources;
}

/**
 * Answers in the fields of copies, with the keys that those fields have. They stand on a copy in the order in which
 * they stand on its page.
 */
async function answersOnCopies(
  engine: RemoteEngine,
  document: DocumentId,
  values: FormValues | undefined,
  {
    key,
    numbers,
    copies,
  }: {
    readonly key: string | undefined;
    readonly numbers: Numbers;
    readonly copies: readonly { readonly page: number; readonly origin: number }[];
  },
): Promise<FormValues> {
  const answered = copies.map((copy) => ({ ...copy, own: answersOf(values, key, copy.page) }));
  if (answered.every(({ own }) => Object.keys(own).length === 0)) return {};
  const { fields } = await engine.formFields(document);
  const byPage = Map.groupBy(fields, ({ page }) => page);
  const found: Record<string, FormValues[string]> = {};
  for (const { page, origin, own } of answered) {
    const here = byPage.get(numbers.get(page) ?? -1) ?? [];
    for (const [at, field] of (byPage.get(origin) ?? []).entries()) {
      const [value, copy] = [own[field.key], here[at]];
      if (value !== undefined && copy !== undefined) found[copy.key] = value;
    }
  }
  return found;
}

/** Of things on pages, those in one file. What lay on a page that was deleted is not written anywhere. */
function stampsIn(
  { contents, places }: StampInput = { contents: [], places: [] },
  numbers: Numbers,
): StampInput {
  const here = thoseIn(places, numbers);
  const used = [...new Set(here.map(({ content }) => content))];
  return {
    contents: used.flatMap((content) => contents[content] ?? []),
    places: here.map((place) => ({ ...place, content: used.indexOf(place.content) })),
  };
}

/** The same of what is drawn over them. Only stamps have a content. */
function drawnIn(
  { contents, annotations }: DrawnInput = { contents: [], annotations: [] },
  numbers: Numbers,
): DrawnInput {
  const here = thoseIn(annotations, numbers);
  const used = [...new Set(here.flatMap((one) => (one.kind === 'stamp' ? [one.content] : [])))];
  return {
    contents: used.flatMap((content) => contents[content] ?? []),
    annotations: here.map((one) =>
      one.kind === 'stamp' ? { ...one, content: used.indexOf(one.content) } : one,
    ),
  };
}

/**
 * With the numbers that the pages have in that file. A changed line on a page that was deleted, or is not
 * saved, is not written anywhere either.
 */
const thoseIn = <One extends { readonly page: number }>(
  all: readonly One[],
  numbers: Numbers,
): readonly One[] =>
  all.flatMap((one) => {
    const page = numbers.get(one.page);
    return page === undefined ? [] : [{ ...one, page }];
  });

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
  finish?: Finish,
): Promise<NamedBlob> {
  const { id, name, pages } = onePdf(task);
  const { only } = task.input;
  const all = keptPages(pages, 'act');
  const kept = only === undefined ? all : all.filter(({ page }) => only.includes(page));
  const isNew = makesPages(task);
  const opened = await sourcesOf(engine, task, kept);
  const sources = opened.map((source) => ({
    ...source,
    needed: steps.filter(({ isNeeded }) => isNeeded(source.task)),
  }));
  const works = sources.reduce((sum, { needed }) => sum + needed.length, isNew ? 1 : 0);
  const isLast = finish !== undefined && isFinished(task) ? finish : undefined;
  // The button waits until there is something to save. All of that may have been on added pages that are gone.
  if (works === 0 && isLast === undefined && pages.shapes.length === pages.own)
    throw new Error('Nothing was changed');
  if (kept.length === 0) throw new Error('No page was chosen');
  const withLines = sources.filter((source) => linesOf(source.task).length > 0);
  /** To look at the lines once more, in the file that is handed over, comes after its last work. */
  const [asEdited, last] = [works + withLines.length, isLast === undefined ? 0 : FINISH];
  const count = asEdited + last;
  let done = 0;
  const partOf = (index: number) => (share: number) => {
    onProgress((index + share) / count);
  };
  const close = async (source: DocumentId) => {
    const copy = written.get(source);
    written.delete(source);
    if (copy !== undefined && copy !== source) await engine.close(copy);
  };
  /** What each file has become. */
  const written = new Map<DocumentId, DocumentId>();
  try {
    for (const { id: source, task: own, needed } of sources) {
      written.set(source, source);
      for (const { run } of needed) {
        const before = written.get(source) ?? source;
        const after = await run(engine, before, own, partOf(done++));
        written.set(source, after);
        // The engine goes on in a copy that it made for the step before.
        if (before !== source && before !== after) await engine.close(before);
      }
    }
    const looks = withLines.map(({ id: source, numbers, task: { input } }) => ({
      ...{ opened: source, drawn: written.get(source) ?? source, changes: input.lines ?? [] },
      places: kept.map(({ page }) => numbers.get(page)),
    }));
    const withMarks = sources.map(({ id: source, task: { input } }) => ({
      ...{ id: source, changes: input.fileMarks ?? [], drawn: input.drawn },
    }));
    /** The finished file, once the marks and the lines in it were looked at. */
    const finished = async (suffix: string, edited: Blob): Promise<NamedBlob> => {
      const named = resultName(name, suffix);
      const work =
        looks.length === 0
          ? undefined
          : await lookAtLines(engine, { blob: edited, isMoved: isNew, looks }, (nth, share) => {
              partOf(works + nth)(share);
            });
      if (isLast === undefined) {
        await lookAtMarks(engine, withMarks, edited, id);
        return { name: named, blob: edited, ...(work && { report: work }) };
      }
      // Their memory is needed for what comes now.
      for (const source of sources) await close(source.id);
      const done = await isLast(engine, task, { blob: edited, like: id }, (share) => {
        onProgress((asEdited + share * last) / count);
      });
      const { blob, report, opened: like } = done;
      try {
        await lookAtMarks(engine, withMarks, blob, like);
        if (work !== undefined) await lookAtLinesAgain(engine, { edited, like: id, looks }, done);
        return { name: named, blob, report: { ...report, ...(work && { work }) } };
      } finally {
        await engine.close(like);
      }
    };
    // Nothing was written, so that it is the file as it was chosen.
    const [chosen] = task.files;
    if (works === 0 && chosen !== undefined) return await finished(SUFFIX, chosen);
    if (!isNew) {
      return await finished(SUFFIX, await engine.save(written.get(id) ?? id, { protectLike: id }));
    }
    const picks = kept.flatMap(({ page, rotation }) => {
      const source = sources.find(({ numbers }) => numbers.has(page));
      const document = source && written.get(source.id);
      const own = source?.numbers.get(page);
      return document === undefined || own === undefined ? [] : [{ document, page: own, rotation }];
    });
    const blob = await makeFrom(engine, picks, { like: id, onProgress: partOf(done) });
    const suffix = only === undefined ? SUFFIX : suffixOf(kept.map((item) => all.indexOf(item)));
    return await finished(suffix, blob);
  } finally {
    for (const source of sources) {
      await close(source.id);
      if (source.isOwn) await engine.close(source.id);
    }
  }
}

/** By the places of the pages in the file as it stands now, if they follow on from each other. */
const suffixOf = (positions: readonly number[]) =>
  positions.every((position, index) => position === (positions[0] ?? 0) + index)
    ? pageSuffix(positions)
    : '-extracted.pdf';
