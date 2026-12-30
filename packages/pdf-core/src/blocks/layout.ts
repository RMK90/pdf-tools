import { layoutReader } from '@pdf-tools/reading';
import { asDrawn } from './as-drawn.ts';
import { DrawingStore } from './drawings.ts';
import { FontStore } from './fonts.ts';

/**
 * For "layout" in the options of "documentBlocks": what reads how a document looks. Only who imports this has
 * the code for it, so that builds without the layout stay as small as they were.
 */
export const keepsLayout = {
  reader: layoutReader,
  fontStore: (): FontStore => new FontStore(),
  asDrawn,
  drawingStore: (...given: ConstructorParameters<typeof DrawingStore>): DrawingStore =>
    new DrawingStore(...given),
};
export type KeepsLayout = typeof keepsLayout;
