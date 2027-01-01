import { isolate, type PlainKey, type Translate } from '@pdf-tools/i18n/words';
import { things, type Finding, type Thing } from '@pdf-tools/pdf-core';
import type { ToolLabels } from '@pdf-tools/i18n/words';
import type { ComponentChildren } from 'preact';
import { useId, useRef, useState } from 'preact/hooks';
import { copyText } from './copy-text.ts';
import {
  countOf,
  dateIn,
  entriesOf,
  groups,
  isDateName,
  isDone,
  lookedFor,
  nameOf,
  saysNothing,
  type Entry,
  type Group,
  type Inspection,
  type Kind,
} from './inspect-report.ts';
import { useIsBeside } from './media.ts';
import type { InspectedReport, OptionValues, RefusedCopy, ToolModel } from './model.ts';
import type { PagesState } from './pages.ts';
import { PageStage, placeStyle } from './page-stage.tsx';
import { useLanguage } from './text.tsx';
import { Fold, Workspace } from './workspace.tsx';

const WHOLE = { width: 1, height: 1 };
/** Of one kind, before someone asks for all. */
const FEW = 4;
/** What it cannot find, as far as anyone has thought of it. */
const CANNOT = [
  'inspect.cannot.pictures',
  'inspect.cannot.attachments',
  'inspect.cannot.covered',
  'inspect.cannot.labels',
  'inspect.cannot.harm',
  'inspect.cannot.other',
] as const satisfies readonly PlainKey[];

/** Kinds without a tick: they stay, or always go. */
const TITLES = {
  versions: 'inspect.versions',
  'shown-layers': 'inspect.shownLayers',
} as const satisfies Partial<Record<Kind, PlainKey>>;
const NOTES: Partial<Record<Kind, PlainKey>> = {
  versions: 'inspect.versionsNote',
  'covered-text': 'inspect.coveredNote',
  comments: 'inspect.commentsNote',
  'scan-text': 'inspect.scanNote',
  answers: 'inspect.answersNote',
};

const titleOf = (kind: Kind, t: Translate, labels: ToolLabels['options']): string =>
  kind in TITLES ? t(TITLES[kind as keyof typeof TITLES]) : (labels[kind]?.label ?? '');

interface Words {
  readonly t: Translate;
  readonly locale: string;
}

/** One finding in words. What the file says keeps its own direction. */
function said({ thing, text, name = '', author = '', count = 1 }: Finding, { t, locale }: Words) {
  if (thing === 'versions') return '';
  if (name === 'XFA') return t('inspect.inForm');
  if (name === 'XMP') return t('inspect.parts', { count });
  const date = isDateName(name) ? dateIn(text) : undefined;
  const value =
    date === undefined
      ? text.trim() === ''
        ? t('inspect.noText')
        : isolate(text.trim())
      : date.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
  const label =
    thing === 'comments' ? author : thing === 'properties' || thing === 'answers' ? name : '';
  // An author and a field are called what the file calls them.
  const called = thing === 'properties' ? nameOf(label) : { text: label };
  const named =
    label === ''
      ? value
      : t('inspect.named', {
          name: 'key' in called ? t(called.key) : isolate(called.text),
          text: value,
        });
  return count > 1 ? t('inspect.times', { text: named, count }) : named;
}

interface Props {
  readonly model: Pick<ToolModel, 'pageImages'>;
  readonly pages: PagesState;
  readonly inspection: Inspection | undefined;
  readonly labels: ToolLabels['options'];
  readonly options: OptionValues;
  readonly onOption: (thing: Thing, isWanted: boolean) => void;
}

/** What the pages do not show, beside the page. See docs/tools/inspect.md. */
export function InspectTool({ model, pages, inspection, labels, options, onOption }: Props) {
  const isBeside = useIsBeside();
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState<Finding>();
  const show = (finding: Finding) => {
    if (finding.page === undefined) return;
    // On a phone the page opens below the words, and a second tap closes it.
    if (!isBeside && finding === shown) {
      setShown(undefined);
      return;
    }
    setShown(finding);
    setPage(finding.page);
  };
  const view = (
    <PageStage shapes={pages.shapes} images={model.pageImages} page={page} onPage={setPage}>
      {shown?.page === page &&
        shown.boxes?.map((box, index) => (
          <span key={index} class="compare-mark" data-active style={placeStyle(box, WHOLE)} />
        ))}
    </PageStage>
  );
  const report =
    inspection === undefined ? (
      <Looking looked={0} pages={pages.shapes.length} />
    ) : (
      <Report
        {...{ inspection, labels, options, onOption, shown }}
        onShow={show}
        place={isBeside ? undefined : <div class="workspace-stage">{view}</div>}
      />
    );
  if (isBeside) return <Workspace stage={view} side={report} />;
  return <div class="workspace-side">{report}</div>;
}

