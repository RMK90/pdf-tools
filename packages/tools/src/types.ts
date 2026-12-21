import type { Locale } from '@pdf-tools/i18n';
import type { z } from 'zod';

/** A MIME type, or a group such as "image/*". */
export type MimePattern = `${string}/${string}`;

export type Slugs = Readonly<Record<Locale, string>>;

/** How a tool of tier 1 does its work. Job specs for tier 2 and 3 follow in Phase 2. */
export interface ToolRunner {
  readonly kind: 'browser';
  /** Name of the function in apps/tool-frame/src/operations.ts. */
  readonly operation: 'merge';
  readonly minFiles: number;
  /** Suggested name of the result. Never derived from the names of the input. */
  readonly outputName: string;
}

/** An exact-need page for a tool, for example "compress to 200 KB". */
export interface VariantDefinition {
  readonly id: string;
  readonly slugs: Slugs;
  /** Preset options. Must satisfy the options schema of the tool. */
  readonly options: unknown;
}

export interface ToolDefinition {
  /** Stable identifier, for example "merge". */
  readonly id: string;
  readonly tier: 1 | 2 | 3;
  readonly phase: 0 | 1 | 2 | 3 | 4 | 5;
  readonly slugs: Slugs;
  readonly accepts: readonly MimePattern[];
  readonly multiFile: boolean;
  readonly options: z.ZodType;
  readonly limits: {
    readonly maxBytes: number;
    readonly maxPages?: number;
    readonly maxFiles?: number;
  };
  readonly run: ToolRunner;
  readonly variants?: readonly VariantDefinition[];
  /** Keeps this tool out of search engines, the sitemap and navigation. */
  readonly noindex?: true;
}
