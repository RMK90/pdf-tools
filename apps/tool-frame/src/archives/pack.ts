import { EngineError, type EngineSession } from '@pdf-tools/pdf-core';
import { entryNames } from '@pdf-tools/pdf-core/zip/entry-names';
import type { ZipPassword } from '@pdf-tools/pdf-core/zip/write';
import type { ArchiveAnswer, OptionValues, PackedReport } from '@pdf-tools/ui';
import { resultName } from '../names.ts';
import type { LocalOperation, NamedBlob, Output, Task } from '../workspace.ts';
import { withoutHiddenData } from './clean.ts';
import { connectZip, type AskZip } from './connect.ts';
import { emailOf } from './email.ts';
import { Engines } from './engines.ts';
import {
  fitTo,
  fitTogether,
  leastWeight,
  planned,
  weigh,
  type Fitted,
  type Plan,
  type Ready,
  type Weighed,
} from './fit.ts';
import { smallerOf, type MakeSmaller } from './smaller.ts';
import { lockOf } from './weight.ts';

type Cleaned = NonNullable<PackedReport['cleaned']>;
type Left = Ready & { readonly isLeft?: true };
type OnShare = (share: number) => void;

/** What to pack, once nothing is left to ask about its hidden data. */
interface Load {
  readonly files: readonly Ready[];
  readonly cleaned: Cleaned | undefined;
  readonly password: ZipPassword | undefined;
}

/** What is ready, for as long as a person decides how it goes on. */
type Waiting =
  | {
      readonly asks: 'left';
      readonly files: readonly Left[];
      readonly others: number;
      readonly password: ZipPassword | undefined;
    }
  | {
      readonly asks: 'size';
      readonly load: Load;
      readonly weighed: readonly Weighed[];
      readonly plan: Plan;
    };

/** The words that end up in the names of files. */
export interface ZipNames {
  /** Such as "files 1 of 3.zip". */
  readonly oneOf: (number: string, total: string) => string;
}

/** The ZIP inside, when the names are hidden. It says nothing, and is not called like the one around it. */
const innerName = (number?: number) =>
  number === undefined ? 'inside.zip' : `inside ${String(number)}.zip`;
/** The usual name. That of a file would tell what the tick is to hide. */
const PLAIN_NAME = 'files.zip';

/** Packs any files. The choices of "inspect" say what is taken out of a PDF when that is asked for. */
export function packWith(
  start: () => EngineSession,
  ticked: OptionValues,
  names: ZipNames,
): LocalOperation {
  let waiting: Waiting | undefined;
  return async (task, onProgress, signal) => {
    const engines = new Engines(signal, start);
    const { left, send } = task.input.archive ?? {};
    const before = waiting;
    waiting = undefined;
    const ask = (now: Waiting, report: ArchiveAnswer): Output => {
      waiting = now;
      // Whoever goes on starts at once. For everyone else the password is forgotten here.
      signal.addEventListener('abort', () => {
        setTimeout(() => {
          if (waiting === now) waiting = undefined;
        });
      });
      return { report };
    };
    const packer = new Packer(task, await connectZip(signal), names);
    if (send !== undefined && before?.asks === 'size') {
      const { load, weighed, plan } = before;
      return send === 'several'
        ? packer.several(load, weighed, plan, makerWith(engines, task.options), onProgress)
        : packer.whole(load, onProgress);
    }
    let load: Load;
    let from = 0;
    if (left !== undefined && before?.asks === 'left') {
      load = decided(before, left);
    } else if (task.options['clean'] === true) {
      from = CLEANING;
      const password = passwordOf(task);
      const { files, others, answer } = await cleanEach(task, engines, ticked, (share) => {
        onProgress(share * CLEANING);
      });
      if (answer !== undefined) return ask({ asks: 'left', files, others, password }, answer);
      const count = files.length - others;
      load = { files, password, cleaned: { count, asTheyWere: [], leftOut: [], others } };
    } else {
      load = {
        files: task.files.map((file) => ({
          name: file.name,
          file,
          modified: new Date(file.lastModified),
        })),
        password: passwordOf(task),
        cleaned: undefined,
      };
    }
    const onShare = part(onProgress, from, 1);
    const email = emailOf(task.options);
    if (email === undefined) return packer.whole(load, onShare);

    const first = await packer.pack(load, load.files, undefined, part(onShare, 0, TRYING));
    if (first.packed.size <= email.room)
      return packer.finish(
        load,
        load.files.map((file) => ({ file })),
        first,
        part(onShare, TRYING, 1),
      );
    const around = packer.around(load, undefined);
    const weighed = await weigh(
      load.files,
      first.sizes.map((size) => size - lockOf(around)),
      makerWith(engines, task.options),
      part(onShare, TRYING, WEIGHING),
    );
    const fitted = await fitTogether(weighed, email.room, around, part(onShare, WEIGHING, FITTING));
    if (fitted !== undefined) {
      const files = fitted.map(({ file }) => file);
      const made = await packer.pack(load, files, undefined, part(onShare, FITTING, PACKING));
      return packer.finish(load, fitted, made, part(onShare, PACKING, 1));
    }
    const severalAround = packer.around(load, load.files.length);
    const plan = planned(weighed, email.room, severalAround);
    const shown = entryNames(load.files.map(({ name }) => name));
    return ask(
      { asks: 'size', load, weighed, plan },
      {
        type: 'archive',
        asks: 'size',
        count: load.files.length,
        email,
        size: first.packed.size,
        least: leastWeight(weighed, around),
        zips: plan.zips.length,
        shrinks: [...plan.shrinks.keys()].map((at) => shown[at] ?? ''),
        tooLarge: plan.tooLarge.map((at) => {
          const { size = 0, least } = weighed[at] ?? {};
          return { name: shown[at] ?? '', bytes: least?.file.size ?? size };
        }),
        keepsScans:
          task.options['thinScans'] !== true &&
          weighed.some(({ least }) => least?.scanDpi !== undefined),
      },
    );
  };
}

