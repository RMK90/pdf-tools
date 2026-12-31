import { isolate, type Locale } from '@pdf-tools/i18n/words';
import type { ChangedLines, RefusedLines } from '../model.ts';
import { formatRanges } from '../ranges.ts';

interface Props {
  readonly report: ChangedLines | RefusedLines;
  readonly locale: Locale;
  readonly says: (name: string, values?: Readonly<Record<string, string | number>>) => string;
}

/** More of them would say nothing more. */
const MOST_WORDS = 5;

/**
 * Where words still are that a changed line no longer says. It never says that they are gone. Without a file, why
 * there is none.
 */
export function LinesReport({ report, locale, says }: Props) {
  if (report.outcome === 'refused') {
    return (
      <div class="report">
        <p>{says('lineRefused')}</p>
      </div>
    );
  }
  const { words, pages, isUnseen } = report.left;
  if (words.length === 0) return null;
  const shown = new Intl.ListFormat(locale).format(words.slice(0, MOST_WORDS).map(isolate));
  return (
    <div data-lines-left="">
      {pages.length > 0 && (
        <p>
          {says('lineLeft', {
            ...{ words: shown, pages: isolate(formatRanges(pages)) },
            count: pages.length,
          })}
        </p>
      )}
      {isUnseen && <p>{says('lineLeftUnseen', { words: shown })}</p>}
      <p class="hint">{says('lineRedact')}</p>
    </div>
  );
}
