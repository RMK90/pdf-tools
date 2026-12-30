import { isolate } from '@pdf-tools/i18n/words';
import { createRef } from 'preact';
import type { ArchiveMode, ArchiveResultProps } from '../archive-mode.ts';
import { formatBytes, formatSaving } from '../format.ts';
import type { ArchiveAnswer, PackedReport } from '../model.ts';
import { NewPassword, type NewPasswordHandle } from '../new-password.tsx';
import { useIsBeside } from '../media.ts';
import { useLanguage } from '../text.tsx';
import { Fold, Workspace } from '../workspace.tsx';
import type { Says } from './index.tsx';

/** Programs disagree on how any other letter becomes a key (docs/studies/zip-passwords.md). */
const TYPED = /^[\x20-\x7E]{1,99}$/;

export function zipMode(says: Says): ArchiveMode {
  const password = createRef<NewPasswordHandle>();
  const needsPassword = (kind: unknown) => kind === 'strong' || kind === 'weak';
  return {
    Work: ({ options, list, panel }) => {
      const isBeside = useIsBeside();
      const side = panel(
        needsPassword(options['password']) && (
          <NewPassword
            handle={password}
            problemWith={(typed) => (TYPED.test(typed) ? undefined : says('letters'))}
          />
        ),
      );
      // On a phone, what can be decided comes before a list that may be long.
      const files = (
        <div class="zip-files" data-view="">
          {list}
        </div>
      );
      return isBeside ? (
        <Workspace stage={files} side={side} />
      ) : (
        <div class="workspace">
          <div class="workspace-side">
            {side}
            {files}
          </div>
        </div>
      );
    },
    input: (options) => {
      if (!needsPassword(options['password'])) return {};
      const typed = password.current?.take();
      return typed === undefined ? undefined : { password: typed };
    },
    Result: ({ job }) => <Packed says={says} job={job} />,
    Answer: ({ report, onDecide }) =>
      report.type === 'archive' && <Left says={says} report={report} onDecide={onDecide} />,
    titleOf: () => says('leftTitle'),
    // Of the files that are chosen, only what is no file at all is refused.
    errorOf: (code) => (code === 'unsupported-file' ? says('folder') : undefined),
  };
}

/** What stands in the way of a promise, and what a person can do about it. */
function Left({
  says,
  report: { files, canLeaveOut },
  onDecide,
}: {
  readonly says: Says;
  readonly report: ArchiveAnswer;
  readonly onDecide: (left: 'as-is' | 'leave-out') => void;
}) {
  const button = (left: 'as-is' | 'leave-out', text: string) => (
    <button
      type="button"
      class="button"
      data-kind="plain"
      data-left={left}
      onClick={() => {
        onDecide(left);
      }}
    >
      {text}
    </button>
  );
  return (
    <>
      <p>{says('leftWhy')}</p>
      <ul class="zip-names">
        {files.map(({ name, why }, index) => (
          <li key={index}>
            <bdi>{name}</bdi>
            <span class="hint">{says(`why-${why}`)}</span>
          </li>
        ))}
      </ul>
      <div class="job-actions">
        {canLeaveOut && button('leave-out', says('leaveOut', { count: files.length }))}
        {button('as-is', says('asTheyAre', { count: files.length }))}
      </div>
    </>
  );
}

function Packed({ says, job }: { readonly says: Says } & ArchiveResultProps) {
  const { locale } = useLanguage();
  const { report, bytes } = job;
  if (report === undefined || !('type' in report) || report.type !== 'packed') return null;
  const size = (of: number) => isolate(formatBytes(locale, of));
  const words = (
    <div class="zip-report">
      <p>{says('packed', { count: report.count, size: size(bytes) })}</p>
      <p class="hint">{says(`opens-${report.password}`)}</p>
      <Email says={says} report={report} bytes={bytes} size={size} />
      {report.cleaned !== undefined && <Cleaned says={says} cleaned={report.cleaned} />}
    </div>
  );
  return <Workspace stage={words} side={null} />;
}

function Email({
  says,
  report: { email, smaller },
  bytes,
  size,
}: {
  readonly says: Says;
  readonly report: PackedReport;
  readonly bytes: number;
  readonly size: (of: number) => string;
}) {
  const { locale } = useLanguage();
  if (email === undefined) return null;
  const { limit, room, fits } = email;
  return (
    <>
      <p class={fits ? undefined : 'warning'} data-fits={fits}>
        {fits
          ? says('fits', { limit: size(limit) })
          : says('tooLarge', { limit: size(limit), room: size(room), size: size(bytes) })}
      </p>
      {smaller.length > 0 ? (
        <Names
          name="smaller"
          title={says('smaller', { count: smaller.length })}
          of={smaller.map(({ name, before, after }) => ({
            name,
            note: says('change', {
              before: size(before),
              after: size(after),
              saving: isolate(formatSaving(locale, before, after)),
            }),
          }))}
        />
      ) : (
        <p class="hint">{says(fits ? 'nothingSmaller' : 'nothingToShrink')}</p>
      )}
    </>
  );
}

function Cleaned({
  says,
  cleaned: { count, asTheyWere, leftOut, others },
}: {
  readonly says: Says;
  readonly cleaned: NonNullable<PackedReport['cleaned']>;
}) {
  const plain = (names: readonly string[]) => names.map((name) => ({ name }));
  return (
    <>
      {count > 0 && <p data-cleaned={count}>{says('cleaned', { count })}</p>}
      {others > 0 && <p data-others={others}>{says('others', { count: others })}</p>}
      {asTheyWere.length > 0 && (
        <Names
          name="as-they-were"
          title={says('packedAsTheyWere', { count: asTheyWere.length })}
          of={plain(asTheyWere)}
        />
      )}
      {leftOut.length > 0 && (
        <Names
          name="left-out"
          title={says('wereLeftOut', { count: leftOut.length })}
          of={plain(leftOut)}
        />
      )}
    </>
  );
}

/** A few names stand there. More are folded away. */
const FEW = 4;

function Names({
  name,
  title,
  of,
}: {
  readonly name: string;
  readonly title: string;
  readonly of: readonly { readonly name: string; readonly note?: string }[];
}) {
  const list = (
    <ul class="zip-names" data-names={name}>
      {of.map((one, index) => (
        <li key={index}>
          <bdi>{one.name}</bdi>
          {one.note !== undefined && <span class="hint">{one.note}</span>}
        </li>
      ))}
    </ul>
  );
  if (of.length > FEW)
    return (
      <Fold name={name} title={title}>
        {list}
      </Fold>
    );
  return (
    <div>
      <p>{title}</p>
      {list}
    </div>
  );
}
