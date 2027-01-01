import {
  EngineError,
  isPageText,
  type DocumentId,
  type OnProgress,
  type PageText,
  type RemoteEngine,
  type Thing,
} from '@pdf-tools/pdf-core';
import {
  chosenThings,
  stayingThings,
  type FinishedFile,
  type OptionValues,
  type RefusedFinish,
} from '@pdf-tools/ui';
import { emailOf } from '../archives/email.ts';
import { checked } from '../checked.ts';
import type { Task } from '../workspace.ts';

/**
 * What becomes of the finished file before it is handed over: without hidden data, then smaller, then a password
 * (docs/tools/edit-pdf-finish.md). Each is the work of the tool of that name, and what it promises is looked for
 * in the file at the very end.
 */

/** Hidden data that cannot be left out. Nobody gets a file, only the reason. */
export class FinishRefused extends Error {
  readonly report: RefusedFinish;

  constructor(report: RefusedFinish) {
    super('Hidden data could not be left out');
    this.report = report;
  }
}

export interface Finished {
  readonly blob: Blob;
  readonly report: FinishedFile;
  /** The finished file, open, with the password that it needs. */
  readonly opened: DocumentId;
  /** Text that nobody saw was taken out. */
  readonly lacksText: boolean;
}

export type Finish = (
  engine: RemoteEngine,
  task: Task,
  /** The file as it was edited, and an open one whose password it has. */
  edited: { readonly blob: Blob; readonly like: DocumentId },
  onProgress: OnProgress,
) => Promise<Finished>;

/** Whether there is anything to do with the finished file. */
export const isFinished = ({ input: { finish, newPassword } }: Task): boolean =>
  newPassword !== undefined || (finish !== undefined && (finish.hidden || finish.size !== 'same'));

/** How long the engine looks at pages before it says how far it is, in milliseconds. */
const INSPECT_TIME = 250;
/** Pixels per inch. Below it, small print in a scan is hard to read (SCAN_FLOOR of the engine). */
const LEAST_FOR_SCANS = 120;
/** Looking at the pages is about this share of leaving something out. */
const LOOK = 0.4;
const NOTHING = { print: false, copy: false, edit: false };

/** What was left out of a file, and how the pages read since that hid text. */
interface Cleaned {
  readonly blob: Blob;
  readonly things: readonly Thing[];
  readonly texts: readonly (readonly [page: number, text: string])[];
  readonly report: NonNullable<FinishedFile['hidden']>;
}

/** "ticked" is what the tool "inspect" leaves out by itself. */
export const finishing =
  (ticked: OptionValues): Finish =>
  async (engine, task, edited, onProgress) => {
    const { finish, newPassword: password } = task.input;
    const { like } = edited;
    const size = finish?.size ?? 'same';
    const email =
      size === 'email'
        ? emailOf({ email: finish?.email ?? '', megabytes: finish?.megabytes ?? 0 })
        : undefined;
    const isHidden = finish?.hidden === true;
    const partOf = shares([isHidden ? 3 : 0, size === 'same' ? 0 : 3, 1], onProgress);

    const wanted = Object.fromEntries(
      Object.entries(ticked).filter(([name]) => !finish?.keep.some((thing) => thing === name)),
    );
    const cleaned = isHidden ? await withoutHidden(engine, edited, wanted, partOf(0)) : undefined;

    const { blob, scanDpi } = await withOpen(
      engine,
      { blob: cleaned?.blob ?? edited.blob, like },
      async (id, file): Promise<{ blob: Blob; scanDpi?: number | undefined }> => {
        const lock = password === undefined ? {} : { password };
        if (size === 'smaller') {
          const settings = { preset: 'balanced', ...lock } as const;
          return { blob: (await engine.compress(id, settings, partOf(1))).file };
        }
        if (email !== undefined) {
          const settings = { target: email.room, ...lock };
          const made = await engine.compressToSize(id, settings, partOf(1));
          return { blob: made.file, scanDpi: made.scanDpi };
        }
        if (password === undefined) return { blob: file };
        return { blob: await engine.protect(id, { password, forbid: NOTHING }) };
      },
    );

    const opened =
      password === undefined
        ? await engine.openLike(blob, like)
        : await engine.open(blob, password);
    try {
      if (password !== undefined) await expectLocked(engine, blob);
      if (cleaned !== undefined) await expectClean(engine, { blob, opened }, cleaned);
    } catch (error) {
      await engine.close(opened);
      throw error;
    }
    partOf(2)(1);
    return {
      ...{ blob, opened, lacksText: (cleaned?.texts.length ?? 0) > 0 },
      report: {
        ...{ type: 'finish', outcome: 'done', isLocked: password !== undefined },
        ...(size !== 'same' && {
          size: {
            ...{ before: sizeBefore(task, edited.blob), after: blob.size },
            ...(email && { email: { ...email, fits: blob.size <= email.room } }),
            ...(scanDpi !== undefined && scanDpi < LEAST_FOR_SCANS && { scanDpi }),
          },
        }),
        ...(cleaned && { hidden: cleaned.report }),
      },
    };
  };

