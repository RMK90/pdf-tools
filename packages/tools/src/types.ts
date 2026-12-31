import type { ToolGroup } from './groups.ts';
import type { Locale } from '@pdf-tools/i18n';
import type { z } from 'zod';

/** A MIME type, or a group such as "image/*". */
export type MimePattern = `${string}/${string}`;

/** The last part of an address, by language. */
export type Slugs = Readonly<Partial<Record<Locale, string>>>;

/** How a tool of tier 1 does its work. Job specs for tier 2 and 3 follow in Phase 2. */
export interface ToolRunner {
  readonly kind: 'browser';
  /**
   * Name of the function in apps/tool-frame/src/operations.ts. It also names the results, from the
   * name of the file and what was done (docs/tools/pages.md).
   */
  readonly operation:
    | 'merge'
    | 'split'
    | 'extract-pages'
    | 'delete-pages'
    | 'reorder'
    | 'rotate'
    | 'compress'
    | 'compress-to-size'
    | 'images-to-pdf'
    | 'pdf-to-images'
    | 'resize-image'
    | 'protect'
    | 'unlock'
    | 'sign'
    | 'add-text'
    | 'edit-pdf'
    | 'fill-form'
    | 'flatten'
    | 'watermark'
    | 'page-numbers'
    | 'bates'
    | 'header-footer'
    | 'crop'
    | 'metadata'
    | 'repair'
    | 'convert-image'
    | 'compress-image'
    | 'pdf-to-text'
    | 'compare'
    | 'crop-image'
    | 'redact'
    | 'inspect'
    | 'repair-arabic'
    | 'pdf-to-word'
    | 'pdf-to-excel'
    | 'ocr'
    | 'zip'
    | 'unzip';
  /**
   * Shows one page at a time, large, also beside what the pages do not show: to put signatures or text on it, to fill in its form, to see what the
   * options put there, to write its header and footer, to crop it, or to mark what goes. A tool that takes several files shows the first.
   */
  readonly stage?:
    | 'sign'
    | 'text'
    | 'editor'
    | 'form'
    | 'preview'
    | 'header'
    | 'crop'
    | 'redact'
    | 'inspect'
    | 'letters'
    | 'word'
    | 'tables';
  /** Shows what the file says about itself, to be changed. */
  readonly editsProperties?: true;
  /** Shows the picture that was chosen, with a box around the part that stays. */
  readonly cropsPicture?: true;
  /** Asks for a picture to put on pages, while an option has a given value. */
  readonly asksPicture?: ShownWhen;
  /** Loads the fonts for text that is written into documents. */
  readonly writesText?: true;
  /** Loads the bold fonts too, which is as much again. For tools that write text and offer bold. */
  readonly offersBold?: true;
  /** Asks for a new password, twice, below the options. */
  readonly asksNewPassword?: true;
  /** Numbers the pages of all files in one sequence, which the list of files then shows. */
  readonly numbersFiles?: true;
  /** Takes files that no other tool can open. The work then says what is left of them. */
  readonly takesDamaged?: true;
  /** Set for tools whose work the browser does by itself. The PDF engine is then never loaded. */
  readonly withoutEngine?: true;
  /** Loads the larger worker, which can also compare and redact. */
  readonly needsMoreEngine?: true;
  /** Loads the worker that writes text layers and reads the blocks of a document, in place of the others. */
  readonly needsTextEngine?: true;
  /**
   * Reads scans (docs/tools/ocr.md). It loads a language before it has a file and fetches nothing
   * afterwards, so no other tool goes on to it. One PDF, or pictures that become one, and then it
   * starts by itself.
   */
  readonly recognises?: true;
  /** Packs or opens a ZIP. Its code and its view are loaded for its own page alone (docs/tools/zip.md). */
  readonly archives?: true;
  readonly minFiles: number;
  /** Shows the pages of the file in a grid. Only for tools that take one file. */
  readonly pages?: PageGridSetup;
}

export interface PageGridSetup {
  /**
   * What choosing a page means: keep it, take it out, let the buttons act on it, or put it in a
   * part of a split. "some" acts on the chosen pages, and on all while none is chosen.
   */
  readonly choice: 'keep' | 'remove' | 'act' | 'parts' | 'some';
  readonly canRotate: boolean;
  readonly canMove: boolean;
  /** Whether pages can be marked to be left out, besides being chosen. */
  readonly canDelete?: boolean;
}

