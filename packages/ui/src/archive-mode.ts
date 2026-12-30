import type { ComponentChildren, ComponentType } from 'preact';
import type {
  ArchiveInput,
  JobState,
  OptionValues,
  ToolErrorCode,
  ToolState,
  ZipReport,
} from './model.ts';

export interface ArchiveWorkProps {
  readonly state: ToolState;
  readonly options: OptionValues;
  /** The list of the files that were chosen. */
  readonly list: ComponentChildren;
  /** The options, with something of the mode between those in view and those folded away. */
  readonly panel: (between: ComponentChildren) => ComponentChildren;
}

export interface ArchiveResultProps {
  readonly job: Extract<JobState, { type: 'done' }>;
}

export type ArchiveDecision = Pick<ArchiveInput, 'left' | 'send'>;

export interface ArchiveAnswerProps {
  readonly report: ZipReport;
  /** Goes on where the work stopped. */
  readonly onDecide: (decision: ArchiveDecision) => void;
}

/**
 * Packing and opening ZIP files (docs/tools/zip.md, unzip.md). Loaded apart, by their own pages alone, so
 * the tool knows only its shape. Its sentences come with its texts.
 */
export interface ArchiveMode {
  /** Below the line with the files, for as long as nothing is made. */
  readonly Work: ComponentType<ArchiveWorkProps>;
  /** What was entered. Undefined when something is missing, which the mode then says itself. */
  readonly input: (options: OptionValues) => ArchiveInput | undefined;
  /** What comes of the work, in place of a page or a picture. */
  readonly Result: ComponentType<ArchiveResultProps>;
  readonly Answer: ComponentType<ArchiveAnswerProps>;
  readonly titleOf: (report: ZipReport) => string;
  /** The heading of a result that the usual one does not fit. */
  readonly doneOf?: (job: ArchiveResultProps['job']) => string | undefined;
  /** In place of the usual sentence about a code. */
  readonly errorOf: (code: ToolErrorCode) => string | undefined;
  /** Saves each file by itself, in place of the one link for all of them as a ZIP. */
  readonly Save?: ComponentType<ArchiveResultProps>;
}
