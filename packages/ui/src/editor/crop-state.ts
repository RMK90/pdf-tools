import type { HistoryEdit } from '../history-tools.tsx';
import type { PageItem, Rotation } from '../pages.ts';
import type { Box } from '../placement.ts';
import type { PageCropInput, WorkInput } from '../model.ts';
import { turnBetween, turnBox } from '../turned.ts';

/** By the number of a page: the share of it that stays, on the page as it is in the file, not turned. */
type Crops = ReadonlyMap<number, Box>;

/** The pages at one end of a step, and the page that was open when it was made. */
interface CropStep {
  readonly page: number;
  readonly crops: Crops;
}

/** Cropped pages, as a part of the editor (docs/tools/edit-pdf-finish.md, "Cropping"). */
export interface CropPages {
  /** Pages that are not cropped are not in it. */
  readonly crops: Crops;
  readonly past: readonly CropStep[];
  readonly future: readonly CropStep[];
  /** One pull at the box is one step. */
  readonly group: string | undefined;
  readonly page: number;
}

export const noCrops: CropPages = {
  ...{ crops: new Map(), past: [], future: [] },
  ...{ group: undefined, page: 0 },
};

const MAX_STEPS = 100;
/** In shares, the page itself has these sides, however it is turned. */
const UNIT = { width: 1, height: 1 };
export const WHOLE: Box = { x: 0, y: 0, width: 1, height: 1 };
/** Less than this is no edge that anybody has drawn. */
const ALMOST = 0.9999;

/** What stays of a page as it is seen now, turned by so much. Undefined if all of it does. */
export function cropSeen({ crops }: CropPages, page: number, by: Rotation): Box | undefined {
  const crop = crops.get(page);
  return crop && turnBox(crop, by, UNIT);
}

/** One box for these pages, as it is seen on each of them now. */
export function cropTo(
  state: CropPages,
  pages: readonly PageItem[],
  seen: Box,
  group?: string,
): CropPages {
  const crops = new Map(state.crops);
  for (const { page, rotation } of pages) {
    if (seen.width >= ALMOST && seen.height >= ALMOST) crops.delete(page);
    else crops.set(page, turnBox(seen, turnBetween(rotation, 0), UNIT));
  }
  if (isSame(crops, state.crops)) return state;
  // The step began with the first movement, and goes back to where the box was before it.
  if (group !== undefined && group === state.group) return { ...state, crops, future: [] };
  const past = [...state.past, { page: state.page, crops: state.crops }].slice(-MAX_STEPS);
  return { ...state, crops, past, future: [], group };
}

/** Whatever is pulled next is another step. */
export const settleCrops = (state: CropPages): CropPages =>
  state.group === undefined ? state : { ...state, group: undefined };

export function undoCrops(state: CropPages, way: HistoryEdit['type']): CropPages {
  const [from, to] = way === 'undo' ? (['past', 'future'] as const) : (['future', 'past'] as const);
  const step = state[from].at(-1);
  if (step === undefined) return state;
  return {
    ...state,
    ...step,
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], { page: step.page, crops: state.crops }],
    group: undefined,
  };
}

export const cropsInput = ({ crops }: CropPages): Pick<WorkInput, 'crops'> =>
  crops.size === 0
    ? {}
    : { crops: [...crops].map(([page, share]): PageCropInput => ({ page, share })) };

const isSame = (one: Crops, other: Crops) =>
  one.size === other.size &&
  [...one].every(([page, box]) => {
    const was = other.get(page);
    return (
      was !== undefined &&
      (['x', 'y', 'width', 'height'] as const).every((side) => was[side] === box[side])
    );
  });
