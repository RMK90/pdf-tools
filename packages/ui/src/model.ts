import type { ErrorCode } from '@pdf-tools/frame-protocol';
import type { PageEdit, PageNotice, PagesState } from './pages.ts';

/** Everything the interface shows. It never holds a password. */
export interface ToolState {
  readonly files: readonly FileEntry[];
  readonly job: JobState;
  /** The pages of the file, for tools that show them. Known once the file is open. */
  readonly pages: PagesState | undefined;
  /** What just happened, for people who cannot see it, or cannot see why. */
  readonly notice: Notice | undefined;
}

export interface FileEntry {
  readonly key: string;
  readonly file: File;
  readonly state: FileState;
}

export type FileState =
  | { readonly type: 'opening' }
  | {
      readonly type: 'ready';
      readonly pages: number;
      readonly thumbnail: Thumbnail | undefined;
      /** Of a picture, in pixels. */
      readonly pixels?: PixelSize;
    }
  | {
      /** Needs a password to open. A file that opens freely is used whatever limits it has. */
      readonly type: 'locked';
      readonly isWrong: boolean;
      readonly isChecking: boolean;
    }
  | { readonly type: 'failed'; readonly code: ErrorCode };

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
  | { readonly type: 'working'; readonly share: number }
  | (ResultFile & {
      readonly type: 'done';
      /** When the work made several files: each of them. The fields above are then their ZIP. */
      readonly parts?: readonly ResultFile[];
      /** What the work did to the size of the file, and how it looks. */
      readonly report?: SizeReport | PictureReport | UnlockReport;
    })
  | { readonly type: 'failed'; readonly code: ErrorCode };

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
}

export interface PictureFacts extends PixelSize {
  readonly picture: Thumbnail | undefined;
}

export interface ResultFile {
  readonly url: string;
  readonly name: string;
  readonly bytes: number;
}

export type Notice =
  | { readonly type: 'pages'; readonly change: PageNotice }
  | { readonly type: 'added'; readonly count: number; readonly wrongType?: number }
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
  /** The password goes straight to the work, and is kept nowhere. */
  start(options: OptionValues, newPassword?: string): Promise<void>;
  cancel(): void;
  /** Changes the pages, for tools that show them. */
  editPages(edit: PageEdit): void;
  readonly pageImages: PageImages;
  /** Goes back from a result to the files it was made from. */
  edit(): void;
  /** Forgets all files. */
  restart(): void;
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
