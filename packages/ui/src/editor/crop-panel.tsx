import type { PagesState } from '../pages.ts';
import type { Box } from '../placement.ts';
import { seenPage } from '../turned.ts';
import { cropSeen, type CropPages } from './crop-state.ts';

interface Props {
  readonly state: CropPages;
  readonly pages: PagesState;
  /** By its number. */
  readonly page: number;
}

/** What is cropped off a page that is shown the way it is turned. The box itself is set in "organise/crop-view.tsx". */
export function CroppedOff({ state, pages, page }: Props) {
  const seen = seenPage(pages, page);
  const kept = seen && cropSeen(state, page, seen.by);
  return kept === undefined ? null : <Cover kept={kept} />;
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
