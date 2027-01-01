import type { ExcelLook } from '@pdf-tools/pdf-core';
import type { ComponentChildren, ComponentType } from 'preact';
import type { MadeExcel, NoExcel, OptionValues } from './model.ts';
import type { PagesProps } from './word-tool.tsx';
import type { PagesState } from './pages.ts';

interface Beside extends Omit<PagesProps, 'shapes' | 'labels' | 'scan'> {
  readonly pages: PagesState;
  /** Makes a file of all lines at once, where there is no table to take. */
  readonly onRows: () => void;
}

/**
 * Tables as an Excel file (docs/tools/pdf-to-excel.md). Loaded apart, by its own page alone, so the tool
 * knows only its shape. Its sentences come with its texts.
 */
export interface ExcelMode {
  /** Beside the page: on which pages tables are, and what the file will not have. */
  readonly Tool: ComponentType<
    Beside & {
      /** Undefined until the first pages were read. */
      readonly sight: ExcelLook | undefined;
      readonly options: OptionValues;
      /** The choice of what to take. */
      readonly children: ComponentChildren;
    }
  >;
  readonly Result: ComponentType<Beside & { readonly report: MadeExcel }>;
  /** Why there is no file, and what can be done about it. */
  readonly Answer: ComponentType<
    Pick<Beside, 'model' | 'before' | 'onRows'> & { readonly report: NoExcel }
  >;
  readonly titleOf: (report: NoExcel) => string;
  /** Beside the button. */
  readonly willSay: (options: OptionValues) => string;
  /** There is nothing to make a file of. The tool says so itself. */
  readonly isBlocked: (sight: ExcelLook | undefined, options: OptionValues) => boolean;
}
