import type * as mupdf from 'mupdf';
import { EngineError } from './engine.ts';
import { pageFrame } from './page-frame.ts';

export interface PageTurn {
  /** Counted from 0. */
  readonly page: number;
  /** Clockwise, a multiple of 90, added to the rotation the page has. */
  readonly by: number;
}

/** Turns pages where they are. Nothing else in the file changes, and nothing is drawn again. */
export function turnPages(document: mupdf.PDFDocument, turns: readonly PageTurn[]): void {
  for (const { page, by } of turns) {
    if (by % 90 !== 0) throw new EngineError('engine-failure');
    const object = document.findPage(page);
    object.put('Rotate', (((pageFrame(object).rotation + by) % 360) + 360) % 360);
  }
}
