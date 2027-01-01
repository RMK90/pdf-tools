import type { PhotoWork } from './id-photo-plan.ts';
import type { ErrorCode } from '@pdf-tools/frame-protocol';
import type {
  ArabicReport,
  Comparison,
  DocumentId,
  DocumentProperties,
  DrawnStamp,
  Elsewhere,
  FormInfo,
  FormValues,
  FileMarkChange,
  LineChange,
  OutlineEntry,
  PageAnnotation,
  PageToRead,
  PicturePixels,
  RedactMark,
  Removed,
  Thing,
  ExcelLook,
  ExcelPages,
  WordPages,
  WordsLeft,
  RemoteContent,
  RemoteEngine,
  SeenBox,
  SizedParts,
  StampPlace,
  TextsFrom,
} from '@pdf-tools/pdf-core';
import type { NameEncoding } from '@pdf-tools/pdf-core/zip/names';
import type { ZipProblem } from '@pdf-tools/pdf-core/zip/read';
import type { Inspection } from './inspect-report.ts';
import type { CropState } from './crop.ts';
import type { Box } from './placement.ts';
import type { PageEdit, PageNotice, PagePlace, PagesState } from './pages.ts';

/** The last ones are about what a person typed or chose, or what a file holds. The page around the tool never hears of them. */
export type ToolErrorCode =
  | ErrorCode
  | 'unsupported-text'
  | 'unwritable-format'
  | 'still-there'
  /** A file of the tool itself did not arrive. That has nothing to do with the files of a person. */
  | 'not-loaded';

/** What goes on the pages, for tools that put things there. */
export interface StampInput {
  readonly contents: readonly RemoteContent[];
  readonly places: readonly StampPlace[];
}

/** What the editor draws over the pages, with the contents of its stamps. */
export interface DrawnInput {
  readonly contents: readonly RemoteContent[];
  readonly annotations: readonly PageAnnotation[];
}

/** A page that shows only a share of itself, as the page is in its file. */
export interface PageCropInput {
  /** By its number, from 0. */
  readonly page: number;
  readonly share: Box;
}

/** What people entered besides the options. Goes to the work, and is not part of the state. */
export interface WorkInput {
  readonly newPassword?: string;
  readonly stamps?: StampInput;
  readonly drawn?: DrawnInput;
  readonly formValues?: FormValues;
  /** Of the editor: the answers in fields become part of the page. */
  readonly flattens?: boolean;
  /** Of the editor: lines of the file that say something else. */
  readonly lines?: readonly LineChange[];
  /** Of the editor: what stays of its pages. */
  readonly crops?: readonly PageCropInput[];
  /** Of the editor: marks that the file has, and that are changed or removed. */
  readonly fileMarks?: readonly FileMarkChange[];
  /** Of the editor: the only pages of the new file, by their numbers. */
  readonly only?: readonly number[];
  /** Of the editor: what becomes of the finished file before it is handed over. */
  readonly finish?: FinishInput;
  readonly properties?: DocumentProperties;
  /** The part of a picture that stays, in its pixels. */
  readonly crop?: Box;
  /** For a document or a form: its size and the limits of the file, in place of the options. */
  readonly photo?: PhotoWork;
  /** What stays of the pages. The margins are among the options. */
  readonly cropping?: CropState;
  /** What to take out of the pages. */
  readonly marks?: readonly RedactMark[];
  /** What the copy leaves out. */
  readonly things?: readonly Thing[];
  /** What it still holds, for the result to say. */
  readonly stays?: readonly StayingThing[];
  /** For the tools with ZIP files. */
  readonly archive?: ArchiveInput;
  /** For stamps made of a picture. */
  readonly picture?: PicturePixels;
}

/** What was chosen under "More options" of the editor. A new password comes apart from it. */
export interface FinishInput {
  readonly size: 'same' | 'smaller' | 'email';
  /** As in the tool that makes a ZIP: "mb25", or "other" with a number. */
  readonly email: string;
  readonly megabytes: number;
  /** Leaves out what the pages do not show, but for these kinds. */
  readonly hidden: boolean;
  readonly keep: readonly Thing[];
}

