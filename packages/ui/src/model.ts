import type { ErrorCode } from '@pdf-tools/frame-protocol';

/** Everything the interface shows. It never holds a password. */
export interface ToolState {
  readonly files: readonly FileEntry[];
  readonly job: JobState;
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
  | { readonly type: 'ready'; readonly pages: number; readonly thumbnail: Thumbnail | undefined }
  | {
      readonly type: 'locked';
      /** "restricted" files open without a password, but their author has set limits. */
      readonly reason: 'locked' | 'restricted';
      readonly isWrong: boolean;
      readonly isChecking: boolean;
    }
  | { readonly type: 'failed'; readonly code: ErrorCode };

export interface Thumbnail {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

export type JobState =
  | { readonly type: 'idle' }
  /** "share" goes from 0 to 1. */
  | { readonly type: 'working'; readonly share: number }
  | {
      readonly type: 'done';
      readonly url: string;
      readonly name: string;
      readonly bytes: number;
    }
  | { readonly type: 'failed'; readonly code: ErrorCode };

export type Notice =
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
  start(options: OptionValues): Promise<void>;
  cancel(): void;
  /** Goes back from a result to the files it was made from. */
  edit(): void;
  /** Forgets all files. */
  restart(): void;
}
