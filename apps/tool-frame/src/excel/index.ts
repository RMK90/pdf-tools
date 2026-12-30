import { createSays, type Locale, type ToolLabels } from '@pdf-tools/i18n/words';
import type { ExcelWish } from '@pdf-tools/pdf-core';
import type { ExcelMode } from '@pdf-tools/ui';
import { excelMode } from '@pdf-tools/ui/excel.tsx';
import { resultName } from '../names.ts';
import { oneFile } from '../operations.ts';
import type { WorkspaceSetup } from '../workspace.ts';

interface Excel {
  readonly mode: ExcelMode;
  readonly setup: Pick<WorkspaceSetup, 'lookAhead' | 'operate'>;
}

/** How long the engine reads pages before it says what it found, in milliseconds. */
const LOOK_TIME = 250;

/**
 * Everything of the tool that makes Excel files. Loaded only by its own page, so that no other tool, and
 * no build without it, has any of it.
 */
export function startExcel(locale: Locale, labels: ToolLabels): Excel {
  const says = createSays(locale, labels.says);
  return {
    mode: excelMode(locale, labels),
    setup: {
      lookAhead: {
        isDone: ({ tables }) => tables?.isDone === true,
        step: async (engine, id) => ({ tables: await engine.lookForTables(id, LOOK_TIME) }),
      },
      operate: async (engine, task, onProgress) => {
        const { id, name } = oneFile(task);
        const what = task.options['what'] === 'rows' ? 'rows' : 'tables';
        const isOneSheet = what === 'tables' && task.options['sheets'] === 'one';
        // The engine puts the number of the page there.
        const wish: ExcelWish = {
          what,
          name: says('sheet', { page: '{page}' }),
          together: isOneSheet ? says('allTables') : undefined,
        };
        const result = await engine.toExcel(id, wish, onProgress);
        if (result.outcome === 'nothing') return { report: { type: 'excel', ...result } };
        const { file, differs, tables, unsure, scans, forms, unreadable, sheets, byFile } = result;
        return {
          name: resultName(name, '.xlsx'),
          blob: file,
          report: {
            ...{ type: 'excel', outcome: 'done', what, sheets, byFile },
            ...{ tables, unsure, scans, forms, unreadable },
            differs: differs.map(({ page }) => page),
          },
        };
      },
    },
  };
}
