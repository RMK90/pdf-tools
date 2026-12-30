import { isolate } from '@pdf-tools/i18n/words';
import {
  decodeName,
  guessEncoding,
  holdsLockedZip,
  isZipName,
  leadsElsewhere,
  nameEncodings,
  namePieces,
  runsWhenOpened,
  saveName,
  type NameEncoding,
} from '@pdf-tools/pdf-core/zip/names';
import type { ZipEntry } from '@pdf-tools/pdf-core/zip/read';
import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import type { ArchiveMode, ArchiveResultProps } from '../archive-mode.ts';
import { formatBytes } from '../format.ts';
import type { InsideReport, ToolState, ZipName, ZipReport } from '../model.ts';
import { useIsBeside } from '../media.ts';
import { useLanguage } from '../text.tsx';
import { Workspace } from '../workspace.tsx';
import { Save } from './save.tsx';
import type { Says } from './index.tsx';

/** What a ZIP says it holds, without its folders. */
export interface ZipContents {
  readonly entries: readonly ZipEntry[];
}

/** More rows than this would hold up a phone. The rest stays in the ZIP, and the tool says so. */
export const MOST_ROWS = 1000;

/** What a person chose for one ZIP. Read once, when the work starts. */
interface Choice {
  readonly file: File;
  picked: ReadonlySet<number>;
  encoding: NameEncoding;
  /** The field, which alone holds the password. */
  password: HTMLInputElement | null;
  /** Says what is missing, where it is missing. */
  onMissing: ((what: Missing) => void) | undefined;
}

type Missing = 'password' | 'files';

export function unzipMode(
  says: Says,
  contentsOf: (file: File) => ZipContents | undefined,
): ArchiveMode {
  let choice: Choice | undefined;
  const choiceFor = (file: File, entries: readonly ZipEntry[]): Choice => {
    if (choice?.file !== file) {
      const unsure = entries.filter(({ isUtf8 }) => !isUtf8).map(({ name }) => name);
      choice = {
        file,
        picked: new Set(able(entries).map(({ index }) => index)),
        encoding: guessEncoding(unsure),
        password: null,
        onMissing: undefined,
      };
    }
    return choice;
  };
  return {
    Work: ({ state }) => {
      const [first] = state.files;
      const contents = first && contentsOf(first.file);
      if (first?.state.type !== 'ready' || contents === undefined) return null;
      return (
        <Contents
          key={first.key}
          says={says}
          entries={contents.entries}
          choice={choiceFor(first.file, contents.entries)}
          isWrong={isWrongPassword(state)}
        />
      );
    },
    input: () => {
      if (choice === undefined) return undefined;
      const { picked, encoding, password, onMissing } = choice;
      const missing = password?.value === '' ? 'password' : picked.size === 0 ? 'files' : undefined;
      if (missing !== undefined) {
        onMissing?.(missing);
        return undefined;
      }
      const typed = password === null ? {} : { password: password.value };
      return { picked: [...picked], encoding, ...typed };
    },
    Result: ({ job }) => <Taken says={says} job={job} />,
    Save: ({ job }) => <Save says={says} job={job} />,
    Answer: ({ report }) => <Problems says={says} report={report} />,
    titleOf: () => says('nothingTitle'),
    errorOf: (code) =>
      code === 'encrypted-needs-password'
        ? says('wrongPassword')
        : code === 'unsupported-file' || code === 'corrupt'
          ? says('notAZip')
          : undefined,
  };
}

const isWrongPassword = ({ job }: ToolState) =>
  job.type === 'failed' && job.code === 'encrypted-needs-password';

/** Those in the list that can be taken out at all. */
const able = (entries: readonly ZipEntry[]) =>
  entries.slice(0, MOST_ROWS).filter(({ problem }) => problem === undefined);

interface ContentsProps {
  readonly says: Says;
  readonly entries: readonly ZipEntry[];
  readonly choice: Choice;
  readonly isWrong: boolean;
}

