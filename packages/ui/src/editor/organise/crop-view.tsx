import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { CropBox } from '../../box-frame.tsx';
import { boxOf, shareOf } from '../../crop.ts';
import type { PageImages } from '../../model.ts';
import type { PagesState } from '../../pages.ts';
import { AppBar, BarSpace, Button, IconButton } from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';
import { seenPage } from '../../turned.ts';
import type { OrganisePagesProps, Says } from '../contract.ts';
import { cropSeen, cropTo, settleCrops, WHOLE } from '../crop-state.ts';
import { Picture } from './tiles.tsx';

/** A press that moves less than this, in points, was not meant as a drawing. */
const SMALLEST = 8;
/** Around the page, in pixels, so that a finger finds its edges. */
const ROOM = 28;
const LARGEST = 1600;

interface Props {
  readonly pages: PagesState;
  readonly images: PageImages;
  /** The chosen pages, by their numbers. The first one is shown, and the box counts for all of them. */
  readonly chosen: readonly number[];
  readonly says: Says;
  readonly say: (text: string) => void;
  readonly isWide: boolean;
  readonly crop: OrganisePagesProps['crop'];
  readonly onClose: () => void;
}

/** One large page with a box on it: what stays of the chosen pages (docs/tools/edit-pdf-pages.md, "Cropping"). */
export function CropView({
  pages,
  images,
  chosen,
  says,
  say,
  isWide,
  crop: { state, onChange },
  onClose,
}: Props) {
  const { t } = useLanguage();
  const id = useId();
  const room = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [page = 0] = chosen;
  const item = pages.items.find((one) => one.page === page);
  const seen = seenPage(pages, page);
  useLayoutEffect(() => {
    const element = room.current;
    if (element === null) return undefined;
    const look = () => {
      const { clientWidth, clientHeight } = element;
      setSize({
        width: Math.max(clientWidth - 2 * ROOM, 0),
        height: Math.max(clientHeight - 2 * ROOM, 0),
      });
    };
    look();
    const observer = new ResizeObserver(look);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);
  const longest = Math.max(size.width, size.height);
  // The keys begin on the box.
  const isReady = seen !== undefined && size.width > 0;
  useLayoutEffect(() => {
    if (isReady) room.current?.querySelector<HTMLElement>('[data-box]')?.focus();
  }, [isReady]);
  if (item === undefined || seen === undefined) return null;
  const share = cropSeen(state, page, seen.by) ?? WHOLE;
  const give = (to: readonly number[], box: typeof WHOLE, group?: string) => {
    const which = new Set(to);
    onChange((before) =>
      cropTo(
        group === undefined ? settleCrops(before) : before,
        pages.items.filter((one) => which.has(one.page)),
        box,
        group,
      ),
    );
  };
  const isCropped = chosen.some((one) => state.crops.has(one));
  const isAll = chosen.length === pages.items.length;
  const title =
    chosen.length === 1
      ? says('organiseCropOne', { page: pages.items.indexOf(item) + 1 })
      : says('organiseCropMany', { count: chosen.length });
  const whole = (
    <Button
      kind="plain"
      data-action="crop-none"
      isOff={!isCropped}
      onPress={() => {
        give(chosen, WHOLE);
        say(says('cropWhole'));
      }}
    >
      {says('cropNone')}
    </Button>
  );
  const toAll = !isAll && (
    <Button
      kind="plain"
      data-action="crop-all"
      isOff={!isCropped}
      onPress={() => {
        give(
          pages.items.map((one) => one.page),
          share,
        );
        say(says('cropDone', { count: pages.items.length }));
      }}
    >
      {t('crop.useOnAll')}
    </Button>
  );
  const done = (
    <Button kind="primary" data-action="crop-done" isSlim={!isWide} onPress={onClose}>
      {says('organiseDone')}
    </Button>
  );
  return (
    <div
      class="organise"
      data-crops=""
      role="group"
      aria-label={title}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      {isWide ? (
        <div class="part-tool-bar organise-bar" data-ground="light">
          <h2 class="organise-title">{title}</h2>
          {whole}
          {toAll}
          <BarSpace />
          {done}
        </div>
      ) : (
        <AppBar label={title}>
          <IconButton icon="earlier" label={says('organiseBack')} onPress={onClose} />
          <h2 class="organise-title">{title}</h2>
          <BarSpace />
          {done}
        </AppBar>
      )}
      <div class="organise-stage" ref={room}>
        {isReady && (
          <Picture
            {...{ item, pages, url: images.get(page), room: size }}
            cover={<LargePage {...{ images, page, longest }} />}
          >
            <CropBox
              area={seen}
              least={SMALLEST}
              box={boxOf(share, seen)}
              label={t('cropImage.box')}
              describedBy={`${id}-keys`}
              onBox={(box) => {
                give(chosen, shareOf(box, seen), 'pull');
              }}
              onEnd={() => {
                onChange(settleCrops);
              }}
            />
          </Picture>
        )}
      </div>
      <p id={`${id}-keys`} hidden>
        {t('crop.draw')}
      </p>
      <p class="organise-note">{says('cropHow')}</p>
      {!isWide && (
        <div class="organise-foot" data-ground="light">
          {whole}
          {toAll}
        </div>
      )}
    </div>
  );
}

/** The page as sharp as the screen shows it. Until then the small picture is below it. */
function LargePage({
  images,
  page,
  longest,
}: {
  readonly images: PageImages;
  readonly page: number;
  readonly longest: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const fit = Math.min(Math.round(longest * Math.min(devicePixelRatio, 2)), LARGEST);
  useEffect(() => {
    if (fit === 0) return undefined;
    let isCurrent = true;
    void images.large(page, fit).then((image) => {
      const own = canvas.current;
      if (!isCurrent || image === undefined || own === null) return;
      [own.width, own.height] = [image.width, image.height];
      own
        .getContext('2d')
        ?.putImageData(new ImageData(image.pixels, image.width, image.height), 0, 0);
    });
    return () => {
      isCurrent = false;
    };
  }, [images, page, fit]);
  useEffect(() => {
    const own = canvas.current;
    return () => {
      // Safari keeps the memory of a canvas for a while after it is gone.
      if (own !== null) [own.width, own.height] = [0, 0];
    };
  }, []);
  return <canvas ref={canvas} />;
}
