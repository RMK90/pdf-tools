import { isolate, type MessageKey } from '@pdf-tools/i18n/words';
import type { Difference, PagePair, ShareBox } from '@pdf-tools/pdf-core';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Picture } from './picture.tsx';
import { Icon } from './icon.tsx';
import type { CompareReport, Thumbnail, ToolModel } from './model.ts';
import { useLanguage } from './text.tsx';
import { Workspace } from './workspace.tsx';
import { SegmentedChoice } from './parts/index.ts';

interface Props {
  readonly report: CompareReport;
  readonly model: Pick<ToolModel, 'state' | 'drawPage'>;
}

const SIDES = [0, 1] as const;
type Side = (typeof SIDES)[number];
const ZOOMS = [1, 1.75, 2.5, 4] as const;
/** The longest side of a page picture. More would not be seen, and fills the memory of phones. */
const MAX_PIXELS = 2400;

/**
 * Two versions of a page side by side, with marks on what is different, and all differences to step
 * through. Every box has a fixed height, so that the frame does not tell what the files hold.
 */
export function CompareView({ report: { pairs, total, textless }, model }: Props) {
  const { t } = useLanguage();
  const all = pairs.flatMap((pair) => pair.differences.map((difference) => ({ pair, difference })));
  const [at, setAt] = useState(0);
  const [zoom, setZoom] = useState(0);
  /** Narrow screens show one side at a time. */
  const [side, setSide] = useState<Side>(1);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const [box, row] = [list.current, list.current?.children[at]];
    if (box === null || !(row instanceof HTMLElement)) return;
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop;
    const under = row.offsetTop + row.offsetHeight - box.clientHeight;
    if (under > box.scrollTop) box.scrollTop = under;
  }, [at]);

  const shown = all[at];
  const pair = shown?.pair ?? pairs[0];
  const names = model.state.files.map(({ file }) => file.name);
  const go = (to: number) => {
    const next = all[to];
    if (next === undefined) return;
    setAt(to);
    // Words that were taken out are only on the first side, new ones only on the other.
    const [before, after] = sidesOf(next.difference);
    if (before !== after) setSide(before ? 0 : 1);
  };
  return (
    <Workspace
      stage={
        <div class="compare">
          <div class="stage-pages">
            <IconButton
              name="earlier"
              label={t('compare.previous')}
              isOff={at === 0}
              onPress={() => {
                go(at - 1);
              }}
            />
            <span aria-live="polite" data-step="">
              {all.length === 0 ? '–' : t('compare.step', { number: at + 1, total: all.length })}
            </span>
            <IconButton
              name="later"
              label={t('compare.next')}
              isOff={at >= all.length - 1}
              onPress={() => {
                go(at + 1);
              }}
            />
            <span class="stage-gap" />
            <IconButton
              name="minus"
              label={t('compare.smaller')}
              isOff={zoom === 0}
              onPress={() => {
                setZoom(Math.max(0, zoom - 1));
              }}
            />
            <IconButton
              name="plus"
              label={t('compare.larger')}
              isOff={zoom === ZOOMS.length - 1}
              onPress={() => {
                setZoom(Math.min(ZOOMS.length - 1, zoom + 1));
              }}
            />
          </div>
          <div class="compare-sides">
            <SegmentedChoice
              label={t('compare.which')}
              isWide
              segments={[
                { value: 'before', label: t('compare.before') },
                { value: 'after', label: t('compare.after') },
              ]}
              value={side === 0 ? 'before' : 'after'}
              onChange={(chosen) => {
                setSide(chosen === 'before' ? 0 : 1);
              }}
            />
          </div>
          <div class="compare-pages" data-side={side}>
            {SIDES.map((one) => (
              <Page
                key={one}
                side={one}
                name={names[one] ?? ''}
                model={model}
                pair={pair}
                shown={shown?.difference}
                scale={ZOOMS[zoom] ?? 1}
              />
            ))}
          </div>
        </div>
      }
      side={
        <>
          <div class="report">
            {textless.some((pages) => pages.length > 0) && <p>{t('compare.textless')}</p>}
            {all.length < total && <p>{t('compare.cut', { count: all.length })}</p>}
          </div>
          <ol class="compare-list" ref={list} aria-label={t('compare.list')}>
            {all.map(({ pair: of, difference }, index) => (
              <li key={index}>
                <button
                  type="button"
                  aria-current={index === at}
                  onClick={() => {
                    go(index);
                  }}
                >
                  <Said of={difference} pair={of} />
                </button>
              </li>
            ))}
          </ol>
        </>
      }
    />
  );
}

const sidesOf = ({ boxes: [before, after], kind }: Difference) =>
  kind === 'page-added' || kind === 'page-removed'
    ? ([kind === 'page-removed', kind === 'page-added'] as const)
    : ([before.length > 0, after.length > 0] as const);