/** What people entered in the tools with ZIP files. */
export interface ArchiveInput {
  readonly password?: string;
  /** What to do with files that hidden data could not be taken out of. Goes on where the work stopped. */
  readonly left?: 'as-is' | 'leave-out';
  /** What to do with files that do not fit in one email. Goes on where the work stopped, too. */
  readonly send?: 'several' | 'one';
  /** Which files to take out, by their place in the ZIP, and the letters of their names. */
  readonly picked?: readonly number[];
  readonly encoding?: NameEncoding;
}

/** Everything the interface shows. It never holds a password. */
export interface ToolState {
  /** Whether people wait for what the tool needs, which a slow connection can take a while to bring. */
  readonly isLoading?: boolean;
  /** What the tool needs did not arrive, also with a second try. "retry" asks for it again. */
  readonly notLoaded?: boolean;
  readonly files: readonly FileEntry[];
  readonly job: JobState;
  /** The pages of the file, for tools that show them. Known once the file is open. */
  readonly pages: PagesState | undefined;
  /** The fields of the file, for the tool that fills them in. */
  readonly form: FormInfo | undefined;
  /** Pages from elsewhere, for the tool that takes them in. */
  readonly adding?: Adding | undefined;
  /** What the file says about itself, for the tool that changes it. */
  readonly properties: DocumentProperties | undefined;
  /** What the pages do not show, as far as it was looked for. It stays in the frame. */
  readonly inspection?: Inspection | undefined;
  /** What the fonts say of the letters of Arabic text, once that is read. It stays in the frame. */
  readonly letters?: ArabicReport | undefined;
  /** How far the reading is, from 0 to 1. */
  readonly lettersShare?: number | undefined;
  /** What a Word file will not have, as far as it was looked for. It stays in the frame. */
  readonly word?: WordSight | undefined;
  /** Where tables were found, as far as they were looked for. It stays in the frame. */
  readonly tables?: ExcelLook | undefined;
  /** What just happened, for people who cannot see it, or cannot see why. */
  readonly notice: Notice | undefined;
}

/** What becomes of files whose pages were to go into the one that is open. */
export interface Adding {
  readonly isOpening: boolean;
  /** The one that waits for its password. */
  readonly locked?:
    { readonly name: string; readonly state: Extract<FileState, { type: 'locked' }> } | undefined;
  /** What the last ones that were chosen left out, and why. */
  readonly refused: readonly RefusedPages[];
  /** Of all files that pages came from, in bytes. */
  readonly bytes: number;
}

export type RefusedPages =
  /** All files together, with the one that is open, are larger than this many bytes. */
  | { readonly why: 'limit'; readonly limit: number }
  | { readonly why: 'type'; readonly count: number }
  | { readonly why: 'failed'; readonly name: string; readonly code: ToolErrorCode };

export interface FileEntry {
  readonly key: string;
  readonly file: File;
  readonly state: FileState;
}

export type PictureFormat = 'jpg' | 'png' | 'webp';

export type FileState =
  | { readonly type: 'opening' }
  | {
      readonly type: 'ready';
      readonly pages: number;
      readonly thumbnail: Thumbnail | undefined;
      /** Of a picture, in pixels. */
      readonly pixels?: PixelSize;
      /** Of a picture that has one of these, and says so in its name. */
      readonly format?: PictureFormat;
    }
  | {
      /** Needs a password to open. A file that opens freely is used whatever limits it has. */
      readonly type: 'locked';
      readonly isWrong: boolean;
      readonly isChecking: boolean;
    }
  | { readonly type: 'failed'; readonly code: ToolErrorCode };

export interface PixelSize {
  readonly width: number;
  readonly height: number;
}

