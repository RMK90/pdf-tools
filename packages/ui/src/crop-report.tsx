import { isolate } from '@pdf-tools/i18n/words';
import type { CropReport } from './model.ts';
import { formatRanges } from './ranges.ts';
import { useLanguage } from './text.tsx';

/** Which pages were cropped. Of fixed height, so that the frame does not tell how many. */
export function CropReportView({ report }: { readonly report: CropReport }) {
  const { t } = useLanguage();
  const line = (text: 'crop.cropped' | 'crop.skipped' | 'crop.empty', pages: readonly number[]) =>
    pages.length > 0 && (
      <p>{t(text, { count: pages.length, pages: isolate(formatRanges(pages)) })}</p>
    );
  return (
    <div class="report crop-report" tabIndex={0} role="region" aria-label={t('crop.report')}>
      {line('crop.cropped', report.cropped)}
      {line('crop.skipped', report.nothingLeft)}
      {line('crop.empty', report.empty)}
    </div>
  );
}
