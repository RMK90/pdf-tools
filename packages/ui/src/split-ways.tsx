import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { formatBytes } from './format.ts';
import { Icon, type IconName } from './icon.tsx';
import { useIsBeside } from './media.ts';
import type { ToolModel } from './model.ts';
import { NumberInput } from './number-input.tsx';
import type { PageEdit, PagesState } from './pages.ts';
import { formatRanges } from './ranges.ts';
import {
  chapterStarts,
  isLostAsCuts,
  type PartEdit,
  type SplitPlan,
  type SplitWay,
} from './split-parts.ts';
import { Parts, useLanguage } from './text.tsx';

interface Props {
  readonly pages: PagesState;
  readonly onEdit: (edit: PageEdit) => void;
}

const MB = 1_000_000;
/** The engine is asked for another size this long after the last change of it, in milliseconds. */
const TYPING_PAUSE = 400;
/** Runs of pages named at most, so that the note stays short. */
const NAMED_RUNS = 5;

const LABELS = {
  cuts: 'parts.byHand',
  every: 'parts.every',
  pages: 'parts.single',
  size: 'parts.bySize',
  bookmarks: 'parts.bookmarks',
  pick: 'parts.pick',
} as const satisfies Record<SplitWay, string>;
const WAYS = Object.keys(LABELS) as SplitWay[];

/** What came of asking for a size, for that size only. */
interface Sized {
  readonly limit: number;
  readonly tooLarge: readonly number[];
  readonly hasFailed?: boolean;
}

/** Above the pages of a split: how to split them. What is chosen applies at once. */
export function SplitWays({
  pages,
  onEdit,
  onPartsBySize,
}: Props & { readonly onPartsBySize: ToolModel['partsBySize'] }) {
  const { t } = useLanguage();
  const id = useId();
  const isBeside = useIsBeside();
  const root = useRef<HTMLDivElement>(null);
  const { plan } = pages;
  const count = pages.items.length;
  /** The way that was asked for, while people decide about the files that it would discard. */
  const [asked, setAsked] = useState<SplitWay>();
  const edit = (change: PartEdit) => {
    onEdit({ type: 'parts', edit: change });
  };
  const { share, sized } = useSizes(plan, edit, onPartsBySize);
  const ways = WAYS.filter(
    (way) => way !== 'bookmarks' || chapterStarts({ count, chapters: pages.chapters }).length > 0,
  );
  const choose = (way: SplitWay) => {
    if (way !== 'pick' && isLostAsCuts(plan)) {
      setAsked(way);
    } else {
      setAsked(undefined);
      edit({ type: 'way', way });
    }
  };
  const answer = (isDiscarded: boolean) => {
    if (isDiscarded && asked !== undefined) edit({ type: 'way', way: asked });
    setAsked(undefined);
    root.current?.querySelector<HTMLElement>('select, input:checked')?.focus();
  };
  const field = plan.way === 'every' || plan.way === 'size';
  return (
    <div class="split-ways" ref={root} data-has-field={field}>
      {isBeside ? (
        <fieldset class="choice-row">
          <legend>{t('parts.how')}</legend>
          {ways.map((way) => (
            <label key={way} data-way={way}>
              <input
                type="radio"
                name={id}
                checked={way === plan.way}
                onChange={({ currentTarget }) => {
                  choose(way);
                  // It is chosen only once people agree to what it discards.
                  currentTarget.checked = way === plan.way;
                }}
              />
              <span>{t(LABELS[way])}</span>
            </label>
          ))}
        </fieldset>
      ) : (
        <div class="number">
          <label for={id}>{t('parts.how')}</label>
          <select
            id={id}
            class="text-input"
            data-ways=""
            value={plan.way}
            onChange={({ currentTarget }) => {
              choose(currentTarget.value as SplitWay);
              currentTarget.value = plan.way;
            }}
          >
            {ways.map((way) => (
              <option key={way} value={way}>
                {t(LABELS[way])}
              </option>
            ))}
          </select>
        </div>
      )}
      {plan.way === 'every' && (
        <NumberInput
          label={t('parts.everyCount')}
          value={plan.every}
          min={1}
          max={Math.max(count, 1)}
          isInteger
          whenEmpty={1}
          isLive
          onChange={(every) => {
            edit({ type: 'every', every });
          }}
        />
      )}
      {plan.way === 'size' && (
        <NumberInput
          label={t('parts.sizeLimit')}
          value={plan.limit}
          min={0.1}
          max={500}
          isInteger={false}
          whenEmpty={10}
          isLive
          onChange={(limit) => {
            edit({ type: 'limit', limit });
          }}
        />
      )}
      {asked !== undefined && <AskDiscard onAnswer={answer} />}
      <NoteLine plan={plan} share={share} sized={sized} />
    </div>
  );
}

