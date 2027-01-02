import type { Kin } from './ink-colours.ts';
import type { StampInput } from './model.ts';
import type { Box } from './placement.ts';
import { placeInFile, type OnPage } from './turned.ts';

/** Something that was drawn, typed or chosen, and can go on any number of pages. */
export interface Made extends Kin {
  readonly kind: 'signature' | 'date';
  readonly size: readonly [width: number, height: number];
}

export interface Placement extends OnPage {
  readonly key: number;
  readonly made: number;
  readonly page: number;
  /** On the page as it was turned when this was put there. */
  readonly box: Box;
}

export interface SignState {
  /** Lives as long as the page is open, and is stored nowhere. */
  readonly made: readonly Made[];
  readonly placed: readonly Placement[];
  readonly page: number;
  /** Something was put into its place. */
  readonly hasMoved: boolean;
  /** What was placed before, for the editor, which can undo. They hold places, never a signature. */
  readonly past: readonly (readonly Placement[])[];
  readonly future: readonly (readonly Placement[])[];
  /** Changes of one group are one step, such as a drag. */
  readonly group: string | undefined;
}

export const emptySigning: SignState = {
  ...{ made: [], placed: [], page: 0, hasMoved: false },
  ...{ past: [], future: [], group: undefined },
};

const MAX_STEPS = 100;

export function changePlaced(
  state: SignState,
  placed: readonly Placement[],
  group?: string,
): SignState {
  const isSame = group !== undefined && group === state.group;
  const past = isSame ? state.past : [...state.past, state.placed].slice(-MAX_STEPS);
  return { ...state, placed, past, future: [], group };
}

/** What was made stays at hand, to be placed again. */
export function undoSigning(state: SignState, way: 'undo' | 'redo'): SignState {
  const [from, to] = way === 'undo' ? (['past', 'future'] as const) : (['future', 'past'] as const);
  const placed = state[from].at(-1);
  if (placed === undefined) return state;
  const [old, now] = [new Set(state.placed), new Set(placed)];
  const changed = placed.find((one) => !old.has(one)) ?? state.placed.find((one) => !now.has(one));
  return {
    ...state,
    placed,
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], state.placed],
    group: undefined,
    page: changed?.page ?? state.page,
  };
}

/** What the work needs: each thing once, and all its places. */
export function signingInput({ made, placed }: SignState): StampInput {
  const used = made.filter(({ id }) => placed.some((one) => one.made === id));
  return {
    contents: used.map(({ content }) => content),
    places: placed.map(({ made: id, page, box, on }) => ({
      content: used.findIndex((one) => one.id === id),
      page,
      ...placeInFile(on === undefined ? {} : { on }, box),
      size: [box.width, box.height] as const,
    })),
  };
}
