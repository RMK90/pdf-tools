import { isolate } from '@pdf-tools/i18n/words';
import { formatRanges } from './ranges.ts';
import type { RepairReport } from './model.ts';
import { Parts, useLanguage } from './text.tsx';

/** What came back of a damaged file, and what did not. Never says more than was checked. */
export function RepairReportView({ report }: { report: RepairReport }) {
  const { t, parts } = useLanguage();
  if (report.outcome === 'sound') return <p>{t('repair.sound')}</p>;
  if (report.outcome === 'nothing') return <p>{t(`repair.${report.reason}`)}</p>;
  const { outcome, pages, empty, damagedPictures, isOrderUnsure } = report;
  return (
    <div class="report">
      <p>
        <Parts of={parts(`repair.${outcome}`, { count: pages })} />
      </p>
      {isOrderUnsure && <p>{t('repair.order')}</p>}
      {empty.length > 0 && (
        <p>{t('repair.empty', { count: empty.length, pages: isolate(formatRanges(empty)) })}</p>
      )}
      {damagedPictures.length > 0 && (
        <p>
          {t('repair.pictures', {
            count: damagedPictures.length,
            pages: isolate(formatRanges(damagedPictures)),
          })}
        </p>
      )}
      {outcome === 'partly' && <p>{t('repair.keep')}</p>}
    </div>
  );
}
