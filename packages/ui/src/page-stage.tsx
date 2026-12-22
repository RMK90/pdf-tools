import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Picture } from './file-list.tsx';
import { Icon } from './icon.tsx';
import type { PageImages, Thumbnail } from './model.ts';
import type { PageShape } from './pages.ts';
import { useLanguage } from './text.tsx';

interface Props {
  readonly shapes: readonly PageShape[];
  readonly images: PageImages;
  /** Counted from 0. */
  readonly page: number;
  readonly onPage: (page: number) => void;
  /** Lies on top of the page. Places in it are shares of its width and height. */
  readonly children: ComponentChildren;
}

const ZOOMS = [1, 1.5, 2, 3] as const;
/** The longest side of a page picture. More would not be seen, and fills the memory of phones. */
const MAX_PIXELS = 2400;

/**
 * One page, large, with things to work on lying on top of it. The box around it has a fixed
 * height, so that the height of the frame says nothing about the page.
 */
export function PageStage({ shapes, images, page, onPage, children }: Props) {
  const { t } = useLanguage();
  const stage = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0);
  const [picture, setPicture] = useState<{ readonly page: number; readonly image: Thumbnail }>();
  const shape = shapes[page] ?? { width: 1, height: 1 };
  const scale = ZOOMS[zoom] ?? 1;

  useEffect(() => {
    let isCurrent = true;
    const width = (stage.current?.clientWidth ?? 600) * devicePixelRatio;
    const longest = width * Math.max(1, shape.height / shape.width);
    void images.large(page, Math.round(Math.min(longest, MAX_PIXELS))).then((image) => {
      if (isCurrent && image !== undefined) setPicture({ page, image });
    });
    return () => {
      isCurrent = false;
    };
  }, [images, page, scale, shape.height, shape.width]);

  const step = (name: 'earlier' | 'later', to: number, label: string) => (
    <button
      type="button"
      class="icon-button"
      data-page={name}
      aria-label={label}
      aria-disabled={shapes[to] === undefined}
      onClick={() => {
        if (shapes[to] !== undefined) onPage(to);
      }}
    >
      <Icon name={name} />
    </button>
  );
  const enlarge = (to: number, icon: 'plus' | 'minus', label: string) => (
    <button
      type="button"
      class="icon-button"
      data-zoom={icon}
      aria-label={label}
      aria-disabled={ZOOMS[to] === undefined}
      onClick={() => {
        if (ZOOMS[to] !== undefined) setZoom(to);
      }}
    >
      <Icon name={icon} />
    </button>
  );
  return (
    <div class="stage-box">
      <div class="stage-tools">
        {step('earlier', page - 1, t('stage.previous'))}
        <span aria-live="polite">{t('stage.page', { page: page + 1, total: shapes.length })}</span>
        {step('later', page + 1, t('stage.next'))}
        <span class="stage-gap" />
        {enlarge(zoom - 1, 'minus', t('stage.smaller'))}
        {enlarge(zoom + 1, 'plus', t('stage.larger'))}
      </div>
      <div class="stage-scroller" tabIndex={0} role="group" aria-label={t('stage.name')}>
        {/* Places on a page are the same in every language, so this part does not mirror. */}
        <div
          ref={stage}
          class="stage"
          dir="ltr"
          data-drawn={picture?.page === page}
          style={{
            inlineSize: `${String(scale * 100)}%`,
            aspectRatio: `${String(shape.width)} / ${String(shape.height)}`,
          }}
        >
          {picture?.page === page && <Picture of={picture.image} />}
          {children}
        </div>
      </div>
    </div>
  );
}

/** Where something lies on the stage, for its style. */
export function placeStyle(
  { x, y, width, height }: Record<'x' | 'y' | 'width' | 'height', number>,
  page: PageShape,
) {
  const share = (part: number, whole: number) => `${String((part / whole) * 100)}%`;
  return {
    insetInlineStart: share(x, page.width),
    insetBlockStart: share(y, page.height),
    inlineSize: share(width, page.width),
    blockSize: share(height, page.height),
  };
}