/** Asks the engine where files of a size end, whenever the plan waits for that. */
function useSizes(
  { isWaiting, limit }: SplitPlan,
  edit: (change: PartEdit) => void,
  onPartsBySize: ToolModel['partsBySize'],
) {
  const [share, setShare] = useState(0);
  const [sized, setSized] = useState<Sized>();
  const latest = useRef({ edit, onPartsBySize });
  latest.current = { edit, onPartsBySize };
  useEffect(() => {
    if (!isWaiting) return undefined;
    let isCurrent = true;
    const measure = async () => {
      setShare(0);
      const found = await latest.current.onPartsBySize(Math.round(limit * MB), (next) => {
        if (isCurrent) setShare(next);
      });
      if (!isCurrent) return;
      setSized({ limit, tooLarge: found?.tooLarge ?? [], hasFailed: found === undefined });
      latest.current.edit({ type: 'sized', limit, parts: found?.parts });
    };
    const timer = setTimeout(() => void measure(), TYPING_PAUSE);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [isWaiting, limit]);
  return { share, sized };
}

function AskDiscard({ onAnswer }: { readonly onAnswer: (isDiscarded: boolean) => void }) {
  const { t } = useLanguage();
  const id = useId();
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    keep.current?.focus();
  }, []);
  const button = (label: string, isDiscarded: boolean, extra: object = {}) => (
    <button
      type="button"
      class="button"
      data-kind="plain"
      data-discard={isDiscarded}
      onClick={() => {
        onAnswer(isDiscarded);
      }}
      {...extra}
    >
      {label}
    </button>
  );
  return (
    <div
      class="split-ask"
      role="alertdialog"
      aria-labelledby={id}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onAnswer(false);
      }}
    >
      <p id={id}>{t('parts.askDiscard')}</p>
      <div class="page-tools">
        {button(t('parts.keepFiles'), false, { ref: keep })}
        {button(t('parts.discard'), true)}
      </div>
    </div>
  );
}

function NoteLine({
  plan,
  share,
  sized,
}: {
  readonly plan: SplitPlan;
  readonly share: number;
  readonly sized: Sized | undefined;
}) {
  const { locale, t, parts } = useLanguage();
  const id = useId();
  const size = formatBytes(locale, Math.round(plan.limit * MB));
  const note = (): ComponentChildren => {
    if (plan.way !== 'size') return null;
    if (plan.isWaiting) {
      return (
        <>
          <p id={id}>{t('parts.measuring')}</p>
          <progress class="progress" aria-labelledby={id} value={share} max={1} />
        </>
      );
    }
    if (!plan.isAsMade || sized?.limit !== plan.limit) return null;
    if (sized.hasFailed === true) return <p class="problem">{t('error.engine-failure')}</p>;
    if (sized.tooLarge.length > 0) {
      const { tooLarge } = sized;
      const values = { count: tooLarge.length, pages: someRanges(tooLarge), size };
      return (
        <p class="warning">
          <Parts of={parts('parts.tooLarge', values)} />
        </p>
      );
    }
    return plan.parts.length > 1 ? null : (
      <p>
        <Parts of={parts('parts.fits', { size })} />
      </p>
    );
  };
  // Always there, so that screen readers notice what appears in it.
  return (
    <div class="parts-note" aria-live="polite">
      {note()}
    </div>
  );
}

/** The first of many runs of pages, such as "1-3, 8, 10…". */
function someRanges(pages: readonly number[]): string {
  const runs = formatRanges(pages).split(', ');
  return `${runs.slice(0, NAMED_RUNS).join(', ')}${runs.length > NAMED_RUNS ? '…' : ''}`;
}

/** Undo, redo, and starting again, beside the buttons for larger and smaller pages. */
export function SplitHistory({ pages, onEdit }: Props) {
  const { t } = useLanguage();
  const { plan, past, future } = pages;
  const isPick = plan.way === 'pick';
  const isEmpty = plan.parts.length === 1 && (!isPick || plan.parts[0]?.length === 0);
  const button = (icon: IconName, label: string, isPossible: boolean, act: () => void) => (
    <button
      type="button"
      class="icon-button"
      aria-label={label}
      title={label}
      aria-disabled={!isPossible}
      onClick={() => {
        if (isPossible) act();
      }}
    >
      <Icon name={icon} />
    </button>
  );
  return (
    <>
      {button('undo', t('pages.undo'), past.length > 0, () => {
        onEdit({ type: 'undo' });
      })}
      {button('redo', t('pages.redo'), future.length > 0, () => {
        onEdit({ type: 'redo' });
      })}
      {button('uncut', t(isPick ? 'parts.clear' : 'parts.removeCuts'), !isEmpty, () => {
        onEdit({ type: 'parts', edit: { type: 'clear' } });
      })}
    </>
  );
}
