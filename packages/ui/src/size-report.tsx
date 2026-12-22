import { Picture } from './file-list.tsx';
import { formatBytes, formatSaving } from './format.ts';
import type { SizeReport, Thumbnail } from './model.ts';
import { Parts, useLanguage } from './text.tsx';

interface Props {
  readonly report: SizeReport;
  /** Size of the result, in bytes. */
  readonly after: number;
  /** Tries again, turning pages into pictures. Offered only when a target is out of reach. */
  readonly onAsPictures: () => void;
}

/**
 * How much smaller the file got, and its first page before and after. Of the same size whatever
 * the outcome, so that the height of the frame tells the page around it nothing.
 */
export function SizeReportView({ report, after, onAsPictures }: Props) {
  const { locale, t, parts } = useLanguage();
  const { before, unchanged, target, reached, rasterised } = report;
  const sizes = {
    before: formatBytes(locale, before),
    after: formatBytes(locale, after),
    saving: formatSaving(locale, before, after),
    target: target === undefined ? '' : formatBytes(locale, target),
  };
  const isOutOfReach = target !== undefined && reached === false;
  return (
    <div class="size-report">
      <div class="size-pictures">
        <Page label={t('size.before')} picture={report.original} />
        <Page label={t('size.after')} picture={report.result} />
      </div>
      <div class="size-text" role="status">
        <p>
          <Parts of={parts(unchanged ? 'size.unchanged' : 'size.saved', sizes)} />
        </p>
        {target !== undefined && (
          <p>
            <Parts of={parts(reached === true ? 'size.reached' : 'size.unreached', sizes)} />
          </p>
        )}
        {rasterised === true && <p>{t('size.pictures')}</p>}
        {isOutOfReach && rasterised !== true && (
          <div class="size-last-resort">
            <p id="size-loses" class="hint">
              {t('size.asPicturesLoses')}
            </p>
            <button
              type="button"
              class="button"
              data-kind="plain"
              aria-describedby="size-loses"
              onClick={onAsPictures}
            >
              {t('size.asPictures')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function Page({ label, picture }: { label: string; picture: Thumbnail | undefined }) {
  const { t } = useLanguage();
  return (
    <figure class="size-page">
      <div class="size-frame">
        {picture === undefined ? (
          <span class="hint">{t('size.noPicture')}</span>
        ) : (
          <Picture of={picture} />
        )}
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
