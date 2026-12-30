import { isolate } from '@pdf-tools/i18n/words';
import { createRef } from 'preact';
import type { ArchiveDecision, ArchiveMode, ArchiveResultProps } from '../archive-mode.ts';
import { formatBytes, formatSaving } from '../format.ts';
import type { FilesLeft, PackedReport, TooMuch } from '../model.ts';
import { NewPassword, type NewPasswordHandle } from '../new-password.tsx';
import { useIsBeside } from '../media.ts';
import { useLanguage } from '../text.tsx';
import { Fold, Workspace } from '../workspace.tsx';
import type { Says } from './index.tsx';
import { Save } from './save.tsx';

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
    Save: ({ job }) => <Save says={says} job={job} />,
    Answer: ({ report, onDecide }) =>
      report.type !== 'archive' ? null : report.asks === 'left' ? (
        <Left says={says} report={report} onDecide={onDecide} />
      ) : (
        <Size says={says} report={report} onDecide={onDecide} />
      ),
    titleOf: (report) =>
      says(report.type === 'archive' && report.asks === 'size' ? 'sizeTitle' : 'leftTitle'),
    doneOf: ({ parts = [] }) =>
      parts.length > 1 ? says('severalDone', { count: parts.length }) : undefined,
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
  readonly report: FilesLeft;
  readonly onDecide: (decision: ArchiveDecision) => void;
}) {
  const button = (left: 'as-is' | 'leave-out', text: string) => (
    <button
      type="button"
      class="button"
      data-kind="plain"
      data-left={left}
      onClick={() => {
        onDecide({ left });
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

/** It does not fit, which is said before anything is packed or any file loses quality. */
function Size({
  says,
  report: { count, email, size, least, zips, shrinks, tooLarge, keepsScans },
  onDecide,
}: {
  readonly says: Says;
  readonly report: TooMuch;
  readonly onDecide: (decision: ArchiveDecision) => void;
}) {
  const { locale } = useLanguage();
  const sizeOf = (of: number) => isolate(formatBytes(locale, of));
  const limit = sizeOf(email.limit);
  return (
    <>
      <p>{says('sizeWhy', { limit, room: sizeOf(email.room), least: sizeOf(least) })}</p>
      {tooLarge.length > 0 && (
        <Names
          name="too-large"
          title={says('tooLargeAlone', { count: tooLarge.length })}
          of={tooLarge.map(({ name, bytes }) => ({ name, note: sizeOf(bytes) }))}
        />
      )}
      {zips > 0 && shrinks.length > 0 && (
        <Names
          name="shrinks"
          title={says('mustShrink', { count: shrinks.length })}
          of={shrinks.map((name) => ({ name }))}
        />
      )}
      {keepsScans && <p class="hint">{says('scansKept')}</p>}
      <div class="job-actions">
        {zips > 0 && (
          <button
            type="button"
            class="button"
            data-kind="main"
            data-send="several"
            onClick={() => {
              onDecide({ send: 'several' });
            }}
          >
            {says('sendSeveral', { count: zips })}
          </button>
        )}
        <button
          type="button"
          class="button"
          data-kind="plain"
          data-send="one"
          onClick={() => {
            onDecide({ send: 'one' });
          }}
        >
          {says('sendOne', { count, size: sizeOf(size) })}
        </button>
      </div>
    </>
  );
}

function Packed({ says, job }: { readonly says: Says } & ArchiveResultProps) {
  const { locale } = useLanguage();
  const { report, bytes: whole, parts } = job;
  if (report === undefined || !('type' in report) || report.type !== 'packed') return null;
  const bytes = parts?.reduce((sum, { bytes: own }) => sum + own, 0) ?? whole;
  const size = (of: number) => isolate(formatBytes(locale, of));
  const words = (
    <div class="zip-report">
      <p>{says('packed', { count: report.count, size: size(bytes) })}</p>
      {parts !== undefined && <Zips says={says} parts={parts} zips={report.zips} size={size} />}
      <p class="hint">{says(`opens-${report.password}`)}</p>
      {report.hidesNames === true && <p data-two-steps="">{says('twoSteps')}</p>}
      <Email says={says} report={report} bytes={bytes} size={size} />
      {report.cleaned !== undefined && <Cleaned says={says} cleaned={report.cleaned} />}
    </div>
  );
  return <Workspace stage={words} side={null} />;
}

/** Each ZIP with what is in it. */
function Zips({
  says,
  parts,
  zips = [],
  size,
}: {
  readonly says: Says;
  readonly parts: NonNullable<ArchiveResultProps['job']['parts']>;
  readonly zips: PackedReport['zips'];
  readonly size: (of: number) => string;
}) {
  return (
    <ul class="zip-several" data-made="">
      {parts.map(({ url, name, bytes }, index) => (
        <li key={url}>
          <a href={url} download={name}>
            <bdi>{name}</bdi>
          </a>
          <Names
            name="inside"
            title={says('packed', {
              count: zips[index]?.files.length ?? 0,
              size: size(bytes),
            })}
            of={(zips[index]?.files ?? []).map((file) => ({ name: file }))}
          />
        </li>
      ))}
    </ul>
  );
}

function Email({
  says,
  report: { email, smaller, zips, tooLarge = [] },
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
          ? says(zips === undefined ? 'fits' : 'eachFits', {
              limit: size(limit),
              count: zips?.length ?? 1,
            })
          : says('tooLarge', { limit: size(limit), room: size(room), size: size(bytes) })}
      </p>
      {tooLarge.length > 0 && (
        <Names
          name="too-large"
          title={says('stayedOut', { count: tooLarge.length })}
          of={tooLarge.map((name) => ({ name }))}
        />
      )}
      {smaller.length > 0 ? (
        <Names
          name="smaller"
          title={says('smaller', { count: smaller.length })}
          of={smaller.map(({ name, before, after, scanDpi }) => ({
            name,
            note: says(scanDpi === undefined ? 'change' : 'changeScans', {
              before: size(before),
              after: size(after),
              saving: isolate(formatSaving(locale, before, after)),
              ...(scanDpi === undefined ? {} : { dpi: scanDpi }),
            }),
          }))}
        />
      ) : (
        <p class="hint">{says(fits ? 'nothingSmaller' : 'noneSmaller')}</p>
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
