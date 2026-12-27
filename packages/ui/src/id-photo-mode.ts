import type { ComponentType } from 'preact';
import type { PhotoStart, PhotoState, PhotoWork } from './id-photo-plan.ts';
import type { PictureReport, PixelSize } from './model.ts';
import type { Box } from './placement.ts';
import type { SheetPaper } from './print-sheet-plan.ts';

export interface PhotoStageProps {
  readonly file: File;
  readonly pixels: PixelSize;
  readonly box: Box;
  readonly onBox: (box: Box) => void;
  readonly isMoved: boolean;
  readonly state: PhotoState;
  readonly onState: (state: PhotoState) => void;
}

export interface PhotoResultProps {
  readonly state: PhotoState;
  readonly report: PictureReport;
  /** Of the result. */
  readonly bytes: number;
}

export type SheetType = 'jpg' | 'pdf';
export interface MadeSheet {
  readonly name: string;
  readonly blob: Blob;
}
export type MakeSheet = (
  photo: { readonly width: number; readonly height: number },
  paper: SheetPaper,
  type: SheetType,
) => Promise<MadeSheet>;

/**
 * Cropping a photo for a document or a form (docs/tools/id-photos.md). Loaded apart, by its own pages
 * alone, so the tool knows only its shape.
 */
export interface IdPhotoMode {
  readonly begin: PhotoState;
  readonly work: (state: PhotoState) => PhotoWork;
  readonly Stage: ComponentType<PhotoStageProps>;
  readonly Result: ComponentType<PhotoResultProps>;
  /** What a link on the page around the frame asks for. Returns a function that stops it. */
  readonly onAsked: (listener: (start: PhotoStart) => void) => () => void;
  readonly choose: (state: PhotoState, start: PhotoStart) => PhotoState;
}
