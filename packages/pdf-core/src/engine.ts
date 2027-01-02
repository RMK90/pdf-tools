import type { PageCrop, SeenBox } from './crop.ts';
import type { PageTurn } from './turn.ts';
import type { CleanCopy, Inspected, InspectedPages, Thing } from './inspect/things.ts';
import type { Left, Promised } from './look-again/index.ts';
import type { DocumentProperties } from './properties.ts';
import type { DocumentBlocks } from '@pdf-tools/reading';
import type { ArabicReport, RepairedArabic } from './repair-arabic/report.ts';
import type { TextLayer, TextState } from './text-layer/report.ts';
import type {
  LineChange,
  LinePicture,
  LineTry,
  LooksAtLines,
  PromisedPage,
  DrawnCopy,
  TextLines,
} from './lines/report.ts';
import type { ErrorCode } from '@pdf-tools/frame-protocol';
import type { WordFile, WordLook } from './docx/report.ts';
import type { ExcelFile, ExcelLook, ExcelWish } from './xlsx/report.ts';
import type { Forbidden } from './protection.ts';
import type { SizedParts } from './parts-by-size.ts';
import type { PictureLayout, PicturePixels } from './pictures/index.ts';
import type { FlattenSettings, FormInfo, FormValues } from './forms/index.ts';
import type { PageAnnotation } from './annotate/index.ts';
import type {
  FileMarkChange,
  FileMarkOnPage,
  FileMarkPicture,
  FileMarksFrom,
  MarkTrace,
} from './annotate/in-file/report.ts';
import type { StampContent, StampPlace } from './stamp/index.ts';
import type { FontSet } from './text/font-set.ts';
import type { LineFontSet } from './text/line-font-set.ts';
import type { ReaderCalls } from './reader/index.ts';
import type { TextStyle } from './text/shape.ts';
import type { Letter, RecognisedPage, RecognisedText } from '@pdf-tools/reading';
import type { CompressSettings, SizeSettings } from './compress/presets.ts';

export type { Forbidden } from './protection.ts';
export type { SizedParts } from './parts-by-size.ts';
export type { FlattenSettings, FormField, FormInfo, FormValues } from './forms/index.ts';
export type { PageAnnotation, StampName } from './annotate/index.ts';
export type { Stroke, StampContent, StampPlace } from './stamp/index.ts';
export type { FontSet } from './text/font-set.ts';
export type { LineFontSet } from './text/line-font-set.ts';
export type { TextStyle } from './text/shape.ts';
export type { PictureLayout, PicturePixels } from './pictures/index.ts';
export type { CompressPreset, CompressSettings, SizeSettings } from './compress/presets.ts';

/** Random access to the bytes of a file, so that large files need not be held in memory. */
export interface ByteSource {
  readonly size: number;
  /** May return fewer bytes than asked for. Returns none only at the end of the file. */
  read(position: number, length: number): Uint8Array;
}

/** A file made to fit a size, or the smallest the engine could make. */
export interface CompressedFile {
  readonly file: Blob;
  readonly unchanged: boolean;
  /** The first page of the result, when asked for. */
  readonly preview?: RenderedPage | undefined;
}

export interface SizedFile extends CompressedFile {
  readonly reached: boolean;
  readonly rasterised: boolean;
  /** The fewest pixels per inch that a scan of a whole page was brought down to, if any was. */
  readonly scanDpi?: number | undefined;
  readonly passes: number;
}

export interface UnlockedFile {
  readonly file: Blob;
  /** What protected it: a password for opening, or only limits on what may be done. */
  readonly had: 'password' | 'limits' | 'nothing';
}

/** What was found on the pages of a damaged file. Pages are counted from 0. */
export interface RepairFindings {
  readonly pages: number;
  /** Pages that had content, and came back without any. */
  readonly empty: readonly number[];
  /** Pages with a picture that cannot be read. */
  readonly damagedPictures: readonly number[];
}

