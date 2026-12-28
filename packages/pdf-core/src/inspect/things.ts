import type { ShareBox } from '../engine.ts';

/** What the tool looks for, in the order in which the report shows it (docs/tools/inspect.md). */
export const things = [
  'covered-text',
  'hidden-text',
  'scan-text',
  'comments',
  'properties',
  'attachments',
  'versions',
  'hidden-layers',
  'scripts',
  'launch',
  'submit',
  'web-links',
  'thumbnails',
  'private-notes',
  'answers',
  // A guess, because the limits are ours: text that people hardly see.
  'faint-text',
  'tiny-text',
] as const;
export type Thing = (typeof things)[number];

/** Those that are words on a page. The rest are entries of the file. */
const pageTexts = ['covered-text', 'hidden-text', 'scan-text', 'faint-text', 'tiny-text'] as const;
export type PageText = (typeof pageTexts)[number];
export const isPageText = (thing: string): thing is PageText =>
  pageTexts.some((one) => one === thing);

/** Something in a file. Beside the things: layers that everyone sees. */
export interface Finding {
  readonly thing: Thing | 'shown-layers';
  /** The words, the address, the name of the file, the first lines of the script. */
  readonly text: string;
  /** Which of the properties, or which kind of comment, by its name in the file. */
  readonly name?: string;
  /** Who wrote it. */
  readonly author?: string;
  /** How often it is there. Once without it. */
  readonly count?: number;
  /** Counted from 0. */
  readonly page?: number;
  readonly boxes?: readonly ShareBox[];
}

/** What is known about the whole file before its pages were looked at. */
export interface Inspected {
  readonly findings: readonly Finding[];
  /** How many more there are of a thing, when there are too many to list. */
  readonly more: Readonly<Partial<Record<string, number>>>;
  readonly isSigned: boolean;
}

/** What is on some pages, and with which one to go on. */
export interface InspectedPages {
  readonly findings: readonly Finding[];
  readonly next: number;
}

/** How many of each thing were taken out. */
export type Removed = Readonly<Partial<Record<Thing, number>>>;

export type CleanCopy =
  | {
      readonly outcome: 'done';
      readonly file: Blob;
      readonly removed: Removed;
      readonly wasSigned: boolean;
    }
  | {
      readonly outcome: 'refused';
      /** "left": the finished file still had some of it. "changed": a page would look different. */
      readonly reason: 'left' | 'changed';
      /** Counted from 0. */
      readonly page?: number;
      /** What was taken out of that page. A copy that keeps it may pass. */
      readonly kinds?: readonly Thing[];
    };
