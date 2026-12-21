import type { ToolLabels } from '@pdf-tools/i18n';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { formatBytes } from './format.ts';
import type { JobState } from './model.ts';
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
}

export function Result({ job: { url, name, bytes }, labels, onChange, onRestart }: ResultProps) {
  const { locale, t, parts } = useLanguage();
  return (
    <section class="job">
      <StepHeading text={labels.done} />
      <p class="hint">
        <bdi>{formatBytes(locale, bytes)}</bdi>
      </p>
      <a class="button" data-kind="main" href={url} download={name}>
        <span>
          <Parts of={parts('result.download', { name })} />
        </span>
      </a>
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
