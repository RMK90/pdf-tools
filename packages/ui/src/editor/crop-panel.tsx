import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import { CropBox } from '../box-frame.tsx';
import { boxOf, shareOf } from '../crop.ts';
import { RangeField } from '../page-grid.tsx';
import type { PagesState } from '../pages.ts';
import type { Box } from '../placement.ts';
import { useLanguage } from '../text.tsx';
import { seenPage } from '../turned.ts';
import type { Says } from './add-pages.tsx';
import { chosenOf, type ChosenPages, rangeOf } from './chosen-pages.ts';
import { cropSeen, cropTo, settleCrops, WHOLE, type CropPages } from './crop-state.ts';

/** A press that moves less than this, in points, was not meant as a drawing. */
const SMALLEST = 8;

export interface CropProps {
  readonly state: CropPages;
  readonly onChange: (by: (before: CropPages) => CropPages) => void;
}

interface Props extends CropProps {
  readonly pages: PagesState;
  /** The page that is open, by its number. */
  readonly page: number;
  readonly says: Says;
  readonly isOpen: boolean;
  readonly chosen: ChosenPages;
  readonly onChosen: (text: string) => void;
  /** Tells people who cannot see it. */
  readonly say: (text: string) => void;
}

/**
 * Cropping in the tab "Pages": a box on the open page, which counts at once, and buttons that give the same box to
 * other pages. While it is closed, every page is shown as it will be (docs/tools/edit-pdf-finish.md, "Cropping").
 */
export function useCropPanel({
  state,
  onChange,
  pages,
  page,
  says,
  isOpen,
  chosen,
  onChosen,
  say,
}: Props) {
  const { t } = useLanguage();
  const id = useId();
  const seen = seenPage(pages, page);
  const share = (seen && cropSeen(state, page, seen.by)) ?? WHOLE;
  const { items } = pages;
  const some = chosenOf(chosen, items);
  const range = rangeOf(chosen, items);
  const isReady = some.length > 0 && range.rangeError === undefined;
  const give = (to: readonly number[], box: Box) => {
    onChange((before) =>
      cropTo(
        settleCrops(before),
        items.filter((item) => to.includes(item.page)),
        box,
      ),
    );
    say(box === WHOLE ? says('cropWhole') : says('cropDone', { count: to.length }));
  };
  const still = (at: number): ComponentChildren => {
    const own = seenPage(pages, at);
    const kept = own && cropSeen(state, at, own.by);
    return kept && <Cover kept={kept} />;
  };
  const action = (name: string, label: string, isEnabled: boolean, onPress: () => void) => (
    <button
      type="button"
      class="button"
      data-kind="plain"
      data-action={name}
      aria-disabled={!isEnabled}
      onClick={() => {
        if (isEnabled) onPress();
      }}
    >
      {label}
    </button>
  );
  const isCropped = state.crops.has(page);
  return {
    still,
    over:
      isOpen && seen !== undefined ? (
        <CropBox
          area={seen}
          least={SMALLEST}
          box={boxOf(share, seen)}
          label={t('cropImage.box')}
          describedBy={`${id}-keys`}
          onBox={(box) => {
            onChange((before) =>
              cropTo(before, [{ page, rotation: seen.by }], shareOf(box, seen), 'pull'),
            );
          }}
          onEnd={() => {
            onChange(settleCrops);
          }}
        />
      ) : (
        still(page)
      ),
    panel: isOpen && (
      <div class="page-panel">
        <p class="page-panel-line">{says('cropHow')}</p>
        <p id={`${id}-keys`} hidden>
          {t('crop.draw')}
        </p>
        {action('crop-none', says('cropNone'), isCropped, () => {
          give([page], WHOLE);
        })}
        {items.length > 1 && (
          <>
            {action('crop-all', t('crop.useOnAll'), state.crops.size > 0, () => {
              give(
                items.map((item) => item.page),
                share,
              );
            })}
            <RangeField range={range} count={items.length} onText={onChosen} />
            {action('crop-chosen', says('cropChosen'), isReady, () => {
              give(some, share);
            })}
          </>
        )}
      </div>
    ),
    /** For the small pages, which are turned whole. */
    cover: (at: number): ComponentChildren => {
      const kept = state.crops.get(at);
      return kept && <Cover kept={kept} />;
    },
  };
}

/** Over what is cropped off a page, so that the page is seen as it will be. */
export function Cover({ kept: { x, y, width, height } }: { readonly kept: Box }) {
  // It reaches over the edge of the page by a pixel, where the paper would shine through.
  const at = (share: number) => `calc(1px + ${String(share)} * (100% - 2px))`;
  const [left, top, right, bottom] = [at(x), at(y), at(x + width), at(y + height)];
  const hole = [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
    [left, top],
  ].map((corner) => corner.join(' '));
  const around = ['0 0', '100% 0', '100% 100%', '0 100%', '0 0'];
  return (
    <div
      class="crop-cover"
      data-cropped={[x, y, width, height].join(' ')}
      style={{ clipPath: `polygon(evenodd, ${[...around, ...hole].join(', ')})` }}
    />
  );
}