/** What came of repairing a file (docs/tools/repair.md). */
export type RepairedFile =
  /** No damage was found, so there is nothing to hand over. */
  | { readonly outcome: 'sound' }
  | (RepairFindings & {
      /** "whole" only if every page the file lists is back, with all that can be checked. */
      readonly outcome: 'whole' | 'partly';
      readonly file: Blob;
      /** The list of pages was lost: some may be missing, and the order may be wrong. */
      readonly isOrderUnsure: boolean;
    })
  | { readonly outcome: 'nothing'; readonly reason: 'end-missing' | 'unreadable' };

/** The text of a file, page by page, in the order in which it is read. */
export interface FileText {
  readonly pages: readonly string[];
  /** Letters that the file draws without saying which they are. */
  readonly unreadable: number;
}

/** Refers to a document held by the engine. */
export type DocumentId = number;

/** A place on a page, in shares of its width and height, from the top left corner. */
export type ShareBox = Readonly<Record<'x' | 'y' | 'width' | 'height', number>>;

/** A box that was drawn on a page, counted from 0, to take out what is under it. */
export interface Mark {
  readonly page: number;
  readonly box: ShareBox;
}
export type RedactColour = 'black' | 'white';

/** Words that were taken out and are still in another place. */
export interface Elsewhere {
  readonly page: number;
  /** Empty when only a note or link holds them, which the page does not show. */
  readonly text: string;
  /** One for each line. */
  readonly boxes: readonly ShareBox[];
}

export type Redacted =
  | {
      readonly outcome: 'done';
      readonly file: Blob;
      /** The marked pages, counted from 0. */
      readonly pages: readonly number[];
      /** Where the words still are, the rarest first. Not all of them, "total" counts all. */
      readonly elsewhere: readonly Elsewhere[];
      readonly total: number;
      /** Other pages that show a picture of which something was cut. */
      readonly pictures: readonly number[];
      readonly wasSigned: boolean;
    }
  /** "left": something under a mark could not be taken out. "changed": something else changed too. */
  | { readonly outcome: 'refused'; readonly reason: 'left' | 'changed' };

/** What two versions of a document do not share (docs/tools/compare.md). */
export interface Comparison {
  /** Those with differences, or the first one if there are none. */
  readonly pairs: readonly PagePair[];
  /** Of all differences. Only the first ones are listed. */
  readonly total: number;
  /** Pages of each file that have no text, counted from 0. */
  readonly textless: readonly [readonly number[], readonly number[]];
}

export interface PagePair {
  /** Counted from 0. A page that was put in or taken out is alone. */
  readonly pages: readonly [before: number | undefined, after: number | undefined];
  readonly differences: readonly Difference[];
}

export interface Difference {
  /** "page" is a page with hardly a word in common, "picture" is what looks different besides text. */
  readonly kind: 'text' | 'picture' | 'page' | 'size' | 'page-added' | 'page-removed';
  /** The words, for "text". One is empty where words were put in or taken out. */
  readonly before: string;
  readonly after: string;
  readonly boxes: readonly [before: readonly ShareBox[], after: readonly ShareBox[]];
}

