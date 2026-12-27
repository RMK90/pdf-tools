import { isolate } from '@pdf-tools/i18n/words';
import type { Elsewhere } from '@pdf-tools/pdf-core';
import { useId, useMemo, useState } from 'preact/hooks';
import type { RedactedReport, RefusedReport, ToolModel } from './model.ts';
import { PageStage, placeStyle } from './page-stage.tsx';
import { formatRanges } from './ranges.ts';
import { groupPlaces, type PlaceGroup } from './redact-boxes.ts';
import { useLanguage } from './text.tsx';
import { useIsBeside } from './media.ts';
import { Workspace } from './workspace.tsx';

interface Props {
  readonly report: RedactedReport;
  readonly model: Pick<ToolModel, 'state' | 'drawResult' | 'pageImages'>;
  /** Marks these as well, and goes back to the boxes. */
  readonly onMark: (places: readonly Elsewhere[]) => void;
}

const WHOLE = { width: 1, height: 1 };

/**
 * A look at the finished pages before saving, and where the removed words still are.
 */
export function RedactReportView({ report, model, onMark }: Props) {
  const { t } = useLanguage();
  const id = useId();
  const { pages, elsewhere, total, pictures, wasSigned } = report;
  const [page, setPage] = useState(pages[0] ?? 0);
  const groups = useMemo(() => groupPlaces(elsewhere), [elsewhere]);
  /** The words whose places are shown on the page. */
  const [shown, setShown] = useState<PlaceGroup>();
  const [images] = useState(() => ({
    ...model.pageImages,
    large: (at: number, fit: number) => model.drawResult(at, fit),
  }));
  /** The next place with these words, and the first one after the last. */
  const show = (group: PlaceGroup) => {
    const at = [...new Set(group.places.map((place) => place.page))].sort((a, b) => a - b);
    const next = shown === group ? at.find((one) => one > page) : at.find((one) => one >= page);
    setShown(group);
    setPage(next ?? at[0] ?? 0);
  };
  const nameOf = ({ text, places }: PlaceGroup) =>
    text === ''
      ? t('redact.inNote', { count: places.length })
      : t('redact.place', { count: places.length, text: isolate(text) });
  // Beside the page the panel scrolls as a whole, so a long list of pages comes after the words.
  const isBeside = useIsBeside();
  const finished = (
    <>
      <h3 id={`${id}-pages`} class="hint">
        {t('redact.finished')}
      </h3>
      <ul class="redact-list" data-short aria-labelledby={`${id}-pages`} tabIndex={0}>
        {pages.map((one) => (
          <li key={one}>
            <button
              type="button"
              aria-current={one === page}
              onClick={() => {
                setShown(undefined);
                setPage(one);
              }}
            >
              {t('stage.page', { page: one + 1, total: model.state.pages?.shapes.length ?? 0 })}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
  return (
    <Workspace
      stage={
        <PageStage
          shapes={model.state.pages?.shapes ?? []}
          images={images}
          page={page}
          onPage={setPage}
        >
          {shown?.places
            .filter((place) => place.page === page)
            .flatMap(({ boxes }) => boxes)
            .map((box, index) => (
              <span key={index} class="compare-mark" data-active style={placeStyle(box, WHOLE)} />
            ))}
        </PageStage>
      }
      side={
        <>
          {!isBeside && finished}
          <h3 id={`${id}-words`} class="hint">
            {t('redact.elsewhere')}
          </h3>
          <div class="redact-list" role="group" aria-labelledby={`${id}-words`} tabIndex={0}>
            <p class="hint">{t(groups.length === 0 ? 'redact.none' : 'redact.more')}</p>
            <ul>
              {groups.map((group) => (
                <li key={group.text}>
                  <button
                    type="button"
                    aria-current={shown === group}
                    onClick={() => {
                      show(group);
                    }}
                  >
                    {nameOf(group)}
                  </button>
                  <button
                    type="button"
                    class="button"
                    data-kind="plain"
                    aria-label={
                      group.text === ''
                        ? t('redact.markNotes')
                        : t('redact.markThese', { text: isolate(group.text) })
                    }
                    onClick={() => {
                      onMark(group.places);
                    }}
                  >
                    {t('redact.mark')}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <h3 id={`${id}-notes`} class="hint">
            {t('redact.notes')}
          </h3>
          <div class="redact-list" role="group" aria-labelledby={`${id}-notes`} tabIndex={0}>
            {elsewhere.length < total && (
              <p>{t('redact.cut', { shown: elsewhere.length, total })}</p>
            )}
            {pictures.length > 0 && (
              <p>{t('redact.pictures', { pages: isolate(formatRanges(pictures)) })}</p>
            )}
            {wasSigned && <p>{t('redact.signed')}</p>}
            <p>{t('redact.guess')}</p>
          </div>
          {isBeside && finished}
        </>
      }
    />
  );
}

export function RedactRefusal({ reason }: Pick<RefusedReport, 'reason'>) {
  const { t } = useLanguage();
  return (
    <div class="report">
      <p>{t(`redact.${reason}`)}</p>
      <p>{t('redact.advice')}</p>
    </div>
  );
}