export interface Thumbnail {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

export type JobState =
  | { readonly type: 'idle' }
  /** "share" goes from 0 to 1. */
  | {
      readonly type: 'working';
      readonly share: number;
      /** For work that can be stopped between pages, and keeps those it has. */
      readonly pages?: PagesDone | undefined;
    }
  | (ResultFile & {
      readonly type: 'done';
      /** When the work made several files: each of them. The fields above are then their ZIP. */
      readonly parts?: readonly ResultFile[];
      /** What the work did to the size of the file, and how it looks. */
      readonly report?:
        | SizeReport
        | PictureReport
        | PicturesReport
        | UnlockReport
        | RepairReport
        | TextReport
        | RedactedReport
        | InspectedReport
        | ChangedLines
        | FinishedFile
        | RepairedLetters
        | MadeWord
        | MadeExcel
        | ScanReport
        | CropReport
        | PackedReport
        | UnpackedReport;
    })
  /** The work ended with something to say and no file. */
  | { readonly type: 'answered'; readonly report: AnswerReport }
  | { readonly type: 'failed'; readonly code: ToolErrorCode };

export interface PagesDone {
  readonly done: number;
  readonly total: number;
}

/** What a tool can say without a file. */
export type AnswerReport =
  | RepairReport
  | TextReport
  | CompareReport
  | RefusedReport
  | RefusedCopy
  | RefusedLines
  | RefusedFinish
  | RefusedLetters
  | ScanAnswer
  | NoWord
  | NoExcel
  | ZipReport;

/** What the tools for ZIP files can say without a file. */
export type ZipReport = ArchiveAnswer | UnpackedReport;

/** What became of the files of a new ZIP, by name. It stays in the frame. */
export interface PackedReport {
  readonly type: 'packed';
  readonly count: number;
  readonly isLocked: boolean;
  readonly smaller: readonly {
    readonly name: string;
    readonly before: number;
    readonly after: number;
    /** Pixels per inch of its scans, if they have fewer now than scans keep by themselves. */
    readonly scanDpi?: number;
  }[];
  /** Only the name of a ZIP inside shows without the password, so it opens in two steps. */
  readonly hidesNames?: true;
  /** The email it was to fit in, and what is left of that for the ZIP, in bytes. */
  readonly email?: EmailRoom & { readonly fits: boolean };
  /** Several ZIPs, each for an email of its own, and the names of what is in them. */
  readonly zips?: readonly { readonly bytes: number; readonly files: readonly string[] }[];
  /** Too large for an email of their own, and in none of the ZIPs. */
  readonly tooLarge?: readonly string[];
  /** Hidden data was taken out first, as far as that was possible. */
  readonly cleaned?: {
    /** PDFs and pictures that were looked at and handed on without it. */
    readonly count: number;
    /** Packed as they were, because a person said so. */
    readonly asTheyWere: readonly string[];
    readonly leftOut: readonly string[];
    /** Neither PDF nor picture: nobody looked at them. */
    readonly others: number;
  };
}

export interface EmailRoom {
  readonly limit: number;
  readonly room: number;
}

/** What came out of a ZIP, and what did not. It stays in the frame. */
export interface UnpackedReport {
  readonly type: 'unpacked';
  readonly problems: readonly { readonly name: string; readonly problem: ZipProblem }[];
  /** The one file in a locked ZIP was another ZIP. */
  readonly inside?: InsideReport;
}

/** What became of a ZIP inside a locked one. If it was not opened, it is the file that came out. */
export interface InsideReport {
  readonly became: 'opened' | 'locked' | 'damaged' | 'nothing';
  /** The files in it. Not all of them come out of a large one. */
  readonly count: number;
  readonly shown: number;
  /** The names in it of those that came out, in the same order: nobody saw them in a list before. */
  readonly names: readonly ZipName[];
}

export interface ZipName {
  readonly name: string;
  /** The one that stands before the file itself, when it is another. */
  readonly otherName?: string;
}

export type NotCleaned = 'locked' | 'signed' | 'kind' | 'refused';

/** Nothing was packed yet: a person has to say how it goes on. */
export type ArchiveAnswer = FilesLeft | TooMuch;

/** What becomes of files that hidden data could not be taken out of. */
export interface FilesLeft {
  readonly type: 'archive';
  readonly asks: 'left';
  readonly files: readonly { readonly name: string; readonly why: NotCleaned }[];
  /** There are other files. */
  readonly canLeaveOut: boolean;
}

/** All of it does not fit in one email, also with every file at its smallest. No file was made smaller. */
export interface TooMuch {
  readonly type: 'archive';
  readonly asks: 'size';
  readonly count: number;
  readonly email: EmailRoom;
  /** Bytes of one ZIP of everything, as it is and with every file at its smallest. */
  readonly size: number;
  readonly least: number;
  /** How many ZIPs it takes, each for an email of its own. None if every file is too large for that. */
  readonly zips: number;
  /** They have to be made smaller for that, since they do not fit in an email of their own. */
  readonly shrinks: readonly string[];
  /** Not even at their smallest, which is said here. */
  readonly tooLarge: readonly { readonly name: string; readonly bytes: number }[];
  /** There are scans that would get smaller still, if that were allowed. */
  readonly keepsScans: boolean;
}

/** What became of the pages of a scan, counted from 0. It stays in the frame. */
export interface ScanPages {
  /** They were read badly, as far as that can be told. */
  readonly unread: readonly number[];
  /** They had text already, seen or not, and are as they were. */
  readonly hadText: readonly number[];
  /** Nothing was found on them. */
  readonly withoutWords: readonly number[];
  /** Somebody stopped the work before them. */
  readonly notReached: readonly number[];
  /** Reading them took far longer than the others, mostly for noise, so they were left as they were. */
  readonly givenUp: readonly number[];
}

export interface ScanText {
  /** Of all pages that have any, also of those that had it before. */
  readonly text: string;
  /** For the text by itself. */
  readonly textName: string;
}

/** A copy with recognised text. */
export interface ScanReport extends ScanPages, ScanText {
  readonly type: 'scan';
  readonly outcome: 'done';
  /** The pages that got text. */
  readonly added: readonly number[];
  readonly wasSigned: boolean;
}

/** There is no copy: every page had text, nothing was found, or it did not pass its own check. */
export type ScanAnswer = { readonly type: 'scan' } & (
  | { readonly outcome: 'has-text' }
  | ({
      readonly outcome: 'no-words';
      /** What a page looks like that gave nothing. Missing where nothing on them says why. */
      readonly reason?: 'turned' | 'other-letters';
    } & ScanPages)
  | ({
      readonly outcome: 'refused';
      /** Counted from 0, if it is one page. */
      readonly page?: number | undefined;
    } & ScanPages &
      ScanText)
);

/** What came of a damaged file. Pages are counted from 0. */
export type RepairReport = { readonly type: 'repair' } & (
  | { readonly outcome: 'sound' }
  | { readonly outcome: 'nothing'; readonly reason: 'end-missing' | 'unreadable' }
  | {
      readonly outcome: 'whole' | 'partly';
      readonly pages: number;
      readonly empty: readonly number[];
      readonly damagedPictures: readonly number[];
      readonly isOrderUnsure: boolean;
    }
);

/** The text of a file. It stays in the frame, like everything about a document. */
export type TextReport = { readonly type: 'text' } & (
  | { readonly outcome: 'none' }
  | {
      readonly outcome: 'found';
      readonly text: string;
      /** Pages without any text, counted from 0. */
      readonly without: readonly number[];
      /** Letters that the file draws without saying which they are. */
      readonly unreadable: number;
    }
);

/** Which pages were cropped, counted from 0. It stays in the frame. */
export interface CropReport {
  readonly type: 'crop';
  readonly cropped: readonly number[];
  /** Left as they are: the margins would leave nothing of them, or trimming found nothing. */
  readonly nothingLeft: readonly number[];
  readonly empty: readonly number[];
}

/** What two files do not share. It stays in the frame, like everything about a document. */
export type CompareReport = { readonly type: 'compare' } & Comparison;

/** What was taken out, and where the words still are. It stays in the frame. */
export interface RedactedReport {
  readonly type: 'redact';
  readonly outcome: 'done';
  /** With boxes, counted from 0. */
  readonly pages: readonly number[];
  readonly elsewhere: readonly Elsewhere[];
  /** All places, also those not listed. */
  readonly total: number;
  /** Pages that show a marked picture once more, whole. */
  readonly pictures: readonly number[];
  readonly wasSigned: boolean;
}

/** The result did not pass its own check, so nobody gets it. */
export interface RefusedReport {
  readonly type: 'redact';
  readonly outcome: 'refused';
  readonly reason: 'left' | 'changed';
}

export interface StayingThing {
  readonly thing: Thing;
  readonly count: number;
}

/** What a copy leaves out, and what it still holds, in numbers. */
export interface InspectedReport {
  readonly type: 'inspect';
  readonly outcome: 'done';
  readonly removed: Removed;
  readonly stays: readonly StayingThing[];
  readonly wasSigned: boolean;
}

/** The copy did not pass its own check, so nobody gets it. */
export interface RefusedCopy {
  readonly type: 'inspect';
  readonly outcome: 'refused';
  readonly reason: 'left' | 'changed';
  /** Counted from 0. */
  readonly page?: number;
  /** What was taken out of that page. A copy that keeps it may pass. */
  readonly kinds?: readonly Thing[];
}

/** Lines of the file say something else, and maybe the old words stand elsewhere. It stays in the frame. */
export interface ChangedLines {
  readonly type: 'lines';
  readonly outcome: 'done';
  readonly left: WordsLeft;
}

/** The finished file did not show the lines as they were on the screen, so nobody gets it. */
export interface RefusedLines {
  readonly type: 'lines';
  readonly outcome: 'refused';
}

/** What became of a finished file before it was handed over, and only what did. */
export interface FinishedFile {
  readonly type: 'finish';
  readonly outcome: 'done';
  /** It opens with the new password alone. */
  readonly isLocked: boolean;
  readonly size?: {
    /** In bytes, without the work at its size, and with it. */
    readonly before: number;
    readonly after: number;
    /** To fit in one email: its limit, what fits in it, and whether the file does. */
    readonly email?: { readonly limit: number; readonly room: number; readonly fits: boolean };
    /** Scans of whole pages have so few pixels per inch now that small print can be hard to read. */
    readonly scanDpi?: number;
  };
  /** What was taken out of what pages do not show, and what of it is still there. */
  readonly hidden?: Omit<InspectedReport, 'type' | 'outcome'>;
  /** What there is to say of the work before that. */
  readonly work?: ChangedLines;
}

/** Hidden data that cannot be left out without a change of the pages, so nobody gets a file. */
export interface RefusedFinish extends Omit<RefusedCopy, 'type'> {
  readonly type: 'finish';
}

/** How many letters a copy names anew, in numbers. */
export interface RepairedLetters {
  readonly type: 'letters';
  readonly outcome: 'done';
  readonly repairs: number;
  readonly unreadable: number;
  readonly wasSigned: boolean;
}

/** There was nothing to repair, or the copy did not pass its own check. */
export interface RefusedLetters {
  readonly type: 'letters';
  readonly outcome: 'nothing' | 'refused';
}

/** Pages with things that a Word file does not take, seen before the work. */
export interface WordSight extends WordPages {
  /** How many pages have text to edit. */
  readonly readable: number;
  readonly looked: number;
  /** All pages were looked at, and those with unreadable letters a second time. */
  readonly isDone: boolean;
}

/** Pages of a Word file whose text was read from images, counted from 0. */
export interface ReadForWord extends Omit<ScanPages, 'hadText'> {
  /** That were read, as in "ar". */
  readonly languages: readonly string[];
  /** Their text is in the Word file, also that of pages that were read badly. */
  readonly read: readonly number[];
  /** With a number that was hard to read. Only for an Excel file. */
  readonly doubtful?: readonly number[];
  /** A language that fits the words better than those that were read, as in "de", or "other" for other letters. */
  readonly better?: string;
  /** Only a part of the pages is in it. */
  readonly isPart?: true;
}

/** What a Word file does not have, and where it may differ. Pages counted from 0. */
export interface MadeWord extends WordPages {
  readonly type: 'word';
  readonly outcome: 'done';
  /** Tables that became text. */
  readonly tables: readonly number[];
  /** It has the pages of the PDF, and not its text alone. */
  readonly keepsLayout?: true;
  /** With lines at the top or foot that repeat, and with text at an angle. Neither is in the file. */
  readonly headers: readonly number[];
  readonly margins: readonly number[];
  /** By the check of the finished file. */
  readonly differs: readonly number[];
  /** Undefined if no page had to be read. */
  readonly reading?: ReadForWord;
}

/** No page has text to edit, so there is no Word file. */
export interface NoWord {
  readonly type: 'word';
  readonly outcome: 'nothing';
  readonly why: 'pictures' | 'empty';
  /** Pages were read, and there was no word on them. */
  readonly reading?: ReadForWord;
}

/** What became of the tables, or of the lines. Pages counted from 0. */
export interface MadeExcel extends ExcelPages {
  readonly type: 'excel';
  readonly outcome: 'done';
  readonly what: 'tables' | 'rows';
  readonly sheets: number;
  /** Where the rest of the file decided what numbers such as 1,234 are. */
  readonly byFile: readonly number[];
  /** By the check of the finished file. */
  readonly differs: readonly number[];
  /** Undefined if no page had to be read. */
  readonly reading?: ReadForWord;
}

/** There is no Excel file: no table was found, or no text at all. */
export interface NoExcel {
  readonly type: 'excel';
  readonly outcome: 'nothing';
  readonly why: 'tables' | 'pictures' | 'empty';
  readonly reading?: ReadForWord;
}

/** What compressing did. Stays in the frame, like everything about a document. */
export interface SizeReport {
  /** Size of the input, in bytes. */
  readonly before: number;
  /** Nothing got smaller, so the result is the input as it was. */
  readonly unchanged: boolean;
  /** For a target size: the target in bytes, and whether the result is at or below it. */
  readonly target?: number;
  readonly reached?: boolean;
  /** Pages were turned into pictures, at the person's request. */
  readonly rasterised?: boolean;
  /** The first page before and after. */
  readonly original?: Thumbnail | undefined;
  readonly result?: Thumbnail | undefined;
}

/** What protected a file before. */
export interface UnlockReport {
  readonly type: 'unlock';
  readonly had: 'password' | 'limits' | 'nothing';
}

/** What became of a picture. */
export interface PictureReport {
  readonly type: 'picture';
  readonly before: PictureFacts & { readonly bytes: number };
  readonly after: PictureFacts;
  /** The largest size asked for, in bytes, and whether the result is at or below it. */
  readonly target?: number;
  readonly reached?: boolean;
  /** Lower quality was not enough, so it has fewer pixels than asked for. */
  readonly scaled: boolean;
  readonly note?: PictureNote;
}

/** Worth a word: it had the format already, got no smaller, has fewer pixels, or was made larger. */
export type PictureNote = 'same-format' | 'not-smaller' | 'fewer-pixels' | 'enlarged';

/** What became of several pictures together, in bytes. */
export interface PicturesReport {
  readonly type: 'pictures';
  readonly before: number;
  readonly after: number;
}

export interface PictureFacts extends PixelSize {
  readonly picture: Thumbnail | undefined;
}

export interface ResultFile {
  readonly url: string;
  readonly name: string;
  readonly bytes: number;
  /** Size of the file it was made from, where that is worth comparing. */
  readonly before?: number;
  readonly note?: PictureNote;
}

export type Notice =
  | { readonly type: 'pages'; readonly change: PageNotice }
  | {
      readonly type: 'added';
      readonly count: number;
      readonly wrongType?: number;
      /** Only the first of them was taken, as they do not go together. */
      readonly isFirstOnly?: true;
    }
  | { readonly type: 'too-large' }
  | {
      readonly type: 'moved';
      readonly name: string;
      readonly position: number;
      readonly total: number;
    }
  | { readonly type: 'removed' | 'unlocked'; readonly name: string }
  | { readonly type: 'cancelled' };

export type OptionValues = Readonly<Record<string, string | number | boolean>>;

/** What the interface can do. The tool frame provides it. */
export interface ToolModel {
  readonly state: ToolState;
  /** Calls the listener after every change. Returns a function that stops it. */
  subscribe(listener: (state: ToolState) => void): () => void;
  add(files: readonly File[]): void;
  remove(key: string): void;
  move(from: number, to: number): void;
  unlock(key: string, password: string): Promise<void>;
  start(options: OptionValues, input?: WorkInput): Promise<void>;
  /** A page down to its content, with space around it in millimetres. Undefined if it is empty. */
  trimBox(page: number, space: number): Promise<SeenBox | undefined>;
  /**
   * The parts of a split into files of at most this size, and the pages that are over it alone.
   * Undefined if they cannot be worked out, or if the file is gone by then.
   */
  partsBySize(
    maxBytes: number,
    onProgress?: (share: number) => void,
  ): Promise<SizedParts | undefined>;
  /**
   * Asks the engine about a page, by its number among all of them. The question gets the document that it is in,
   * which can be one that was added, and its number there. Undefined if the engine cannot say.
   */
  ask<Found>(
    page: number,
    question: (engine: RemoteEngine, id: DocumentId, at: number) => Promise<Found>,
  ): Promise<Found | undefined>;
  /** A page of the first or second file, for tools that show several. Undefined if it cannot be drawn. */
  drawPage(file: number, page: number, fit: number): Promise<Thumbnail | undefined>;
  /**
   * A page of the file that was made, before it is saved, or of one of several. Undefined if it cannot
   * be drawn.
   */
  drawResult(page: number, fit: number, part?: number): Promise<Thumbnail | undefined>;
  /** The shapes of its pages. Undefined if it cannot be opened. */
  resultPages(part?: number): Promise<readonly PixelSize[] | undefined>;
  /**
   * How large the first result would be for one of the pictures, in bytes. Made apart from any job, and
   * only where that does not hold the page. Undefined otherwise.
   */
  tryOut(file: number, options: OptionValues, signal: AbortSignal): Promise<number | undefined>;
  /** What the options put where. Undefined if text has letters that no font has. */
  planStamps(options: OptionValues, input: WorkInput): Promise<StampInput | undefined>;
  /** Content of a stamp as it will be in the document. Undefined if it cannot be made. */
  drawStamp(content: RemoteContent, fit: number): Promise<DrawnStamp | undefined>;
  /** The same as a PNG to keep, "scale" pixels for each unit of its size. Undefined if it cannot be made. */
  stampPicture(content: RemoteContent, scale: number): Promise<Blob | undefined>;
  /** A picture for a stamp, without its paper if asked. Undefined if it cannot be read. */
  readStampPicture(file: File, cutsPaper: boolean): Promise<PicturePixels | undefined>;
  cancel(): void;
  /** Ends the work early and keeps the pages it has. Without any, the same as "cancel". */
  stop(): void;
  /** Changes the pages, for tools that show them. */
  editPages(edit: PageEdit): void;
  /**
   * Puts the pages of other files, images or an empty page into the file, for the tool that does that. Settles
   * with their numbers, once they are there.
   */
  addPages(what: readonly File[] | 'blank', place: PagePlace): Promise<readonly number[]>;
  /** For the file of these that asks for its password. Without one, it is left out. */
  unlockAdded(password: string | undefined): void;
  readonly pageImages: PageImages;
  readonly reader: ReaderSource;
  /** Goes back from a result to the files it was made from. */
  edit(): void;
  /** Forgets all files. */
  restart(): void;
  /** Asks again for what the tool needs and did not get. The files that wait for it then open. */
  retry(): void;
}

/**
 * What the first file holds to read, for the editor alone: other tools have no engine for it. Undefined if
 * that cannot be read, or if the file is gone by then. Pages count as in `pages.shapes`.
 */
export interface ReaderSource {
  /** With changed lines, what the page will say in the new file. */
  page(page: number, lines?: readonly LineChange[]): Promise<PageToRead | undefined>;
  /** The text of the pages from this one on, as many as there is time for. */
  texts(from: number, lines?: readonly LineChange[]): Promise<TextsFrom | undefined>;
  outline(): Promise<readonly OutlineEntry[] | undefined>;
}

/** Pictures of the pages of the file. Kept apart from the state, as they arrive one by one. */
export interface PageImages {
  /** The pages that the grid shows now, by number in the document, most urgent first. */
  want(pages: readonly number[]): void;
  /** The address of a picture, once it has arrived. */
  get(page: number): string | undefined;
  /** Calls the listener when pictures arrive. Returns a function that stops it. */
  subscribe(listener: () => void): () => void;
  /** A larger picture of a page, "fit" pixels on its longest side. Undefined if it cannot be drawn. */
  large(page: number, fit: number): Promise<Thumbnail | undefined>;
}
