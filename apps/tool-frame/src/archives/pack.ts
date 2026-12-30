import { EngineError, type EngineSession } from '@pdf-tools/pdf-core';
import { entryNames } from '@pdf-tools/pdf-core/zip/entry-names';
import type { ZipPassword } from '@pdf-tools/pdf-core/zip/write';
import type { ArchiveAnswer, OptionValues, PackedReport } from '@pdf-tools/ui';
import { resultName } from '../names.ts';
import type { LocalOperation, Output, Task } from '../workspace.ts';
import { withoutHiddenData } from './clean.ts';
import { connectZip } from './connect.ts';
import { emailOf } from './email.ts';
import { Engines } from './engines.ts';
import { fitTogether, type Ready } from './fit.ts';
import { smallerOf } from './smaller.ts';

type Cleaned = NonNullable<PackedReport['cleaned']>;

/** Files that are ready, for as long as a person decides about the others. */
interface Waiting {
  readonly ready: readonly (Ready & { readonly isLeft?: true })[];
  readonly others: number;
  readonly password: ZipPassword | undefined;
}

/** Packs any files. The choices of "inspect" say what is taken out of a PDF when that is asked for. */
export function packWith(start: () => EngineSession, ticked: OptionValues): LocalOperation {
  let waiting: Waiting | undefined;
  return async (task, onProgress, signal) => {
    const { options, input } = task;
    const engines = new Engines(signal, start);
    const decided = input.archive?.left;
    const before = decided === undefined ? undefined : waiting;
    waiting = undefined;
    const password = before?.password ?? passwordOf(task);
    const isCleaning = options['clean'] === true;
    let ready: readonly (Ready & { readonly isLeft?: true })[];
    let cleaned: Cleaned | undefined;
    if (before !== undefined) {
      const left = before.ready.filter(({ isLeft }) => isLeft).map(({ name }) => name);
      const isOut = decided === 'leave-out';
      ready = before.ready.filter(({ isLeft }) => !(isOut && isLeft));
      cleaned = {
        count: before.ready.length - left.length - before.others,
        asTheyWere: isOut ? [] : left,
        leftOut: isOut ? left : [],
        others: before.others,
      };
    } else if (isCleaning) {
      const looked = await cleanEach(task, engines, ticked, (share) => {
        onProgress(share * CLEANING);
      });
      ready = looked.ready;
      if (looked.answer !== undefined) {
        const now: Waiting = { ready, others: looked.others, password };
        waiting = now;
        // Whoever goes on starts at once. For everyone else the password is forgotten here.
        signal.addEventListener('abort', () => {
          setTimeout(() => {
            if (waiting === now) waiting = undefined;
          });
        });
        return { report: looked.answer };
      }
      cleaned = {
        count: ready.length - looked.others,
        asTheyWere: [],
        leftOut: [],
        others: looked.others,
      };
    } else {
      ready = task.files.map((file) => ({
        name: file.name,
        file,
        modified: new Date(file.lastModified),
      }));
    }
    const from = isCleaning ? CLEANING : 0;
    return packed({ task, ready, cleaned, password, engines, signal }, (share) => {
      onProgress(from + share * (1 - from));
    });
  };
}

const CLEANING = 0.5;
/** Of the rest: making files smaller, and packing. Then comes the check. */
const [FITTING, PACKING] = [0.6, 0.9];

function passwordOf({ options, input }: Task): ZipPassword | undefined {
  const kind = (['strong', 'weak'] as const).find((known) => known === options['password']);
  if (kind === undefined) return undefined;
  const text = input.archive?.password;
  // The interface does not start without one, and no ZIP may come out open instead.
  if (text === undefined || text === '') throw new Error('This ZIP needs a password');
  return { kind, text };
}

async function cleanEach(
  { files }: Task,
  engines: Engines,
  ticked: OptionValues,
  onProgress: (share: number) => void,
) {
  const ready: (Ready & { readonly isLeft?: true })[] = [];
  const left: ArchiveAnswer['files'][number][] = [];
  let others = 0;
  for (const file of files) {
    const { name } = file;
    const result = await withoutHiddenData(file, engines, ticked);
    // Without the day on which it was changed: that tells something, too.
    if (result.type === 'done') ready.push({ name, file: result.file, without: result.without });
    else ready.push({ name, file, ...(result.type === 'not' ? { isLeft: true as const } : {}) });
    if (result.type === 'not') left.push({ name, why: result.why });
    if (result.type === 'other') others++;
    onProgress(ready.length / files.length);
  }
  const answer: ArchiveAnswer | undefined =
    left.length === 0
      ? undefined
      : { type: 'archive', files: left, canLeaveOut: left.length < files.length };
  return { ready, others, answer };
}

interface Work {
  readonly task: Task;
  readonly ready: readonly Ready[];
  readonly cleaned: Cleaned | undefined;
  readonly password: ZipPassword | undefined;
  readonly engines: Engines;
  readonly signal: AbortSignal;
}

async function packed(
  { task, ready, cleaned, password, engines, signal }: Work,
  onProgress: (share: number) => void,
): Promise<Output> {
  const email = emailOf(task.options);
  const ask = await connectZip(signal);
  const pack = async (files: readonly Ready[], from: number, to: number) => {
    const plain = files.map(({ name, file, modified }) => ({
      name,
      file,
      ...(modified === undefined ? {} : { modified }),
    }));
    const answer = await ask({ pack: plain, password }, (share) => {
      onProgress(from + share * (to - from));
    });
    if (!('packed' in answer)) throw new EngineError('engine-failure');
    return { ...answer, plain };
  };
  let made = await pack(ready, 0, email === undefined ? PACKING : FITTING / 4);
  let files = ready;
  if (email !== undefined && made.packed.size > email.room) {
    const { sizes } = made;
    const own = made.packed.size - sizes.reduce((sum, size) => sum + size, 0);
    files = await fitTogether(
      ready,
      { sizes, room: email.room - own },
      ({ file, without }) => smallerOf(file, without, engines),
      (share) => {
        onProgress(FITTING / 4 + share * FITTING * 0.75);
      },
    );
    made = await pack(files, FITTING, PACKING);
  }
  const answer = await ask(
    { check: made.packed, files: made.plain, password: password?.text },
    (share) => {
      onProgress(PACKING + share * (1 - PACKING));
    },
  );
  if (!('isRight' in answer) || !answer.isRight) throw new EngineError('engine-failure');
  const names = entryNames(files.map(({ name }) => name));
  const [only, ...more] = files;
  return {
    name: only !== undefined && more.length === 0 ? resultName(only.name, '.zip') : 'files.zip',
    blob: made.packed,
    report: {
      type: 'packed',
      count: files.length,
      password: password?.kind ?? 'none',
      smaller: files.flatMap(({ file }, at) => {
        const before = ready[at]?.file.size ?? 0;
        return file.size < before ? [{ name: names[at] ?? '', before, after: file.size }] : [];
      }),
      ...(email === undefined ? {} : { email: { ...email, fits: made.packed.size <= email.room } }),
      ...(cleaned === undefined ? {} : { cleaned }),
    },
  };
}
