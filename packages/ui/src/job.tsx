import type { ToolLabels } from '@pdf-tools/i18n';
import type { Elsewhere } from '@pdf-tools/pdf-core';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { formatBytes, formatSaving } from './format.ts';
import { CompareView } from './compare-view.tsx';
import { CropReportView } from './crop-report.tsx';
import type { AnswerReport, JobState, RedactedReport, RepairReport, ToolModel } from './model.ts';
import { PictureReportView } from './picture-report.tsx';
import { RedactRefusal, RedactReportView } from './redact-report.tsx';
import { RepairReportView } from './repair-report.tsx';
import { SizeReportView } from './size-report.tsx';
import { TextReportView } from './text-report.tsx';
import { Parts, useLanguage } from './text.tsx';

/** A heading that takes the focus when it appears, so that the change is noticed. */
function StepHeading({ id, text }: { id?: string; text: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => heading.current?.focus(), []);
  return (
    <h2 ref={heading} {...(id === undefined ? {} : { id })} tabIndex={-1} class="step">
      {text}
    </h2>
  );
}

interface WorkingProps {
  readonly job: Extract<JobState, { type: 'working' }>;
  readonly labels: ToolLabels;
  readonly onCancel: () => void;
}

export function Working({ job, labels, onCancel }: WorkingProps) {
  const { t } = useLanguage();
  const id = useId();
  return (
    <section class="job">
      <StepHeading id={id} text={labels.working} />
      <progress class="progress" aria-labelledby={id} value={job.share} max={1} />
      <button type="button" class="button" data-kind="plain" onClick={onCancel}>
        {t('progress.cancel')}
      </button>
    </section>
  );
}

type Report = Extract<JobState, { type: 'done' }>['report'];
const isRepair = (report: Report): report is RepairReport =>
  report !== undefined && 'type' in report && report.type === 'repair';

const isRedact = (report: Report): report is RedactedReport =>
  report !== undefined && 'type' in report && report.type === 'redact';

interface AnswerProps {
  readonly model: ToolModel;
  readonly report: AnswerReport;
  readonly onChange: () => void;
  readonly onRestart: () => void;
}

/** What the work found out, when there is no file to hand over. */
export function Answer({ model, report, onChange, onRestart }: AnswerProps) {
  const { t } = useLanguage();
  const title = () => {
    if (report.type === 'repair') return t(`repair.title.${report.outcome}`);
    if (report.type === 'text') return t('text.title.none');
    if (report.type === 'redact') return t('redact.refused');
    return report.total === 0
      ? t('compare.title.same')
      : t('compare.title.different', { count: report.total });
  };
  return (
    <section class="job" data-answer={report.type}>
      <StepHeading text={title()} />
      {report.type === 'repair' && <RepairReportView report={report} />}
      {report.type === 'text' && <TextReportView report={report} />}
      {report.type === 'redact' && <RedactRefusal reason={report.reason} />}
      {report.type === 'compare' && <CompareView report={report} model={model} />}
      <GoOn onChange={onChange} onRestart={onRestart} />
    </section>
  );
}

function GoOn({ onChange, onRestart }: Pick<AnswerProps, 'onChange' | 'onRestart'>) {
  const { t } = useLanguage();
  return (
    <div class="job-actions">
      <button type="button" class="button" data-kind="plain" onClick={onChange}>
        {t('result.change')}
      </button>
      <button type="button" class="button" data-kind="plain" onClick={onRestart}>
        {t('result.restart')}
      </button>
    </div>
  );
}

interface ResultProps {
  readonly job: Extract<JobState, { type: 'done' }>;
  readonly labels: ToolLabels;
  readonly onChange: () => void;
  readonly onRestart: () => void;
  readonly onAsPictures: () => void;
  readonly model: ToolModel;
  /** Marks more places of the same words, and goes back. */
  readonly onMark: (places: readonly Elsewhere[]) => void;
}

export function Result({
  job,
  labels,
  onChange,
  onRestart,
  onAsPictures,
  model,
  onMark,
}: ResultProps) {
  const { locale, t, parts } = useLanguage();
  const { url, name, bytes, parts: files, report } = job;
  const listId = useId();
  const headingOf = (of: Report) => (isRepair(of) ? t(`repair.title.${of.outcome}`) : undefined);
  return (
    <section class="job">
      <StepHeading text={headingOf(report) ?? labels.done} />
      {isRepair(report) ? (
        <RepairReportView report={report} />
      ) : isRedact(report) ? (
        <RedactReportView report={report} model={model} onMark={onMark} />
      ) : report !== undefined && 'type' in report && report.type === 'text' ? (
        <TextReportView report={report} />
      ) : report !== undefined && 'type' in report && report.type === 'crop' ? (
        <CropReportView report={report} />
      ) : report === undefined || ('type' in report && report.type === 'unlock') ? (
        <p class="hint">
          {report !== undefined && `${t(`unlock.${report.had}`)} `}
          <bdi>{formatBytes(locale, bytes)}</bdi>
        </p>
      ) : 'type' in report && report.type === 'pictures' ? (
        <p>
          <Parts
            of={parts(report.after < report.before ? 'size.saved' : 'pictures.notSmaller', {
              before: formatBytes(locale, report.before),
              after: formatBytes(locale, report.after),
              saving: formatSaving(locale, report.before, report.after),
            })}
          />
        </p>
      ) : 'type' in report ? (
        <PictureReportView report={report} after={bytes} />
      ) : (
        <SizeReportView report={report} after={bytes} onAsPictures={onAsPictures} />
      )}
      <a class="button" data-kind="main" href={url} download={name}>
        <span>
          <Parts
            of={parts(files === undefined ? 'result.download' : 'result.downloadAll', { name })}
          />
        </span>
      </a>
      {files !== undefined && (
        <>
          <h3 id={listId} class="hint">
            {t('result.files')}
          </h3>
          {/* Of fixed height, so that the frame does not grow with the number of files. */}
          <ul class="results" aria-labelledby={listId} tabIndex={0}>
            {files.map((file) => (
              <li key={file.url}>
                <a href={file.url} download={file.name}>
                  <Parts of={parts('result.download', { name: file.name })} />
                </a>{' '}
                <span class="hint">
                  {file.before === undefined || file.before === file.bytes ? (
                    <bdi>{formatBytes(locale, file.bytes)}</bdi>
                  ) : (
                    <Parts
                      of={parts('pictures.each', {
                        before: formatBytes(locale, file.before),
                        after: formatBytes(locale, file.bytes),
                      })}
                    />
                  )}
                  {file.note !== undefined && ` ${t(`picture.${file.note}`)}`}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <GoOn onChange={onChange} onRestart={onRestart} />
    </section>
  );
}