/** Of all the work, if hidden data is taken out first. */
const CLEANING = 0.5;
/** Of the rest, for an email: packing as it is, trying how small each file gets, making them fit, packing. */
const [TRYING, WEIGHING, FITTING, PACKING] = [0.15, 0.4, 0.65, 0.9];

const makerWith =
  (engines: Engines, options: OptionValues) =>
  ({ file, without }: Ready) =>
    smallerOf(file, without, engines, options['thinScans'] === true);

/** Tells of a part of the work as a part of the whole. */
const part =
  (onProgress: OnShare, from: number, to: number): OnShare =>
  (share) => {
    onProgress(from + share * (to - from));
  };

function passwordOf({ options, input }: Task): ZipPassword | undefined {
  const kind = (['strong', 'weak'] as const).find((known) => known === options['password']);
  if (kind === undefined) return undefined;
  const text = input.archive?.password;
  // The interface does not start without one, and no ZIP may come out open instead.
  if (text === undefined || text === '') throw new Error('This ZIP needs a password');
  return { kind, text };
}

function decided(
  { files, others, password }: Extract<Waiting, { asks: 'left' }>,
  decision: 'as-is' | 'leave-out',
): Load {
  const left = files.filter(({ isLeft }) => isLeft).map(({ name }) => name);
  const isOut = decision === 'leave-out';
  return {
    files: files.filter(({ isLeft }) => !(isOut && isLeft)),
    password,
    cleaned: {
      count: files.length - left.length - others,
      asTheyWere: isOut ? [] : left,
      leftOut: isOut ? left : [],
      others,
    },
  };
}

async function cleanEach(
  { files: chosen }: Task,
  engines: Engines,
  ticked: OptionValues,
  onProgress: OnShare,
) {
  const files: Left[] = [];
  const left: Extract<ArchiveAnswer, { asks: 'left' }>['files'][number][] = [];
  let others = 0;
  for (const file of chosen) {
    const { name } = file;
    const result = await withoutHiddenData(file, engines, ticked);
    // Without the day on which it was changed: that tells something, too.
    if (result.type === 'done') files.push({ name, file: result.file, without: result.without });
    else files.push({ name, file, ...(result.type === 'not' ? { isLeft: true as const } : {}) });
    if (result.type === 'not') left.push({ name, why: result.why });
    if (result.type === 'other') others++;
    onProgress(files.length / chosen.length);
  }
  const answer: ArchiveAnswer | undefined =
    left.length === 0
      ? undefined
      : { type: 'archive', asks: 'left', files: left, canLeaveOut: left.length < chosen.length };
  return { files, others, answer };
}

interface Packed {
  readonly packed: Blob;
  /** What each file takes in it. */
  readonly sizes: readonly number[];
}

/** Packs, and opens every ZIP again before it is handed over. */
class Packer {
  readonly #task: Task;
  readonly #ask: AskZip;
  readonly #names: ZipNames;

  constructor(task: Task, ask: AskZip, names: ZipNames) {
    this.#task = task;
    this.#ask = ask;
    this.#names = names;
  }