/** Shows an option only while another one has a given value. */
export interface ShownWhen {
  readonly option: string;
  readonly is: string | readonly string[];
}

/** An exact-need page for a tool, for example "compress to 200 KB". */
export interface VariantDefinition {
  readonly id: string;
  readonly slugs: Slugs;
  /** The languages that have this page, when people ask for it in some languages alone. */
  readonly only?: readonly Locale[];
  /** Preset options. Must satisfy the options schema of the tool. */
  readonly options: unknown;
  /** Crops for a document or a form, and begins there (docs/tools/id-photos.md). */
  readonly idPhoto?: IdPhotoStart;
  /**
   * Reads the pages without text before the work, and loads a language before it has a file
   * (docs/tools/scan-to-word.md). The page of the tool itself then offers it as a choice, but not with
   * "here": then this page alone does it, and what the tool says of it is "scans" in the text of the page.
   */
  readonly readsScans?: true | 'here';
  /** In place of those of the tool. */
  readonly next?: readonly string[];
  /** Has a card of its own on the home page, beside that of the tool. */
  readonly hasCard?: true;
  /**
   * A page beside this one for tables that are too long for the page of a tool (D-172). It has no tool
   * itself, and is there wherever this page is.
   */
  readonly tables?: { readonly id: string; readonly slugs: Slugs };
  /** As "stagingOnly" of a tool, for one page of it. */
  readonly stagingOnly?: true;
}

/** Without a country, the first of the language, and without a document, the first of the country. */
export interface IdPhotoStart {
  readonly country?: string;
  readonly document?: string;
  /** Begins with the numbers of a person's own form. */
  readonly isForm?: true;
}

/** An article about what we measured ourselves, see docs/GUIDES.md. */
export interface GuideDefinition {
  readonly id: string;
  /** In the languages that have it. */
  readonly slugs: Slugs;
  /** The tools whose pages lead to it. */
  readonly tools: readonly string[];
  /** The day on which its figures were counted last, as "2026-12-29". */
  readonly checked: string;
  /** As "stagingOnly" of a tool. */
  readonly stagingOnly?: true;
}

export interface ToolDefinition {
  /** Stable identifier, for example "merge". */
  readonly id: string;
  readonly tier: 1 | 2 | 3;
  readonly phase: 0 | 1 | 2 | 3 | 4 | 5;
  readonly slugs: Slugs;
  /** Where its card is on the home page. */
  readonly group: ToolGroup;
  /** Ids of three to five tools that people need next, linked from its pages. */
  readonly related: readonly string[];
  /** Ids of pages without a tool that belong beside them, such as a page of tables. */
  readonly relatedTables?: readonly string[];
  /**
   * Ids of the two or three tools that usually follow, offered with the result. The result goes there
   * without a download. None for a tool whose result no other tool takes, or not without a password.
   */
  readonly next: readonly string[];
  /** Ids of tools that some files need first. The tool leads to them itself, with the file as it was chosen. */
  readonly before?: readonly string[];
  readonly accepts: readonly MimePattern[];
  readonly multiFile: boolean;
  readonly options: z.ZodType;
  /** By the name of the option. Options not listed are always shown. */
  readonly shownWhen?: Readonly<Record<string, ShownWhen>>;
  /** Options that most people leave alone. They are folded away under "More options". */
  readonly moreOptions?: readonly string[];
  /**
   * Options that the public site does not have yet. There the tool works as if they did not exist, and
   * says nothing of them: their texts are "more" in its labels.
   */
  readonly waitingOptions?: readonly string[];
  readonly limits: {
    readonly maxBytes: number;
    readonly maxPages?: number;
    readonly maxFiles?: number;
  };
  readonly run: ToolRunner;
  readonly variants?: readonly VariantDefinition[];
  /** What the variants are, for the heading over the links to them. */
  readonly variantsAre?: 'sizes' | 'formats' | 'scans';
  /**
   * Leaves this tool out of the public site, until the owner has checked it, as `redact` was (D-114).
   * It is in every other build.
   */
  readonly stagingOnly?: true;
  /** Keeps this tool out of search engines, the sitemap and navigation. */
  readonly noindex?: true;
}
