import type { RemoteEngine } from './remote.ts';
import type { ThumbnailClient } from './thumbnail-service.ts';

export {
  EngineError,
  type CompressedFile,
  type CompressPreset,
  type CompressSettings,
  type DocumentId,
  type DrawnStamp,
  type FileText,
  type EngineErrorCode,
  type FlattenSettings,
  type Forbidden,
  type FormField,
  type FormInfo,
  type FormValues,
  type MergeOptions,
  type SaveOptions,
  type OnProgress,
  type PagePick,
  type PageSize,
  type PictureFormat,
  type PictureLayout,
  type PicturePixels,
  type RenderedPage,
  type SizedFile,
  type SizeSettings,
  type RemoteContent,
  type RepairedFile,
  type Comparison,
  type Difference,
  type PagePair,
  type Elsewhere,
  type Mark as RedactMark,
  type RedactColour,
  type Redacted,
  type ShareBox,
  type PageAnnotation,
  type StampName,
  type StampPlace,
  type Stroke,
  type FontSet,
  type LineFontSet,
  type TextStyle,
  type UnlockedFile,
} from './engine.ts';
export { LADDER, PRESETS, RASTER_LADDER } from './compress/presets.ts';
export { placePicture } from './pictures/layout.ts';
export { directionOf } from './text/wrap.ts';
export {
  areaOf,
  boxWay,
  FILL_OPACITY,
  FILLS,
  HIGHLIGHTS,
  LINES,
  lineWays,
  MAX_LINE,
  NOTE_LINE,
  NOTE_SIZE,
  noteWays,
  ovalWay,
  tipReach,
  wordLine,
  type Fill,
  type LineName,
  type Way,
  type WordArea,
  type WordMark,
} from './annotate/shapes.ts';
export type {
  FileMark,
  FileMarkChange,
  FileMarkKind,
  FileMarkOnPage,
  FileMarkPicture,
  FileMarksFrom,
  FileWords,
} from './annotate/in-file/report.ts';
export { MARK_SIZE, markContent, marks, type Mark } from './stamp/marks.ts';
export type { RemoteEngine } from './remote.ts';
export type { ThumbnailClient } from './thumbnail-service.ts';
export type { WantedPage } from './thumbnails.ts';
export {
  checkDocx,
  readPagesOf,
  writeDocx,
  type PageDifference,
  type PageToCheck,
} from './docx/index.ts';
export type { WordFile, WordLook, WordPages } from './docx/report.ts';
export { readXlsx, shownNumber } from './xlsx/read/workbook.ts';
export type { ExcelFile, ExcelLook, ExcelPages, ExcelWish } from './xlsx/report.ts';

export interface EngineSession {
  readonly engine: RemoteEngine;
  /** Thumbnails, drawn by the same worker between the calls of the engine. */
  readonly thumbnails: ThumbnailClient;
  /** Stops the worker. This is the only way to give its memory back to the browser. */
  end(): void;
}
export type { PageCrop, SeenBox } from './crop.ts';
export type { PageTurn } from './turn.ts';
export type { Left, Promised, Trace } from './look-again/index.ts';
export type { OutlineEntry, PageGoal, PageLink, PageToRead, TextsFrom } from './reader/index.ts';
export type { SizedParts } from './parts-by-size.ts';
export type { DocumentProperties } from './properties.ts';
export {
  placedWords,
  readPage,
  textOf as textOfPage,
  textOfBlock,
  type Box,
  type PageText as WordsOfPage,
  type PlacedWord,
  type Block,
  type Borders,
  type Cell,
  type DocumentBlocks,
  type PageLayout,
  type Run,
  type TextLayout,
} from '@pdf-tools/reading';
export type { ArabicExample, ArabicReport, RepairedArabic } from './repair-arabic/report.ts';
export type {
  LineChange,
  LineFonts,
  LinePicture,
  LineRefusal,
  LinePreview,
  LineTry,
  LooksAtLines,
  PromisedPage,
  DrawnCopy,
  TextLine,
  TextLines,
  WordsLeft,
} from './lines/report.ts';
export type { TextLayer, TextState } from './text-layer/report.ts';
export type { RecognisedText } from '@pdf-tools/reading';
export {
  isPageText,
  things,
  type CleanCopy,
  type Finding,
  type Inspected,
  type InspectedPages,
  type PageText,
  type Removed,
  type Thing,
} from './inspect/things.ts';