export interface RenderedPage {
  readonly width: number;
  readonly height: number;
  /** Opaque RGBA, ready for ImageData. */
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

/** RGBA with see-through parts. */
export interface DrawnStamp extends RenderedPage {
  /** Its own size, in points. */
  readonly size: PageSize;
}

/** What becomes of the bookmarks of merged files. */
export type MergeOptions =
  | { readonly outline: 'keep' }
  | { readonly outline: 'none' }
  /** One entry per file, with the bookmarks of that file below it. Needs a title for each. */
  | { readonly outline: 'nest'; readonly titles: readonly string[] };

/** One page of a new document: a page of an open one, turned clockwise by "rotation" degrees. */
export interface SaveOptions {
  /** The opened file whose protection the result takes. */
  readonly protectLike?: DocumentId;
  /** Packs what the engine wrote itself. For documents made here rather than opened. */
  readonly pack?: boolean;
}

/** How a page becomes a picture file. */
export interface PictureFormat {
  readonly format: 'png' | 'jpg';
  /** Dots per inch. */
  readonly dpi: number;
}

export interface PagePick {
  readonly document: DocumentId;
  /** Counted from 0. */
  readonly page: number;
  /** A multiple of 90, added to the rotation the page has. */
  readonly rotation?: number;
}

/** Width and height in points, as the page shows, after its own rotation. */
export type PageSize = readonly [width: number, height: number];

/** Gets the share of the work that is done, from 0 to 1. */
export type OnProgress = (share: number) => void;

/**
 * What tools may ask of a PDF engine (SPECS.md 6.1). Synchronous, because it runs inside a worker.
 * Tools use it through connectEngine and never import an engine directly.
 */
export interface Engine extends ReaderCalls {
  readonly open: (source: ByteSource, password?: string) => DocumentId;
  /** Opens a file that was made of an open one, and has its password if that needed one. */
  readonly openLike: (source: ByteSource, like: DocumentId) => DocumentId;
  /**
   * Opens what is left of a damaged file, for "repair" only. Fails without the password of a file
   * that has one, and for files that never were a PDF. Anything else opens, with no page at worst.
   */
  readonly openDamaged: (source: ByteSource, password?: string) => DocumentId;
  /** A sound copy of a file from "openDamaged", and what is missing in it. */
  readonly repair: (id: DocumentId, onProgress?: OnProgress) => RepairedFile;
  /**
   * Takes out what is under the marks, for good, and all that the file says besides its pages. The
   * result was opened and searched before it is handed over (docs/tools/redact.md).
   */
  readonly redact: (
    id: DocumentId,
    marks: readonly Mark[],
    settings: { readonly colour: RedactColour },
    onProgress?: OnProgress,
  ) => Redacted;
  /** What the file holds besides its pages. Quick, whatever the size (docs/tools/inspect.md). */
  readonly inspectFile: (id: DocumentId) => Inspected;
  /** Text that does not show, on pages from one on, for about this many milliseconds. */
  readonly inspectPages: (id: DocumentId, from: number, time: number) => InspectedPages;
  /** A copy without the things that were chosen. It was compared with the file, page by page. */
  readonly cleanCopy: (
    id: DocumentId,
    choices: readonly Thing[],
    onProgress?: OnProgress,
  ) => CleanCopy;
  /** What a repair of the Arabic text would do (docs/tools/repair-arabic.md). */
  readonly arabicReport: (id: DocumentId, onProgress?: OnProgress) => ArabicReport;
  /**
   * A copy whose fonts say which letters their signs are, where the fonts themselves know. It was
   * opened and checked before it is handed over.
   */
  readonly repairArabic: (id: DocumentId, onProgress?: OnProgress) => RepairedArabic;
  /** What each page has of its own, before text recognition (docs/tools/text-layer.md). */
  readonly textOnPages: (id: DocumentId, onProgress?: OnProgress) => readonly TextState[];
  /**
   * A copy with recognised text over its pages, unseen, to search and copy. Pages with text stay as they
   * are. It was opened, read and compared before it is handed over.
   */
  readonly addTextLayer: (
    id: DocumentId,
    recognised: RecognisedText,
    onProgress?: OnProgress,
  ) => TextLayer;
  /**
   * Headings, paragraphs, lists, tables and pictures of every page, and how they look if that is wanted
   * (docs/tools/pdf-to-blocks.md).
   */
  readonly documentBlocks: (
    id: DocumentId,
    keepsLayout?: boolean,
    onProgress?: OnProgress,
  ) => DocumentBlocks;
  /** What a Word file would not have, on the pages from one on, for about so many milliseconds. */
  readonly lookForWord: (id: DocumentId, from: number, time: number) => WordLook;
  /** Which of these pages no repair of Arabic makes readable. Changes nothing. */
  readonly stillUnreadable: (
    id: DocumentId,
    pages: readonly number[],
    onProgress?: OnProgress,
  ) => readonly number[];
  /**
   * A Word file with the text, tables and pictures, which was checked against the pages. Those that were
   * read from their pictures come with that text.
   */
  readonly toWord: (
    id: DocumentId,
    recognised?: readonly RecognisedPage[],
    onProgress?: OnProgress,
  ) => Promise<WordFile>;
  /** The same with pages that look like those of the PDF. Only in builds that offer it. */
  readonly toWordWithLayout: (
    id: DocumentId,
    recognised?: readonly RecognisedPage[],
    onProgress?: OnProgress,
  ) => Promise<WordFile>;
  /** On which pages tables are, for about so many milliseconds. Each call goes on where the last ended. */
  readonly lookForTables: (id: DocumentId, time: number, onProgress?: OnProgress) => ExcelLook;
  /**
   * An Excel file with the tables, or with all lines, which was checked against the pages. Those that were
   * read from their pictures come with that text.
   */
  readonly toExcel: (
    id: DocumentId,
    wish: ExcelWish,
    recognised?: readonly RecognisedPage[],
    onProgress?: OnProgress,
  ) => Promise<ExcelFile>;
  /** Finds what is different between two versions of a document. */
  readonly compare: (before: DocumentId, after: DocumentId, onProgress?: OnProgress) => Comparison;
  /**
   * The same file once more, with copies of some of its pages after all others. Each has marks, links and fields of its
   * own, and shares the rest. All that can be done with an opened file can be done with it. Close it as well.
   */
  readonly openWithCopies: (id: DocumentId, pages: readonly number[]) => DocumentId;
  readonly pageCount: (id: DocumentId) => number;
  /** For every page, without drawing any. */
  readonly pageSizes: (id: DocumentId) => readonly PageSize[];
  /** The pages the top-level bookmarks lead to, in order of pages, each once. Counted from 0. */
  readonly outlinePages: (id: DocumentId) => readonly number[];
  /** Scale 1 is 72 dots per inch. "fit" is the longest side in pixels. */
  readonly renderPage: (
    id: DocumentId,
    index: number,
    scale: number | { readonly fit: number },
    /** Marks of the page that are left out, with their replies: they are drawn elsewhere, or are to go. */
    without?: readonly number[],
  ) => RenderedPage;
  /** A small picture of a page, as JPEG bytes. "fit" is the longest side in pixels. */
  readonly renderThumbnail: (id: DocumentId, index: number, fit: number) => Uint8Array;
  /** A page as a picture file. Fails as "too-large" above MAX_PICTURE_PIXELS. */
  readonly renderPicture: (id: DocumentId, index: number, format: PictureFormat) => Blob;
  /** A document without pages, for addPicture. */
  readonly newDocument: () => DocumentId;
  /** Adds a page with one picture. A JPEG goes in as it is, without what a camera wrote in it. */
  readonly addPicture: (
    id: DocumentId,
    picture: ByteSource | PicturePixels,
    layout: PictureLayout,
  ) => void;
  /** In the order the engine finds it, which is not always reading order for Arabic. */
  readonly extractText: (id: DocumentId, index: number) => string;
  /** The letters of a page as people read them, with their places, for packages/reading. */
  readonly letters: (id: DocumentId, index: number) => readonly Letter[];
  /**
   * Makes a new document from the given pages, in order (docs/tools/pages.md). Keeps bookmarks by
   * default. What belongs to pages left out is left out too.
   */
  readonly assemble: (
    pages: readonly PagePick[],
    options?: MergeOptions,
    onProgress?: OnProgress,
  ) => DocumentId;
  /**
   * One saved file per group of pages of a document, under its password rule (D-043). One call for
   * all of them: in WebKit every call to a worker takes 16 ms, whatever it does.
   */
  readonly assembleEach: (
    id: DocumentId,
    groups: readonly (readonly number[])[],
    onProgress?: OnProgress,
  ) => Blob[];
  /**
   * How to split a document so that no file that "assembleEach" makes of it is over a size. A page
   * that is over it alone gets a part of its own.
   */
  readonly partsBySize: (id: DocumentId, maxBytes: number, onProgress?: OnProgress) => SizedParts;
  /** Makes a new document from all pages of the given ones, in order. Keeps bookmarks by default. */
  readonly merge: (
    ids: readonly DocumentId[],
    options?: MergeOptions,
    onProgress?: OnProgress,
  ) => DocumentId;
  /**
   * Saves a document. With protectLike, it follows the password rule (D-043): protected with the
   * password of that opened file if it needed one, and with no password otherwise.
   */
  readonly save: (id: DocumentId, options?: SaveOptions) => Blob;
  /** A smaller copy of an opened file (docs/tools/compress.md). Never larger than the file. */
  readonly compress: (
    id: DocumentId,
    settings: CompressSettings,
    onProgress?: OnProgress,
  ) => CompressedFile;
  /** A copy of an opened file at or below a size, if the ladder of compression reaches it. */
  readonly compressToSize: (
    id: DocumentId,
    settings: SizeSettings,
    onProgress?: OnProgress,
  ) => SizedFile;
  /** A copy of an opened file that needs this password, with AES-256 (docs/tools/protection.md). */
  readonly protect: (
    id: DocumentId,
    lock: { readonly password: string; readonly forbid: Forbidden },
  ) => Blob;
  /** A copy of an opened file without password and limits. Without any, the file as it was. */
  readonly unlock: (id: DocumentId) => UnlockedFile;
  /** The fonts that "stamp" writes text with, as TrueType files. Needed once, before text. */
  readonly useFonts: (files: FontSet<ByteSource>) => void;
  /** More fonts that a changed line can be set in. Needed for that alone, and it also works without them. */
  readonly useLineFonts: (files: LineFontSet<ByteSource>) => void;
  /** How much room text takes, in points. Fails as "unsupported-text" without letters for it. */
  readonly measureText: (text: string, style: TextStyle) => PageSize;
  /** Content of a stamp by itself, see-through around it. "fit" is the longest side in pixels. */
  readonly drawStamp: (content: StampContent, fit: number) => DrawnStamp;
  /** The same as a PNG to keep, with "scale" pixels for each unit of its size. */
  readonly stampPicture: (content: StampContent, scale: number) => Blob;
  /**
   * Makes a copy of an opened file with text, pictures or strokes on its pages, as part of what
   * the pages show (docs/tools/stamps.md). Save it with "protectLike". A copy that "fillForm" or another
   * change has made is changed itself, and keeps its number.
   */
  readonly stamp: (
    id: DocumentId,
    contents: readonly StampContent[],
    places: readonly StampPlace[],
    onProgress?: OnProgress,
  ) => DocumentId;
  /**
   * The same with annotations, which lie over the page and can be changed in other programs: lines, boxes,
   * notes, and stamps with these contents (docs/tools/edit-pdf-draw.md).
   */
  readonly annotate: (
    id: DocumentId,
    contents: readonly StampContent[],
    annotations: readonly PageAnnotation[],
    onProgress?: OnProgress,
  ) => DocumentId;
  /** The fields of a form, page by page in the order of the file (docs/tools/forms.md). */
  readonly formFields: (id: DocumentId) => FormInfo;
  /** A copy with values in its form, which stay fields or become part of the pages. */
  readonly fillForm: (
    id: DocumentId,
    values: FormValues,
    options: { readonly flatten: boolean },
  ) => DocumentId;
  /** A copy whose form or comments are part of the pages. */
  readonly flatten: (id: DocumentId, settings: FlattenSettings) => DocumentId;
  /** A copy whose pages show only a part. What lies outside is hidden, not deleted. */
  readonly crop: (id: DocumentId, crops: readonly PageCrop[]) => DocumentId;
  /**
   * A copy with some pages turned, which keeps all the rest. A copy that another call has made here is turned
   * itself, so that no further one is open.
   */
  readonly turn: (id: DocumentId, turns: readonly PageTurn[]) => DocumentId;
  /** For each page the box around everything that is not paper. Undefined for empty pages. */
  readonly contentBoxes: (
    id: DocumentId,
    pages: readonly number[],
    onProgress?: OnProgress,
  ) => (SeenBox | undefined)[];
  /** The lines of a page, and which of them can be changed (docs/tools/edit-pdf-line.md). */
  readonly textLines: (id: DocumentId, page: number) => TextLines;
  /** The marks that a page has in the file, and what can be changed on each (docs/tools/edit-pdf-marks.md). */
  readonly marksOn: (id: DocumentId, page: number) => readonly FileMarkOnPage[];
  /** What the marks say, page by page from one on, for as long as "time" lasts, in milliseconds. */
  readonly marksFrom: (id: DocumentId, from: number, time: number) => FileMarksFrom;
  /** Marks of a page alone, as the saved file will show them but for their place. */
  readonly drawMarks: (
    id: DocumentId,
    page: number,
    changes: readonly FileMarkChange[],
    scale: number,
  ) => readonly FileMarkPicture[];
  /** A copy in which marks of the file are changed, or gone with all that hangs on them. */
  readonly changeMarks: (id: DocumentId, changes: readonly FileMarkChange[]) => DocumentId;
  /** What of the marks as they were must not be in the finished file any more. */
  readonly marksGone: (id: DocumentId, changes: readonly FileMarkChange[]) => readonly MarkTrace[];
  /** How many that stay in the file look just like each of those, or say the same. */
  readonly markTwins: (
    id: DocumentId,
    changes: readonly FileMarkChange[],
    traces: readonly MarkTrace[],
  ) => readonly number[];
  /** Whether a line can say something else, beside the other changes of its page. */
  readonly tryLine: (id: DocumentId, change: LineChange, others: readonly LineChange[]) => LineTry;
  /** The changed lines of a page as the saved file will show them. */
  readonly drawLines: (
    id: DocumentId,
    page: number,
    changes: readonly LineChange[],
    scale: number,
  ) => readonly LinePicture[];
  /**
   * A copy with other words in some lines. Each page was compared with the file: it looks the same but for
   * its lines.
   */
  readonly changeLines: (
    id: DocumentId,
    changes: readonly LineChange[],
    onProgress?: OnProgress,
  ) => DocumentId;
  /**
   * Opens a finished file and looks for its changed lines. "drawn" is the copy that it was made of, to compare
   * the two.
   */
  readonly lookAtLines: (
    id: DocumentId,
    finished: ByteSource,
    pages: readonly PromisedPage[],
    drawn?: DrawnCopy,
    onProgress?: OnProgress,
  ) => LooksAtLines;
  readonly properties: (id: DocumentId) => DocumentProperties;
  /** A copy that says something else about itself, or nothing at all. */
  readonly setProperties: (id: DocumentId, properties: DocumentProperties | 'remove') => DocumentId;
  /** A ZIP of the files, each under the name given, in order. */
  readonly archive: (files: readonly { name: string; source: ByteSource }[]) => Blob;
  /**
   * What is not as promised in files that were made of an open one, and that have its password. Reads
   * their bytes without the engine (docs/tools/look-again.md).
   */
  readonly lookAgain: (
    files: readonly { readonly source: ByteSource; readonly promised: Promised }[],
    like?: DocumentId,
  ) => Promise<readonly Left[]>;
  readonly close: (id: DocumentId) => void;
  readonly closeAll: () => void;
  /** Memory reserved by the engine. It only ever grows, so this is also its peak. */
  readonly memoryBytes: () => number;
}

export type RemoteContent =
  | Exclude<StampContent, { type: 'picture' }>
  | { readonly type: 'picture'; readonly picture: Blob | PicturePixels };

/** The engine as a worker offers it: files arrive as blobs. */
export type EngineCalls = Omit<
  Engine,
  | 'open'
  | 'openLike'
  | 'openDamaged'
  | 'archive'
  | 'addPicture'
  | 'useFonts'
  | 'useLineFonts'
  | 'stamp'
  | 'annotate'
  | 'drawStamp'
  | 'stampPicture'
  | 'letters'
  | 'lookAgain'
  | 'lookAtLines'
> & {
  /** The text of all pages in reading order (docs/tools/pdf-to-text.md). */
  readonly readText: (id: DocumentId, onProgress?: OnProgress) => FileText;
  readonly useFonts: (files: FontSet<Blob>) => void;
  readonly useLineFonts: (files: LineFontSet<Blob>) => void;
  readonly drawStamp: (content: RemoteContent, fit: number) => DrawnStamp;
  readonly stampPicture: (content: RemoteContent, scale: number) => Blob;
  readonly stamp: (
    id: DocumentId,
    contents: readonly RemoteContent[],
    places: readonly StampPlace[],
    onProgress?: OnProgress,
  ) => DocumentId;
  readonly annotate: (
    id: DocumentId,
    contents: readonly RemoteContent[],
    annotations: readonly PageAnnotation[],
    onProgress?: OnProgress,
  ) => DocumentId;
  readonly addPicture: (
    id: DocumentId,
    picture: Blob | PicturePixels,
    layout: PictureLayout,
  ) => void;
  readonly open: (file: Blob, password?: string) => DocumentId;
  readonly openLike: (file: Blob, like: DocumentId) => DocumentId;
  readonly openDamaged: (file: Blob, password?: string) => DocumentId;
  readonly archive: (files: readonly { name: string; file: Blob }[]) => Blob;
  readonly lookAgain: (
    files: readonly { readonly file: Blob; readonly promised: Promised }[],
    like?: DocumentId,
  ) => Promise<readonly Left[]>;
  readonly lookAtLines: (
    id: DocumentId,
    finished: Blob,
    pages: readonly PromisedPage[],
    drawn?: DrawnCopy,
    onProgress?: OnProgress,
  ) => LooksAtLines;
};

/**
 * "unsupported-text", "unwritable-format" and "still-there" say something about what a person typed or
 * chose, or what a file holds, so they never leave the frame. "still-there": a result kept something that
 * the tool promised to take out. "not-loaded": a file of the tool itself did not arrive.
 */
export type EngineErrorCode =
  ErrorCode | 'unsupported-text' | 'unwritable-format' | 'still-there' | 'not-loaded';

/** Carries only a code. Engine messages can quote the document, so they stop here. */
export class EngineError extends Error {
  readonly code: EngineErrorCode;

  constructor(code: EngineErrorCode) {
    super(code);
    this.name = 'EngineError';
    this.code = code;
  }
}

export function bytesSource(bytes: Uint8Array): ByteSource {
  return {
    size: bytes.length,
    read: (position, length) => bytes.subarray(position, position + length),
  };
}

const CACHED_BLOCKS = 8;

/** Turns many small reads into few large ones. */
export function cachedSource(inner: ByteSource, blockSize = 1024 * 1024): ByteSource {
  // A Map keeps insertion order, so the first entry is the one used longest ago.
  const blocks = new Map<number, Uint8Array>();
  return {
    size: inner.size,
    read(position, length) {
      if (position >= inner.size) return new Uint8Array();
      const start = position - (position % blockSize);
      const block = blocks.get(start) ?? inner.read(start, Math.min(blockSize, inner.size - start));
      blocks.delete(start);
      blocks.set(start, block);
      const [oldest] = blocks.keys();
      if (blocks.size > CACHED_BLOCKS && oldest !== undefined) blocks.delete(oldest);
      return block.subarray(position - start, position - start + length);
    },
  };
}