  /** The name of the ZIP inside, if there is one. */
  #inner(password: ZipPassword | undefined, number: number | undefined): string | undefined {
    const isHidden = password !== undefined && this.#task.options['hideNames'] === true;
    return isHidden ? innerName(number) : undefined;
  }

  #hides({ password }: Load): Pick<PackedReport, 'hidesNames'> {
    return this.#inner(password, undefined) === undefined ? {} : { hidesNames: true };
  }

  around({ password }: Load, number: number | undefined) {
    return { password: password?.kind, inner: this.#inner(password, number) };
  }

  async pack(
    { password }: Load,
    files: readonly Ready[],
    /** Of one of several. */
    number: number | undefined,
    onShare: OnShare,
  ): Promise<Packed> {
    const inner = this.#inner(password, number);
    const answer = await this.#ask({ pack: files.map(plain), password, inner }, onShare);
    if (!('packed' in answer)) throw new EngineError('engine-failure');
    return answer;
  }

  async #check(
    { password }: Load,
    files: readonly Ready[],
    zip: Blob,
    number: number | undefined,
    onShare: OnShare,
  ): Promise<void> {
    const inner = this.#inner(password, number);
    const answer = await this.#ask(
      { check: zip, files: files.map(plain), password: password?.text, inner },
      onShare,
    );
    if (!('isRight' in answer) || !answer.isRight) throw new EngineError('engine-failure');
  }

  /** One ZIP of the files as they are. */
  async whole(load: Load, onShare: OnShare): Promise<Output> {
    const made = await this.pack(load, load.files, undefined, part(onShare, 0, PACKING));
    const files = load.files.map((file) => ({ file }));
    return this.finish(load, files, made, part(onShare, PACKING, 1));
  }

  /** Checks the one ZIP, and says what became of the files. */
  async finish(
    load: Load,
    fitted: readonly Fitted[],
    { packed }: Packed,
    onShare: OnShare,
  ): Promise<NamedBlob> {
    const files = fitted.map(({ file }) => file);
    await this.#check(load, files, packed, undefined, onShare);
    const email = emailOf(this.#task.options);
    const { hidesNames } = this.#hides(load);
    const [only, ...more] = files;
    const isAlone = only !== undefined && more.length === 0 && hidesNames !== true;
    return {
      name: isAlone ? resultName(only.name, '.zip') : PLAIN_NAME,
      blob: packed,
      report: {
        ...reportOf(load, fitted, load.files),
        ...this.#hides(load),
        ...(email === undefined ? {} : { email: { ...email, fits: packed.size <= email.room } }),
      },
    };
  }

  /** Several ZIPs that each fit in one email. */
  async several(
    load: Load,
    weighed: readonly Weighed[],
    { zips, shrinks, tooLarge }: Plan,
    /** The engines of this job. Those that tried how small a file gets ended with the question. */
    makerOf: (file: Ready) => Promise<MakeSmaller | undefined>,
    onProgress: OnShare,
  ): Promise<Output> {
    const email = emailOf(this.#task.options);
    if (email === undefined || zips.length === 0) throw new Error('There is nothing to send');
    // Unlike in all of the ZIPs, as they may well be taken out into one folder.
    const names = entryNames(load.files.map(({ name }) => name));
    const total = String(zips.length);
    const parts: NamedBlob[] = [];
    const fitted: Fitted[] = [];
    const originals: Ready[] = [];
    const inside: NonNullable<PackedReport['zips']>[number][] = [];
    for (const [index, places] of zips.entries()) {
      const onShare = part(onProgress, index / zips.length, (index + 1) / zips.length);
      const own: Fitted[] = [];
      for (const at of places) {
        const one = weighed[at];
        const original = load.files[at];
        if (one === undefined || original === undefined) continue;
        const file = { ...one.file, name: names[at] ?? '' };
        const target = shrinks.get(at);
        const smaller = target === undefined ? undefined : await makerOf(file);
        own.push(
          target === undefined || smaller === undefined
            ? { file }
            : await fitTo({ ...one, file, smaller }, target),
        );
        originals.push(original);
      }
      const files = own.map(({ file }) => file);
      const number = zips.length === 1 ? undefined : index + 1;
      const { packed } = await this.pack(load, files, number, part(onShare, 0.4, PACKING));
      if (packed.size > email.room) throw new EngineError('engine-failure');
      await this.#check(load, files, packed, number, part(onShare, PACKING, 1));
      parts.push({
        name:
          number === undefined
            ? PLAIN_NAME
            : this.#names.oneOf(String(number).padStart(total.length, '0'), total),
        blob: packed,
      });
      inside.push({ bytes: packed.size, files: files.map(({ name }) => name) });
      fitted.push(...own);
    }
    const report: PackedReport = {
      ...reportOf(load, fitted, originals),
      ...this.#hides(load),
      email: { ...email, fits: true },
      zips: inside,
      tooLarge: tooLarge.map((at) => names[at] ?? ''),
    };
    return { parts, archive: { name: '', blob: new Blob(), report } };
  }
}

const plain = ({ name, file, modified }: Ready) => ({
  name,
  file,
  ...(modified === undefined ? {} : { modified }),
});

/** What is said of one ZIP and of several alike. */
function reportOf(
  { password, cleaned }: Load,
  fitted: readonly Fitted[],
  originals: readonly Ready[],
): PackedReport {
  const names = entryNames(fitted.map(({ file }) => file.name));
  return {
    type: 'packed',
    count: fitted.length,
    password: password?.kind ?? 'none',
    smaller: fitted.flatMap(({ made }, at) => {
      if (made === undefined) return [];
      const { file, scanDpi } = made;
      return [
        {
          name: names[at] ?? '',
          before: originals[at]?.file.size ?? 0,
          after: file.size,
          ...(scanDpi !== undefined && scanDpi < LEAST_FOR_SCANS ? { scanDpi } : {}),
        },
      ];
    }),
    ...(cleaned === undefined ? {} : { cleaned }),
  };
}

/** Pixels per inch. Scans keep as many, unless a person allows fewer (SCAN_FLOOR of the engine). */
const LEAST_FOR_SCANS = 120;
