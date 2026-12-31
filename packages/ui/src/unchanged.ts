import type { ToolRunner } from '@pdf-tools/tools';
import type { FileEntry, OptionValues, PictureFormat, ToolState } from './model.ts';
import type { PagesState } from './pages.ts';
import { cropTarget } from './picture-crop.ts';
import type { Box } from './placement.ts';
import { resizeOf } from './resize-plan.ts';

/** Why the result would be the file again. */
export type UnchangedProblem =
  | 'rotate.needsOne'
  | 'reorder.needsOne'
  | 'picture.needsBox'
  | 'picture.needsSize'
  | 'picture.needsFormat';

const formatOf = ({ state }: FileEntry) => (state.type === 'ready' ? state.format : undefined);

/** For the choice to begin with: what opens everywhere, or PNG when all files are that already. */
export function suggestedFormat(files: readonly FileEntry[]): PictureFormat {
  return files.length > 0 && files.every((file) => formatOf(file) === 'jpg') ? 'png' : 'jpg';
}

/** What to do first, for as long as the options and the pages leave everything as it is. */
export function unchangedProblem(
  run: Pick<ToolRunner, 'operation'>,
  { files, pages }: Pick<ToolState, 'files' | 'pages'>,
  options: OptionValues,
  /** What is left of the picture, in its pixels. */
  box: Box | undefined,
): UnchangedProblem | undefined {
  const [first] = files;
  const pixels = first?.state.type === 'ready' ? first.state.pixels : undefined;
  switch (run.operation) {
    case 'rotate':
      return pages === undefined || isTurned(pages) ? undefined : 'rotate.needsOne';
    case 'reorder':
      return pages === undefined || isTurned(pages) || isRearranged(pages)
        ? undefined
        : 'reorder.needsOne';
    case 'crop-image': {
      if (first === undefined || pixels === undefined || box === undefined) return undefined;
      const { isRound, size } = cropTarget(options);
      const isWhole = box.width === pixels.width && box.height === pixels.height;
      const isSame = options['format'] === 'same' || options['format'] === formatOf(first);
      return isWhole && isSame && !isRound && size === undefined ? 'picture.needsBox' : undefined;
    }
    case 'resize-image':
      if (pixels === undefined || Number(options['kilobytes']) > 0) return undefined;
      return resizeOf(options, pixels).type === 'keep' ? 'picture.needsSize' : undefined;
    case 'convert-image':
      return files.length > 0 && files.every((file) => formatOf(file) === options['format'])
        ? 'picture.needsFormat'
        : undefined;
    default:
      return undefined;
  }
}

export const isTurned = ({ items }: PagesState): boolean =>
  items.some(({ rotation }) => rotation !== 0);
/** Whether the pages are no longer as in the file, apart from turns. */
export const isRearranged = ({ items, shapes }: PagesState): boolean =>
  items.length !== shapes.length ||
  items.some(({ page, removed }, position) => page !== position || removed === true);
