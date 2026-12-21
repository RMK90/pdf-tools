import type { MergeOptions } from '@pdf-tools/pdf-core';
import type { ToolRunner } from '@pdf-tools/tools';
import type { Operation, Task } from './workspace.ts';

/** Merging is followed by saving, which cannot report how far it is. */
const SHARE_OF_MERGING = 0.9;

/** The work of each tool, by the name in its registry entry. */
export const operations: Readonly<Record<ToolRunner['operation'], Operation>> = {
  merge: async (engine, task, onProgress) => {
    const merged = await engine.merge(task.ids, mergeOptions(task), (share) => {
      onProgress(share * SHARE_OF_MERGING);
    });
    const result = await engine.save(merged);
    await engine.close(merged);
    return result;
  },
};

function mergeOptions({ options: { outline }, names }: Task): MergeOptions {
  if (outline === 'none') return { outline };
  if (outline === 'nest') {
    return { outline, titles: names.map((name) => name.replace(/\.pdf$/i, '')) };
  }
  return { outline: 'keep' };
}