interface File {
  readonly blob: Blob;
  /** An open file whose password it has. */
  readonly like: DocumentId;
}

/** Opened for one piece of work alone, so that the engine never holds two states of the file at once. */
async function withOpen<Result>(
  engine: RemoteEngine,
  { blob, like }: File,
  work: (id: DocumentId, blob: Blob) => Promise<Result>,
): Promise<Result> {
  const id = await engine.openLike(blob, like);
  try {
    return await work(id, blob);
  } finally {
    await engine.close(id);
  }
}

/** As the tool "inspect" does it with what is ticked there. */
async function withoutHidden(
  engine: RemoteEngine,
  file: File,
  ticked: OptionValues,
  onProgress: OnProgress,
): Promise<Cleaned> {
  const { copy, things, stays, pages } = await withOpen(engine, file, async (id) => {
    const count = await engine.pageCount(id);
    const facts = await engine.inspectFile(id);
    let { findings } = facts;
    for (let looked = 0; looked < count;) {
      const found = await engine.inspectPages(id, looked, INSPECT_TIME);
      findings = [...findings, ...found.findings];
      looked = found.next;
      onProgress((looked / count) * LOOK);
    }
    const inspection = { ...facts, findings, looked: count, pages: count };
    const chosen = chosenThings(inspection, ticked);
    const lostText = findings.flatMap(({ thing, page }) =>
      page !== undefined && chosen.some((one) => one === thing && isPageText(one)) ? [page] : [],
    );
    return {
      ...{ things: chosen, stays: stayingThings(inspection, ticked), pages: new Set(lostText) },
      copy:
        chosen.length === 0
          ? undefined
          : await engine.cleanCopy(id, chosen, (share) => {
              onProgress(LOOK + share * (1 - LOOK));
            }),
    };
  });
  if (copy === undefined)
    return { ...file, things, texts: [], report: { removed: {}, stays, wasSigned: false } };
  if (copy.outcome === 'refused') throw new FinishRefused({ type: 'finish', ...copy });
  const { file: blob, removed, wasSigned } = copy;
  const texts = await withOpen(engine, { ...file, blob }, (id) => textsOf(engine, id, pages));
  return { blob, things, texts, report: { removed, stays, wasSigned } };
}

async function textsOf(
  engine: RemoteEngine,
  id: DocumentId,
  pages: Iterable<number>,
): Promise<Cleaned['texts']> {
  const texts: [number, string][] = [];
  for (const page of pages) texts.push([page, await engine.extractText(id, page)]);
  return texts;
}

/** It does not open without its password. */
async function expectLocked(engine: RemoteEngine, blob: Blob): Promise<void> {
  try {
    await engine.close(await engine.open(blob));
  } catch (error) {
    if (error instanceof EngineError && error.code === 'encrypted-needs-password') return;
    throw error;
  }
  throw new EngineError('engine-failure');
}

/**
 * What was left out is still gone, in the file that is handed over (D-181): each kind by code that took nothing
 * out, and text that nobody saw by what its pages say.
 */
async function expectClean(
  engine: RemoteEngine,
  { blob, opened }: Pick<Finished, 'blob' | 'opened'>,
  { things, texts }: Cleaned,
): Promise<void> {
  const without = things.filter((thing): thing is Exclude<Thing, PageText> => !isPageText(thing));
  await checked(engine, blob, { without }, opened);
  const now = await textsOf(
    engine,
    opened,
    texts.map(([page]) => page),
  );
  if (now.some(([, text], at) => text !== texts[at]?.[1])) throw new EngineError('still-there');
}

/**
 * What the file would weigh without the work at its size. Writing a file anew can make it smaller or larger by
 * itself, so that the smaller of the two counts, unless pages came with it.
 */
const sizeBefore = ({ sizes: [chosen = Infinity], added = [] }: Task, { size }: Blob): number =>
  added.length > 0 ? size : Math.min(chosen, size);

/** Gives each part of the work its share of the whole, by how long it takes. */
function shares(weights: readonly number[], onProgress: OnProgress) {
  const all = weights.reduce((sum, weight) => sum + weight, 0);
  return (part: number): OnProgress => {
    const before = weights.slice(0, part).reduce((sum, weight) => sum + weight, 0);
    return (share) => {
      onProgress((before + share * (weights[part] ?? 0)) / all);
    };
  };
}
