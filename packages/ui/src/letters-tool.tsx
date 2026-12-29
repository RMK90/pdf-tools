import { createSays, type ToolLabels } from '@pdf-tools/i18n/words';
import type { ArabicReport } from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { useIsBeside } from './media.ts';
import type { RefusedLetters, RepairedLetters, ToolModel } from './model.ts';
import type { PagesState } from './pages.ts';
import { PageStage } from './page-stage.tsx';
import { useLanguage } from './text.tsx';
import { Workspace } from './workspace.tsx';

/** The sentences of this tool come with its texts, since only some languages have it. */
function useSays(labels: ToolLabels) {
  const { locale } = useLanguage();
  return useMemo(() => createSays(locale, labels.says), [locale, labels]);
}

interface Props {
  readonly model: Pick<ToolModel, 'pageImages'>;
  readonly pages: PagesState;
  readonly labels: ToolLabels;
  /** Undefined while the fonts are read. */
  readonly report: ArabicReport | undefined;
  /** How far that is, from 0 to 1. */
  readonly share: number;
}

/** What can be repaired, beside the page. See docs/tools/repair-arabic.md. */
export function LettersTool({ model, pages, labels, report, share }: Props) {
  const isBeside = useIsBeside();
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState<number>();
  const view = (
    <PageStage shapes={pages.shapes} images={model.pageImages} page={page} onPage={setPage}>
      {undefined}
    </PageStage>
  );
  const found = (
    <Found
      {...{ labels, report, share, shown }}
      onShow={(index, at) => {
        // On a phone the page opens below the words, and a second tap closes it.
        setShown(!isBeside && index === shown ? undefined : index);
        setPage(at);
      }}
      place={isBeside ? undefined : <div class="workspace-stage">{view}</div>}
    />
  );
  if (isBeside) return <Workspace stage={view} side={found} />;
  return <div class="workspace-side">{found}</div>;
}

interface FoundProps extends Pick<Props, 'labels' | 'report' | 'share'> {
  readonly shown: number | undefined;
  readonly onShow: (index: number, page: number) => void;
  /** The page of an example, where there is no room for it beside the words. */
  readonly place: ComponentChildren;
}

function Found({ labels, report, share, shown, onShow, place }: FoundProps) {
  const { t } = useLanguage();
  const says = useSays(labels);
  return (
    <div class="inspect letters">
      <p class="inspect-count" role="status" data-letters={report?.repairs}>
        {/* Said once, when it is known. */}
        {report &&
          (report.repairs > 0 ? says('count', { count: report.repairs }) : says('nothing'))}
      </p>
      {report === undefined && (
        <div class="inspect-looking">
          <progress class="progress" aria-label={says('looking')} value={share} max={1} />
          <p class="hint">{says('looking')}</p>
        </div>
      )}
      {report !== undefined && report.repairs === 0 && <WhyNothing {...{ report, says }} />}
      {report !== undefined && report.repairs > 0 && (
        <>
          <p>{says('fonts', { count: report.fonts })}</p>
          {report.examples.length > 0 && (
            <section class="inspect-group">
              <h2>{says('examples')}</h2>
              <ul class="letters-examples">
                {report.examples.map((example, index) => (
                  <li key={index}>
                    <button
                      type="button"
                      aria-current={index === shown}
                      onClick={() => {
                        onShow(index, example.page);
                      }}
                    >
                      <span class="hint">{says('before')}</span>
                      <bdi data-before>{example.before}</bdi>
                      <span class="hint">{says('after')}</span>
                      <bdi data-after lang="ar">
                        {example.after}
                      </bdi>
                      <span class="hint letters-page">
                        {t('compare.onPage', { page: example.page + 1 })}
                      </span>
                    </button>
                    {index === shown && place}
                  </li>
                ))}
              </ul>
              <p class="hint">{says('judge')}</p>
            </section>
          )}
          <Unreadable count={report.unreadable} says={says} />
          {report.isSigned && <p>{t('inspect.signed')}</p>}
        </>
      )}
    </div>
  );
}

type Says = ReturnType<typeof createSays>;

/** It never says that the text is right, only what the fonts tell. */
function WhyNothing({ report, says }: { readonly report: ArabicReport; readonly says: Says }) {
  if (report.letters === 0) return <p>{says(report.hasPictures ? 'pictures' : 'empty')}</p>;
  if (report.unreadable > 0) return <Unreadable count={report.unreadable} says={says} />;
  return (
    <>
      <p>{says('right')}</p>
      <p class="hint">{says('places')}</p>
    </>
  );
}

function Unreadable({ count, says }: { readonly count: number; readonly says: Says }) {
  return count === 0 ? null : <p data-unreadable>{says('unreadable', { count })}</p>;
}

/** What was repaired, beside the page of the copy. */
export function LettersReportView(props: {
  readonly report: RepairedLetters;
  readonly labels: ToolLabels;
}) {
  const { report, labels } = props;
  const { t } = useLanguage();
  const says = useSays(labels);
  return (
    <div class="report">
      <p data-repaired>{says('repaired', { count: report.repairs })}</p>
      <p>{says('same')}</p>
      <Unreadable count={report.unreadable} says={says} />
      {report.wasSigned && <p>{t('redact.signed')}</p>}
    </div>
  );
}

/** Why there is no copy. */
export function LettersRefusal(props: {
  readonly report: RefusedLetters;
  readonly labels: ToolLabels;
}) {
  const says = useSays(props.labels);
  return <p>{says(props.report.outcome === 'refused' ? 'refused' : 'right')}</p>;
}
