import { createSays, type Locale, type ToolLabels } from '@pdf-tools/i18n/words';
import type { ExcelWish } from '@pdf-tools/pdf-core';
import type { RecognisedPage } from '@pdf-tools/reading';
import type { ExcelMode, ReadForWord, WordScanMode } from '@pdf-tools/ui';
import { excelMode } from '@pdf-tools/ui/excel.tsx';
import { resultName } from '../names.ts';
import { oneFile } from '../operations.ts';
import { betterLanguage, languageOfPart } from '../scan/other-language.ts';
import type { Loaded } from '../scan/read-first.ts';
import type { WorkspaceSetup } from '../workspace.ts';
import { doubtfulNumbers, readsOnce } from './scans.ts';

interface Excel {
  readonly mode: ExcelMode;
  readonly setup: Pick<WorkspaceSetup, 'lookAhead' | 'operate'>;
}

interface Read {
  readonly pages: readonly RecognisedPage[];
  readonly reading: ReadForWord | undefined;
  readonly share: number;
}
const none: Read = { pages: [], reading: undefined, share: 0 };

/** Whether the words are those of another language. Only a build with the page for scans has the words. */
function fitting({ languages }: ReadForWord, pages: readonly RecognisedPage[]) {
  if (!__SCAN_TABLES__) return {};
  const better = betterLanguage(pages, languages);
  if (better !== undefined) return { better };
  const part = languageOfPart(pages, languages);
  return part === undefined ? {} : { better: part, isPart: true as const };
}

/** How long the engine reads pages before it says what it found, in milliseconds. */
const LOOK_TIME = 250;

/**
 * Everything of the tool that makes Excel files. Loaded only by its own page, so that no other tool, and
 * no build without it, has any of it.
 */
export function startExcel(
  locale: Locale,
  labels: ToolLabels,
  scan?: { readonly mode: WordScanMode; readonly loaded: Loaded },
): Excel {
  const read = scan === undefined ? undefined : readsOnce(scan.loaded);
  const says = createSays(locale, labels.says);
  return {
    mode: excelMode(locale, labels, scan?.mode),
    setup: {
      lookAhead: {
        isDone: ({ tables }) => tables?.isDone === true,
        step: async (engine, id) => ({ tables: await engine.lookForTables(id, LOOK_TIME) }),
      },
      operate: async (engine, task, onProgress, signals) => {
        const { id, name } = oneFile(task);
        const what = task.options['what'] === 'rows' ? 'rows' : 'tables';
        const isOneSheet = what === 'tables' && task.options['sheets'] === 'one';
        // The engine puts the number of the page there.
        const wish: ExcelWish = {
          what,
          name: says('sheet', { page: '{page}' }),
          together: isOneSheet ? says('allTables') : undefined,
        };
        // Only the page for scans reads them, see docs/tools/scan-to-excel.md.
        const { pages, reading, share } = (await read?.(engine, id, onProgress, signals)) ?? none;
        const result = await engine.toExcel(id, wish, pages, (written) => {
          onProgress(share + written * (1 - share));
        });
        const more =
          reading === undefined
            ? {}
            : {
                reading: {
                  ...reading,
                  doubtful: doubtfulNumbers(pages),
                  ...fitting(reading, pages),
                },
              };
        if (result.outcome === 'nothing') return { report: { type: 'excel', ...result, ...more } };
        const { file, differs, tables, unsure, scans, forms, unreadable, sheets, byFile } = result;
        return {
          name: resultName(name, '.xlsx'),
          blob: file,
          report: {
            ...{ type: 'excel', outcome: 'done', what, sheets, byFile },
            ...{ tables, unsure, scans, forms, unreadable },
            differs: differs.map(({ page }) => page),
            ...more,
          },
        };
      },
    },
  };
}
