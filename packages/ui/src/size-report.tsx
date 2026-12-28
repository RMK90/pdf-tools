import { formatBytes, formatSaving } from './format.ts';
import type { SizeReport } from './model.ts';
import { Parts, useLanguage } from './text.tsx';

interface Props {
  readonly report: SizeReport;
  /** Size of the result, in bytes. */
  readonly after: number;
  /** Tries again, turning pages into pictures. Offered only when a target is out of reach. */
  readonly onAsPictures: () => void;
}

/** How much smaller the file got. */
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
    <div class="size-text" role="status">
      <p>
        <Parts
          of={parts(
            unchanged ? 'size.unchanged' : after < before ? 'size.saved' : 'size.onlyMetadata',
            sizes,
          )}
        />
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
  );
}