const KINDS = {
  picture: 'compare.picture',
  page: 'compare.page',
  size: 'compare.size',
  'page-added': 'compare.pageAdded',
  'page-removed': 'compare.pageRemoved',
} as const satisfies Record<Exclude<Difference['kind'], 'text'>, MessageKey>;

function Said({ of: { kind, before, after }, pair }: { of: Difference; pair: PagePair }) {
  const { t } = useLanguage();
  const words = { before: isolate(before), after: isolate(after) };
  const [first, second] = pair.pages.map((page) => (page === undefined ? undefined : page + 1));
  const text = () => {
    if (kind !== 'text') return t(KINDS[kind]);
    if (before === '') return t('compare.added', words);
    return after === '' ? t('compare.removed', words) : t('compare.changed', words);
  };
  return (
    <>
      <span>{text()}</span>
      <span class="hint">
        {first === undefined || second === undefined || first === second
          ? t('compare.onPage', { page: first ?? second ?? 1 })
          : t('compare.onPages', { before: first, after: second })}
      </span>
    </>
  );
}

interface PageProps {
  readonly side: Side;
  readonly name: string;
  readonly model: Props['model'];
  readonly pair: PagePair | undefined;
  readonly shown: Difference | undefined;
  readonly scale: number;
}

function Page({ side, name, model, pair, shown, scale }: PageProps) {
  const { t } = useLanguage();
  const scroller = useRef<HTMLDivElement>(null);
  const [picture, setPicture] = useState<{ readonly page: number; readonly image: Thumbnail }>();
  const page = pair?.pages[side];
  useEffect(() => {
    if (page === undefined) return undefined;
    let isCurrent = true;
    // The side that a narrow screen hides has no width of its own.
    const width = (scroller.current?.clientWidth ?? 0) || 320;
    const fit = Math.min(MAX_PIXELS, Math.round(width * scale * devicePixelRatio * 1.5));
    void model.drawPage(side, page, fit).then((image) => {
      if (isCurrent && image !== undefined) setPicture({ page, image });
    });
    return () => {
      isCurrent = false;
    };
  }, [model, side, page, scale]);
  const isDrawn = picture !== undefined && picture.page === page;
  // Until it is drawn, as high as most pages are.
  const size = isDrawn ? picture.image : { width: 1, height: 1.414 };

  // Moves only the box, never the page around it.
  useLayoutEffect(() => {
    const box = scroller.current;
    const mark = box?.querySelector<HTMLElement>('[data-active=true]');
    if (box === null || mark === null || mark === undefined) return;
    const [outer, inner] = [box.getBoundingClientRect(), mark.getBoundingClientRect()];
    box.scrollTop += inner.top - outer.top - (outer.height - inner.height) / 2;
    box.scrollLeft += inner.left - outer.left - (outer.width - inner.width) / 2;
  }, [shown, scale, isDrawn]);

  const title = t(side === 0 ? 'compare.before' : 'compare.after');
  return (
    <figure class="compare-page" data-of={side === 0 ? 'before' : 'after'}>
      <figcaption>
        <strong>{title}</strong> <bdi>{name}</bdi>
      </figcaption>
      <div ref={scroller} class="stage-scroller" tabIndex={0} role="group" aria-label={title}>
        {page === undefined ? (
          <p class="hint">{t('compare.noPage')}</p>
        ) : (
          // Places on a page are the same in every language, so this part does not mirror.
          <div
            class="stage"
            dir="ltr"
            data-drawn={isDrawn}
            style={{
              '--zoom': scale,
              '--ratio': size.width / size.height,
              aspectRatio: `${String(size.width)} / ${String(size.height)}`,
            }}
          >
            {isDrawn && <Picture of={picture.image} />}
            {isDrawn &&
              pair?.differences.flatMap((difference, index) =>
                difference.boxes[side].map((box, part) => (
                  <span
                    key={`${String(index)} ${String(part)}`}
                    class="compare-mark"
                    data-active={difference === shown}
                    style={styleOf(box)}
                  />
                )),
              )}
          </div>
        )}
      </div>
    </figure>
  );
}

const styleOf = ({ x, y, width, height }: ShareBox) => {
  const percent = (share: number) => `${String(share * 100)}%`;
  return {
    insetInlineStart: percent(x),
    insetBlockStart: percent(y),
    inlineSize: percent(width),
    blockSize: percent(height),
  };
};

interface IconButtonProps {
  readonly name: 'earlier' | 'later' | 'plus' | 'minus';
  readonly label: string;
  readonly isOff: boolean;
  readonly onPress: () => void;
}

/** Stays in the order of the Tab key at an end, so that the focus is not lost there. */
function IconButton({ name, label, isOff, onPress }: IconButtonProps) {
  return (
    <button
      type="button"
      class="icon-button"
      data-go={name}
      aria-label={label}
      aria-disabled={isOff}
      onClick={() => {
        if (!isOff) onPress();
      }}
    >
      <Icon name={name} />
    </button>
  );
}
