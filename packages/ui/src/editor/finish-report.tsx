import type { Locale, ToolLabels } from '@pdf-tools/i18n/words';
import type { Thing } from '@pdf-tools/pdf-core';
import { formatBytes, formatSaving } from '../format.ts';
import { InspectedReportView, InspectRefusal } from '../inspect-tool.tsx';
import type { FinishedFile, RefusedFinish } from '../model.ts';
import { Parts, useLanguage } from '../text.tsx';
import { LinesReport } from './line-report.tsx';

interface Props {
  readonly report: FinishedFile | RefusedFinish;
  readonly locale: Locale;
  readonly kinds: ToolLabels['options'];
  readonly says: (name: string, values?: Readonly<Record<string, string | number>>) => string;
  /** Another try that keeps what could not be left out. */
  readonly onKeep: ((kinds: readonly Thing[]) => void) | undefined;
}

/** What was done with the finished file, and nothing that was not. Without a file, why there is none. */
export function FinishReport({ report, locale, kinds, says, onKeep }: Props) {
  const { parts } = useLanguage();
  if (report.outcome === 'refused')
    return <InspectRefusal {...report} labels={kinds} onKeep={onKeep} />;
  const { isLocked, size, hidden, work } = report;
  const inBytes = (bytes: number) => formatBytes(locale, bytes);
  const email = size?.email;
  const isSmaller =
    size !== undefined && inBytes(size.after) !== inBytes(size.before) && size.after < size.before;
  const hasRemoved = Object.values(hidden?.removed ?? {}).some((count) => count > 0);
  return (
    <>
      <ul class="finish-done">
        {isLocked && <li data-done="password">{says('finishLocked')}</li>}
        {size !== undefined && (
          <li data-done="size">
            {isSmaller ? (
              <p>
                <Parts
                  of={parts('size.saved', {
                    before: inBytes(size.before),
                    after: inBytes(size.after),
                    saving: formatSaving(locale, size.before, size.after),
                  })}
                />
              </p>
            ) : (
              // A file that fits as it is did not have to get smaller.
              email?.fits !== true && <p>{says('finishNotSmaller')}</p>
            )}
            {email !== undefined && (
              <p>
                {says(email.fits ? 'finishFits' : 'finishTooLarge', {
                  limit: inBytes(email.limit),
                  room: inBytes(email.room),
                })}
              </p>
            )}
            {size.scanDpi !== undefined && <p>{says('finishScans', { dpi: size.scanDpi })}</p>}
          </li>
        )}
        {hidden !== undefined && (
          <li data-done="hidden">{says(hasRemoved ? 'finishCleaned' : 'finishNothing')}</li>
        )}
      </ul>
      {hidden !== undefined && (
        <InspectedReportView
          report={{ type: 'inspect', outcome: 'done', ...hidden }}
          labels={kinds}
        />
      )}
      {work !== undefined && <LinesReport report={work} {...{ locale, says }} />}
    </>
  );
}
