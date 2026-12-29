import { isolate } from '@pdf-tools/i18n/words';
import type { ComponentChildren } from 'preact';
import { useId, useRef, useState } from 'preact/hooks';
import { copyText } from './copy-text.ts';
import type { TextReport } from './model.ts';
import { formatRanges } from './ranges.ts';
import { useLanguage } from './text.tsx';

/** Drawing all of a long text would block the page. The copy and the file always have all of it. */
const SHOWN = 20_000;

/** The text of a file, to look at and to copy, and what is missing in it. */
export function TextReportView({ report }: { report: TextReport }) {
  const { t } = useLanguage();
  if (report.outcome === 'none') return <p>{t('text.none')}</p>;
  const { text, without, unreadable } = report;
  return (
    <>
      <div class="report">
        {without.length > 0 && (
          <p>
            {t('text.without', { count: without.length, pages: isolate(formatRanges(without)) })}
          </p>
        )}
        {unreadable > 0 && <p>{t('text.unreadable', { count: unreadable })}</p>}
      </div>
      <TextPreview text={text} />
    </>
  );
}

interface PreviewProps {
  readonly text: string;
  /** Beside the button that copies. */
  readonly children?: ComponentChildren;
}

/** The beginning of a text in a box of its own, and a button that copies all of it. */
export function TextPreview({ text, children }: PreviewProps) {
  const { t } = useLanguage();
  const headingId = useId();
  const preview = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<'yes' | 'no'>();
  const isCut = text.length > SHOWN;
  const lines = (isCut ? text.slice(0, SHOWN) : text).split('\n');
  return (
    <>
      <h3 id={headingId} class="hint">
        {t(isCut ? 'text.beginning' : 'text.all')}
      </h3>
      {/* Of fixed height, so that the frame does not tell how long the text is. */}
      <div
        ref={preview}
        class="text-preview"
        role="region"
        aria-labelledby={headingId}
        tabIndex={0}
      >
        {lines.map((line, at) => (
          <p key={at} dir="auto">
            {line === '' ? '\u00A0' : line}
          </p>
        ))}
      </div>
      <div class="job-actions">
        <button
          type="button"
          class="button"
          data-kind="plain"
          onClick={() => {
            setCopied(preview.current !== null && copyText(text, preview.current) ? 'yes' : 'no');
          }}
        >
          {t('text.copy')}
        </button>
        {children}
        <span role="status">
          {copied && t(copied === 'yes' ? 'text.copied' : 'text.notCopied')}
        </span>
      </div>
    </>
  );
}
