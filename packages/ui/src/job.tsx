import type { ToolLabels } from '@pdf-tools/i18n';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { formatBytes } from './format.ts';
import type { JobState } from './model.ts';
import { PictureReportView } from './picture-report.tsx';
import { SizeReportView } from './size-report.tsx';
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

interface ResultProps {
  readonly job: Extract<JobState, { type: 'done' }>;
  readonly labels: ToolLabels;
  readonly onChange: () => void;
  readonly onRestart: () => void;
  readonly onAsPictures: () => void;
}

export function Result({ job, labels, onChange, onRestart, onAsPictures }: ResultProps) {
  const { locale, t, parts } = useLanguage();
  const { url, name, bytes, parts: files, report } = job;
  const listId = useId();
  return (
    <section class="job">
      <StepHeading text={labels.done} />
      {report === undefined || ('type' in report && report.type === 'unlock') ? (
        <p class="hint">
          {report !== undefined && `${t(`unlock.${report.had}`)} `}
          <bdi>{formatBytes(locale, bytes)}</bdi>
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
                  <bdi>{formatBytes(locale, file.bytes)}</bdi>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <div class="job-actions">
        <button type="button" class="button" data-kind="plain" onClick={onChange}>
          {t('result.change')}
        </button>
        <button type="button" class="button" data-kind="plain" onClick={onRestart}>
          {t('result.restart')}
        </button>
      </div>
    </section>
  );
}
