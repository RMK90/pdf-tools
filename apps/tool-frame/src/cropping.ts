import type { DocumentId, OnProgress, PageCrop, RemoteEngine, SeenBox } from '@pdf-tools/pdf-core';
import {
  cropPlan,
  keptPages,
  marginsOf,
  noCrop,
  type CropReport,
  type PageShape,
  type PagesState,
} from '@pdf-tools/ui';
import type { Task } from './workspace.ts';

const POINTS_PER_MM = 72 / 25.4;

/** Content with some space around it, inside the page. Empty pages stay as they are. */
export function withSpace(
  content: SeenBox | undefined,
  { width, height }: PageShape,
  millimetres: number,
): SeenBox | undefined {
  if (content === undefined) return undefined;
  const space = millimetres * POINTS_PER_MM;
  const [x, y, wide, high] = content;
  const [left, top] = [Math.max(0, x - space), Math.max(0, y - space)];
  const [right, bottom] = [Math.min(width, x + wide + space), Math.min(height, y + high + space)];
  return [left, top, right - left, bottom - top];
}

/** What each chosen page will show, and which of them stay as they are. */
export async function planCrops(
  engine: RemoteEngine,
  id: DocumentId,
  { options, input: { cropping = noCrop } }: Pick<Task, 'options' | 'input'>,
  pages: PagesState,
  onProgress?: OnProgress,
): Promise<{ readonly crops: readonly PageCrop[]; readonly report: CropReport }> {
  const chosen = keptPages(pages, 'some').map(({ page }) => page);
  const said = (
    crops: readonly PageCrop[],
    left: Partial<Pick<CropReport, 'nothingLeft' | 'empty'>>,
  ) => ({
    crops,
    report: {
      type: 'crop' as const,
      cropped: crops.map(({ page }) => page),
      nothingLeft: [],
      empty: [],
      ...left,
    },
  });
  if (cropping.how !== 'trim') {
    const { crops, nothingLeft } = cropPlan(cropping, marginsOf(options), pages.shapes, chosen);
    return said(crops, { nothingLeft });
  }
  const found = await engine.contentBoxes(id, chosen, onProgress);
  const crops = chosen.flatMap((page, at) => {
    const shape = pages.shapes[page];
    const box = shape && withSpace(found[at], shape, Number(options['space']));
    return box === undefined ? [] : [{ page, box }];
  });
  return said(crops, { empty: chosen.filter((_, at) => found[at] === undefined) });
}
