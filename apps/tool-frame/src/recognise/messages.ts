import type { RecognisedPage } from '@pdf-tools/reading';
import type { PageToRead } from './read-page.ts';

/** The first message to a worker: all it needs, so that it never asks the network for anything. */
export interface ReaderStart {
  readonly core: WebAssembly.Module;
  /** Packed. The first is the language of the page. */
  readonly languages: readonly PackedLanguage[];
  readonly numbers?: PackedLanguage | undefined;
  /** The first language as the site names it, as in "ar". */
  readonly language: string;
}

export interface PackedLanguage {
  /** As in "ara". */
  readonly code: string;
  readonly file: Blob;
}

export type ReaderRequest = PageToRead;

/** Nothing here says what went wrong: messages of the engine could quote the page. */
export type ReaderAnswer =
  | { readonly type: 'ready' }
  /** The engine is at work. */
  | { readonly type: 'alive' }
  | { readonly type: 'page'; readonly page: RecognisedPage }
  | { readonly type: 'failed' };
