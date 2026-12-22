import type { DocumentId, OnProgress, PageCrop, RemoteEngine, SeenBox } from '@pdf-tools/pdf-core';
import {
  keptPages,
  marginBox,
  marginsOf,
  type OptionValues,
  type PageShape,
  type PagesState,
} from '@pdf-tools/ui';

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

/** What each chosen page will show. */
export async function planCrops(
  engine: RemoteEngine,
  id: DocumentId,
  options: OptionValues,
  pages: PagesState,
  onProgress?: OnProgress,
): Promise<PageCrop[]> {
  const chosen = keptPages(pages, 'some').map(({ page }) => page);
  const isTrim = options['how'] === 'trim';
  const found = isTrim ? await engine.contentBoxes(id, chosen, onProgress) : [];
  return chosen.flatMap((page, at) => {
    const shape = pages.shapes[page];
    if (shape === undefined) return [];
    const box = isTrim
      ? withSpace(found[at], shape, Number(options['space']))
      : marginBox(shape, marginsOf(options));
    return box === undefined ? [] : [{ page, box }];
  });
}
