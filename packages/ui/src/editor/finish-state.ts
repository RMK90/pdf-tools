import type { Thing } from '@pdf-tools/pdf-core';
import type { FinishInput } from '../model.ts';
import { isSaved } from './draw/drawn.ts';
import type { PartStates } from './parts.ts';

/**
 * What becomes of the finished file, chosen under "More options" at the save (docs/tools/edit-pdf-finish.md). It
 * goes with the file, so that the next save begins with it. The password itself is never here.
 */
export interface FinishState extends Pick<FinishInput, 'size' | 'email' | 'megabytes' | 'hidden'> {
  readonly isLocked: boolean;
  /** Undefined until somebody chooses. Until then it follows from what was drawn. */
  readonly keepsNotes: boolean | undefined;
  /** Kinds that could not be left out without a change of the pages, and that somebody keeps. */
  readonly kept: readonly Thing[];
}

export const beginFinish: FinishState = {
  ...{ isLocked: false, size: 'same', email: 'mb25', megabytes: 15 },
  ...{ hidden: false, keepsNotes: undefined, kept: [] },
};

/** How many things were chosen. */
export const countOf = ({ isLocked, size, hidden }: FinishState): number =>
  [isLocked, size !== 'same', hidden].filter(Boolean).length;

/** Whether there is anything on the pages that leaving out comments would take away again. */
export const hasMarks = ({ draw, mark }: PartStates): boolean =>
  draw.items.some(isSaved) ||
  mark.added.length > 0 ||
  mark.changed.some(({ isRemoved }) => isRemoved !== true);

export const keepsNotes = ({ keepsNotes: chosen }: FinishState, parts: PartStates): boolean =>
  chosen ?? hasMarks(parts);

export function finishInput(finish: FinishState, parts: PartStates): FinishInput | undefined {
  const { size, email, megabytes, hidden, kept } = finish;
  if (size === 'same' && !hidden) return undefined;
  const notes: readonly Thing[] = keepsNotes(finish, parts) ? ['comments'] : [];
  return { size, email, megabytes, hidden, keep: hidden ? [...new Set([...notes, ...kept])] : [] };
}
