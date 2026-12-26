import { formatBytes, formatPixels } from './format.ts';
import type { PictureReport } from './model.ts';
import { Parts, useLanguage } from './text.tsx';

interface Props {
  readonly report: PictureReport;
  /** Size of the result, in bytes. */
  readonly after: number;
}

/** The sizes of a picture before and after, and whether it fits where it has to. */
export function PictureReportView({ report, after }: Props) {
  const { locale, t, parts } = useLanguage();
  const { target, reached, scaled } = report;
  const sizes = {
    before: formatBytes(locale, report.before.bytes),
    after: formatBytes(locale, after),
    pixelsBefore: formatPixels(report.before),
    pixelsAfter: formatPixels(report.after),
    target: target === undefined ? '' : formatBytes(locale, target),
  };
  return (
    <div class="size-text" role="status">
      <p>
        <Parts of={parts('picture.was', sizes)} />
      </p>
      <p>
        <Parts of={parts('picture.is', sizes)} />
      </p>
      {target !== undefined && (
        <p>
          <Parts of={parts(reached === true ? 'size.reached' : 'picture.unreached', sizes)} />
        </p>
      )}
      {scaled && <p>{t('picture.scaled')}</p>}
      {report.note !== undefined && <p>{t(`picture.${report.note}`)}</p>}
    </div>
  );
}