function Contents({ says, entries, choice, isWrong }: ContentsProps) {
  const { locale, t } = useLanguage();
  const isBeside = useIsBeside();
  const id = useId();
  const [picked, setPicked] = useState(choice.picked);
  const [encoding, setEncoding] = useState(choice.encoding);
  const [missing, setMissing] = useState<Missing>();
  const field = useRef<HTMLInputElement>(null);
  const all = useRef<HTMLInputElement>(null);
  const shown = entries.slice(0, MOST_ROWS);
  const possible = useMemo(() => able(entries), [entries]);
  const isLocked = entries.some(({ locked }) => locked !== undefined);
  const isOpenedToo = holdsLockedZip(entries, encoding);
  const isUnsure = shown.some(({ isUtf8, name }) => !isUtf8 && name.some((byte) => byte > 127));
  useEffect(() => {
    choice.password = field.current;
    choice.onMissing = (what) => {
      setMissing(what);
      (what === 'password' ? field : all).current?.focus();
    };
    if (isWrong) field.current?.focus();
    return () => {
      choice.password = null;
      choice.onMissing = undefined;
    };
  }, [choice, isWrong, isLocked]);
  const pick = (now: ReadonlySet<number>) => {
    setMissing(undefined);
    choice.picked = now;
    setPicked(now);
  };
  const size = (of: number) => isolate(formatBytes(locale, of));
  const total = shown.reduce((sum, one) => sum + one.size, 0);
  const side = (
    <>
      <p data-contents={entries.length}>
        {says('holds', { count: entries.length, size: size(total) })}
      </p>
      {entries.length > MOST_ROWS && (
        <p class="warning">{says('more', { shown: MOST_ROWS, count: entries.length })}</p>
      )}
      {isLocked && (
        <div class="password">
          <label for={`${id}-password`}>{says('password')}</label>
          <input
            ref={field}
            id={`${id}-password`}
            class="text-input"
            type="password"
            dir="auto"
            autocomplete="off"
            aria-invalid={isWrong || missing === 'password'}
            aria-describedby={`${id}-note`}
            onInput={() => {
              setMissing(undefined);
            }}
          />
          <p
            id={`${id}-note`}
            class={missing === 'password' ? 'problem' : 'hint'}
            aria-live="polite"
          >
            {missing === 'password' ? says('noPassword') : t('password.private')}
          </p>
        </div>
      )}
      {isUnsure && (
        <div class="zip-letters">
          <label for={`${id}-letters`}>{says('nameLetters')}</label>
          <select
            id={`${id}-letters`}
            class="text-input"
            value={encoding}
            onChange={({ currentTarget }) => {
              const now = nameEncodings.find((one) => one === currentTarget.value) ?? 'utf-8';
              choice.encoding = now;
              setEncoding(now);
            }}
          >
            {nameEncodings.map((one) => (
              <option key={one} value={one}>
                {says(`letters-${one}`)}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
  const rows = (
    <div class="zip-contents" data-view="">
      <label class="choice">
        <input
          ref={all}
          type="checkbox"
          data-all=""
          aria-describedby={`${id}-files`}
          checked={picked.size === possible.length && possible.length > 0}
          disabled={possible.length === 0}
          onChange={({ currentTarget }) => {
            pick(currentTarget.checked ? new Set(possible.map(({ index }) => index)) : new Set());
          }}
        />
        {says('all')}
      </label>
      <div id={`${id}-files`} aria-live="polite">
        {missing === 'files' && <p class="problem">{says('noFiles')}</p>}
      </div>
      <ul class="zip-entries" aria-label={says('list')}>
        {shown.map((entry) => (
          <Row
            key={entry.index}
            says={says}
            entry={entry}
            name={decodeName(entry.name, entry.isUtf8 ? 'utf-8' : encoding)}
            otherName={
              entry.otherName && decodeName(entry.otherName, entry.isUtf8 ? 'utf-8' : encoding)
            }
            isOpenedToo={isOpenedToo}
            isPicked={picked.has(entry.index)}
            onPick={(isPicked) => {
              const now = new Set(picked);
              if (isPicked) now.add(entry.index);
              else now.delete(entry.index);
              pick(now);
            }}
          />
        ))}
      </ul>
    </div>
  );
  return isBeside ? (
    <Workspace stage={rows} side={side} />
  ) : (
    <div class="workspace">
      <div class="workspace-side">
        {side}
        {rows}
      </div>
    </div>
  );
}

interface RowProps {
  readonly says: Says;
  readonly entry: ZipEntry;
  readonly name: string;
  readonly otherName: string | undefined;
  /** It is a ZIP, and its files come out with it. */
  readonly isOpenedToo: boolean;
  readonly isPicked: boolean;
  readonly onPick: (isPicked: boolean) => void;
}

function Row({ says, entry, name, otherName, isOpenedToo, isPicked, onPick }: RowProps) {
  const { size, problem } = entry;
  return (
    <li data-entry="">
      <label class="choice">
        <input
          type="checkbox"
          checked={isPicked}
          disabled={problem !== undefined}
          onChange={({ currentTarget }) => {
            onPick(currentTarget.checked);
          }}
        />
        <Name of={name} />
      </label>
      <Size of={size} />
      {problem !== undefined && <p class="problem">{says(`problem-${problem}`)}</p>}
      <Notes says={says} name={name} {...(otherName === undefined ? {} : { otherName })} />
      {problem === undefined && isZipName(saveName(name)) && (
        <p class="hint">{says(isOpenedToo ? 'isZipOpened' : 'isZip')}</p>
      )}
    </li>
  );
}

/** What a name tries, and whether the file can start something. */
function Notes({ says, name, otherName }: ZipName & { readonly says: Says }) {
  const saved = saveName(name);
  const isTurned = namePieces(name).some(({ isSign }) => isSign);
  return (
    <>
      {otherName !== undefined && (
        <p class="warning">
          {says('otherName')} <Name of={otherName} />
        </p>
      )}
      {(isTurned || leadsElsewhere(name)) && (
        <p class="warning">
          {says(isTurned ? 'hiddenSigns' : 'elsewhere')} <bdi>{saved}</bdi>
        </p>
      )}
      {runsWhenOpened(saved) && <p class="warning">{says('runs')}</p>}
    </>
  );
}

function Size({ of }: { readonly of: number }) {
  const { locale } = useLanguage();
  return (
    <span class="hint">
      <bdi>{formatBytes(locale, of)}</bdi>
    </span>
  );
}

/** A name with every sign that is not seen shown by its number. Its first letter says from where it is read. */
function Name({ of }: { readonly of: string }) {
  return (
    <bdi class="zip-name">
      {namePieces(of).map(({ text, isSign }, index) =>
        isSign ? (
          <code key={index} dir="ltr">
            {text}
          </code>
        ) : (
          text
        ),
      )}
    </bdi>
  );
}

function Taken({
  says,
  job: { parts = [], report },
}: { readonly says: Says } & ArchiveResultProps) {
  const unpacked = report as ZipReport | undefined;
  const inside = unpacked?.type === 'unpacked' ? unpacked.inside : undefined;
  /** Of files that no list showed before. What a name tries is said here. */
  const names = inside?.became === 'opened' ? inside.names : [];
  return (
    <Workspace
      stage={
        <ul class="zip-taken" data-made="">
          {parts.map(({ url, name, bytes }, at) => (
            <li key={url}>
              <a href={url} download={name}>
                <bdi>{name}</bdi>
              </a>
              <Size of={bytes} />
              {names[at] !== undefined && <Notes says={says} {...names[at]} />}
              {/* One that could not be opened says so beside the list, and what to do. */}
              {isZipName(name) && (inside === undefined || inside.became === 'opened') && (
                <p class="hint">{says('isZip')}</p>
              )}
            </li>
          ))}
        </ul>
      }
      side={
        <>
          {inside !== undefined && <Inside says={says} inside={inside} />}
          <Problems says={says} report={unpacked} />
        </>
      }
    />
  );
}

/** That the ZIP inside was opened, or why it was not. */
function Inside({ says, inside }: { readonly says: Says; readonly inside: InsideReport }) {
  const { became, count, shown } = inside;
  return (
    <>
      <p data-inside={became}>{says(`inside-${became}`)}</p>
      {became === 'opened' && count > shown && (
        <p class="warning">{says('more', { shown, count })}</p>
      )}
    </>
  );
}

function Problems({
  says,
  report,
}: {
  readonly says: Says;
  readonly report: ZipReport | undefined;
}) {
  if (report?.type !== 'unpacked' || report.problems.length === 0) return null;
  return (
    <div>
      <p>{says('notTaken', { count: report.problems.length })}</p>
      <ul class="zip-names" data-names="problems">
        {report.problems.map(({ name, problem }, index) => (
          <li key={index}>
            <bdi>{name}</bdi>
            <span class="hint">{says(`problem-${problem}`)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