function Looking({ looked, pages }: { readonly looked: number; readonly pages: number }) {
  const { t } = useLanguage();
  const text = t('inspect.looking', { page: Math.min(looked + 1, pages), total: pages });
  return (
    <div class="inspect-looking">
      <progress class="progress" aria-label={text} value={looked} max={pages} />
      <p class="hint">{text}</p>
    </div>
  );
}

interface ReportProps extends Omit<Props, 'model' | 'pages'> {
  readonly inspection: Inspection;
  readonly shown: Finding | undefined;
  readonly onShow: (finding: Finding) => void;
  /** The page of what is shown, where there is no room for it beside the report. */
  readonly place: ComponentChildren;
}

function Report({ inspection, labels, options, onOption, shown, onShow, place }: ReportProps) {
  const { t, locale } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<'yes' | 'no'>();
  const count = countOf(inspection);
  const isReady = isDone(inspection);
  const kinds = (group: Group) =>
    entriesOf(inspection, group).map((entry) => (
      <KindView
        key={entry.kind}
        entry={entry}
        title={titleOf(entry.kind, t, labels)}
        isWanted={entry.kind in TITLES ? undefined : options[entry.kind] === true}
        onWanted={(isWanted) => {
          onOption(entry.kind as Thing, isWanted);
        }}
        shown={shown}
        onShow={onShow}
        place={place}
      />
    ));
  const lead = (kind: Kind) => {
    const own = root.current;
    if (own === null) return;
    // What is rarely of interest is folded away. Its fold draws what is in it once it was opened.
    const fold = own.querySelector<HTMLDetailsElement>('[data-fold="inspect-more"]');
    const isFolded = groups.more.some((one) => one === kind);
    const go = () => {
      const place = own.querySelector<HTMLElement>(`[data-kind-of="${kind}"]`);
      place?.scrollIntoView({ block: 'start' });
      place?.focus({ preventScroll: true });
    };
    if (!isFolded || fold === null || fold.open) {
      go();
      return;
    }
    fold.addEventListener('toggle', () => requestAnimationFrame(go), { once: true });
    fold.open = true;
  };
  const all = (Object.keys(groups) as Group[]).flatMap((group) => entriesOf(inspection, group));
  const section = (group: Group, title: PlainKey, note?: PlainKey) =>
    entriesOf(inspection, group).length > 0 && (
      <section class="inspect-group" data-group-of={group}>
        <h2>{t(title)}</h2>
        {note !== undefined && <p class="hint">{t(note)}</p>}
        {kinds(group)}
      </section>
    );
  const headline =
    count > 0
      ? t('inspect.count', { count })
      : isReady
        ? t('inspect.none', { count: lookedFor.length })
        : undefined;
  return (
    <div class="inspect" ref={root}>
      <p class="inspect-count" role="status">
        {/* Said once, when it is final. */}
        {isReady && headline}
      </p>
      {!isReady && (
        <>
          {headline !== undefined && <p class="inspect-count">{headline}</p>}
          <Looking {...inspection} />
        </>
      )}
      {all.length > 1 && (
        <ul class="inspect-kinds" aria-label={t('inspect.kinds')}>
          {all.map(({ kind, count: often }) => (
            <li key={kind}>
              <button
                type="button"
                data-lead={kind}
                onClick={() => {
                  lead(kind);
                }}
              >
                {titleOf(kind, t, labels)}{' '}
                <span class="inspect-number">{often.toLocaleString(locale)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {inspection.isSigned && <p>{t('inspect.signed')}</p>}
      {section('people', 'inspect.people')}
      {section('actions', 'inspect.actions')}
      {section('hard', 'inspect.hard', 'inspect.hardNote')}
      {entriesOf(inspection, 'more').length > 0 && (
        <Fold name="inspect-more" title={t('inspect.more')}>
          {kinds('more')}
        </Fold>
      )}
      {isReady && count === 0 ? (
        <section class="inspect-group">
          <h2>{t('inspect.whatWe')}</h2>
          <LookedFor labels={labels} />
        </section>
      ) : (
        <Fold name="inspect-looked-for" title={t('inspect.whatWe')}>
          <LookedFor labels={labels} />
        </Fold>
      )}
      <div class="job-actions">
        <button
          type="button"
          class="button"
          data-kind="plain"
          data-action="copy-report"
          disabled={!isReady}
          onClick={() => {
            if (root.current === null) return;
            const text = reportText(inspection, headline ?? '', labels, { t, locale });
            setCopied(copyText(text, root.current) ? 'yes' : 'no');
          }}
        >
          {t('inspect.copy')}
        </button>
        <span role="status">
          {copied && t(copied === 'yes' ? 'text.copied' : 'inspect.notCopied')}
        </span>
      </div>
    </div>
  );
}

function LookedFor({ labels }: { readonly labels: ToolLabels['options'] }) {
  const { t } = useLanguage();
  return (
    <>
      <ul class="inspect-plain">
        {lookedFor.map((thing) => (
          <li key={thing}>{titleOf(thing, t, labels)}</li>
        ))}
      </ul>
      <h3>{t('inspect.cannot')}</h3>
      <Cannot />
    </>
  );
}

function Cannot() {
  const { t } = useLanguage();
  return (
    <ul class="inspect-plain">
      {CANNOT.map((key) => (
        <li key={key}>{t(key)}</li>
      ))}
    </ul>
  );
}

interface KindProps {
  readonly entry: Entry;
  readonly title: string;
  /** Undefined for a kind that nobody can choose. */
  readonly isWanted: boolean | undefined;
  readonly onWanted: (isWanted: boolean) => void;
  readonly shown: Finding | undefined;
  readonly onShow: (finding: Finding) => void;
  readonly place: ComponentChildren;
}

function KindView({ entry, title, isWanted, onWanted, shown, onShow, place }: KindProps) {
  const { t, locale } = useLanguage();
  const id = useId();
  const [showsAll, setShowsAll] = useState(false);
  const { kind, findings, count } = entry;
  const telling = findings.filter((finding) => !saysNothing(finding));
  const listed = showsAll ? findings : telling.slice(0, FEW);
  const listedCount = findings.reduce((sum, { count: often = 1 }) => sum + often, 0);
  const note = NOTES[kind];
  const heading: ComponentChildren = (
    <>
      <span id={id}>{title}</span>{' '}
      <span class="inspect-number">{count.toLocaleString(locale)}</span>
    </>
  );
  // Counted, and there is nothing to read in them.
  const isOnlyCounted = kind === 'versions' || kind === 'thumbnails';
  return (
    <div class="inspect-kind" data-kind-of={kind} tabIndex={-1} role="group" aria-labelledby={id}>
      {isWanted === undefined ? (
        <p class="inspect-title">{heading}</p>
      ) : (
        <label class="choice inspect-title">
          <input
            type="checkbox"
            name={kind}
            checked={isWanted}
            onChange={({ currentTarget }) => {
              onWanted(currentTarget.checked);
            }}
          />
          <span>{heading}</span>
        </label>
      )}
      {note !== undefined && <p class="hint">{t(note)}</p>}
      {!isOnlyCounted && (
        <ul aria-labelledby={id}>
          {listed.map((finding, index) => (
            <li key={index}>
              <FindingView finding={finding} isShown={finding === shown} onShow={onShow} />
              {finding === shown && place}
            </li>
          ))}
        </ul>
      )}
      {!isOnlyCounted && findings.length > listed.length && (
        <button
          type="button"
          class="button"
          data-kind="plain"
          onClick={() => {
            setShowsAll(true);
          }}
        >
          {t('inspect.showAll', { count: findings.length })}
        </button>
      )}
      {showsAll && count > listedCount && (
        <p class="hint">{t('inspect.rest', { count: count - listedCount })}</p>
      )}
    </div>
  );
}

interface FindingProps {
  readonly finding: Finding;
  readonly isShown: boolean;
  readonly onShow: (finding: Finding) => void;
}

function FindingView({ finding, isShown, onShow }: FindingProps) {
  const { t, locale } = useLanguage();
  const words = <span class="inspect-words">{said(finding, { t, locale })}</span>;
  if (finding.page === undefined) return words;
  return (
    <button
      type="button"
      aria-current={isShown}
      onClick={() => {
        onShow(finding);
      }}
    >
      {words}
      <span class="hint">{t('compare.onPage', { page: finding.page + 1 })}</span>
    </button>
  );
}

const TEXT_GROUPS = [
  ['people', 'inspect.people'],
  ['actions', 'inspect.actions'],
  ['hard', 'inspect.hard'],
  ['more', 'inspect.more'],
] as const satisfies readonly (readonly [Group, PlainKey])[];

/** All of the report, to be pasted somewhere else. */
function reportText(
  inspection: Inspection,
  headline: string,
  labels: ToolLabels['options'],
  words: Words,
): string {
  const { t, locale } = words;
  const lines = [headline];
  if (inspection.isSigned) lines.push(t('inspect.signed'));
  for (const [group, title] of TEXT_GROUPS) {
    const entries = entriesOf(inspection, group);
    if (entries.length === 0) continue;
    lines.push('', t(title));
    for (const { kind, findings, count } of entries) {
      lines.push(
        '',
        t('inspect.named', { name: titleOf(kind, t, labels), text: count.toLocaleString(locale) }),
      );
      for (const finding of findings) {
        const text = said(finding, words);
        if (text === '' || kind === 'thumbnails') continue;
        const where =
          finding.page === undefined ? '' : ` [${t('compare.onPage', { page: finding.page + 1 })}]`;
        lines.push(`- ${text.replaceAll('\n', ' ')}${where}`);
      }
    }
  }
  lines.push(
    '',
    t('inspect.whatWe'),
    ...lookedFor.map((thing) => `- ${titleOf(thing, t, labels)}`),
  );
  lines.push('', t('inspect.cannot'), ...CANNOT.map((key) => `- ${t(key)}`));
  return lines.join('\n');
}

/** What the copy does not have any more, in numbers. */
export function InspectedReportView({
  report: { removed, stays, wasSigned },
  labels,
}: {
  readonly report: InspectedReport;
  readonly labels: ToolLabels['options'];
}) {
  const { t, locale } = useLanguage();
  const gone = things
    .map((thing) => [thing, removed[thing] ?? 0] as const)
    .filter(([, count]) => count > 0);
  return (
    <div class="report">
      {gone.length > 0 && (
        <>
          <h3 class="hint">{t('inspect.removed')}</h3>
          <ul class="inspect-plain" data-removed="">
            {gone.map(([thing, count]) => (
              <li key={thing}>
                {t('inspect.named', {
                  name: titleOf(thing, t, labels),
                  text: count.toLocaleString(locale),
                })}
              </li>
            ))}
          </ul>
        </>
      )}
      {stays.length > 0 && (
        <>
          <h3 class="hint">{t('inspect.stays')}</h3>
          <ul class="inspect-plain" data-stays="">
            {stays.map(({ thing, count }) => (
              <li key={thing}>
                {t('inspect.named', {
                  name: titleOf(thing, t, labels),
                  text: count.toLocaleString(locale),
                })}
              </li>
            ))}
          </ul>
        </>
      )}
      {wasSigned && <p>{t('redact.signed')}</p>}
      <Fold name="inspect-cannot" title={t('inspect.cannot')}>
        <Cannot />
      </Fold>
    </div>
  );
}

interface RefusalProps extends Pick<RefusedCopy, 'reason' | 'page' | 'kinds'> {
  readonly labels: ToolLabels['options'];
  readonly onKeep: ((kinds: readonly Thing[]) => void) | undefined;
}

export function InspectRefusal({ reason, page, kinds = [], labels, onKeep }: RefusalProps) {
  const { t, locale } = useLanguage();
  const names = kinds.map((kind) => titleOf(kind, t, labels));
  const why = () => {
    if (page === undefined) return t('inspect.changedFile');
    if (names.length === 0) return t(`inspect.${reason}`, { page: page + 1 });
    const kind = new Intl.ListFormat(locale).format(names);
    return t(`inspect.${reason}By`, { page: page + 1, kind });
  };
  return (
    <div class="report">
      <p>{why()}</p>
      {onKeep === undefined ? (
        <p>{t('inspect.advice')}</p>
      ) : (
        <>
          <p>{t('inspect.keepNote')}</p>
          <button
            type="button"
            class="button"
            data-action="keep"
            onClick={() => {
              onKeep(kinds);
            }}
          >
            {t('inspect.keep')}
          </button>
        </>
      )}
    </div>
  );
}
