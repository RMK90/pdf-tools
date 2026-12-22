import type { DocumentId, MergeOptions, OnProgress, RemoteEngine } from '@pdf-tools/pdf-core';
import type { ToolRunner } from '@pdf-tools/tools';
import { keptPages, type PageChoice, type PageItem } from '@pdf-tools/ui';
import { resultName } from './names.ts';
import { partSuffix, splitGroups, type SplitOptions } from './split-plan.ts';
import type { NamedBlob, Operation, Output, Task } from './workspace.ts';

/** Making a document is followed by saving it, which cannot report how far it is. */
const SHARE_OF_MAKING = 0.9;

/** The work of each tool, by the name in its registry entry. */
export const operations: Readonly<Record<ToolRunner['operation'], Operation>> = {
  merge: async (engine, task, onProgress) => {
    const merged = await engine.merge(task.ids, mergeOptions(task), (share) => {
      onProgress(share * SHARE_OF_MAKING);
    });
    return { name: 'merged.pdf', blob: await saveAndClose(engine, merged) };
  },

  split: async (engine, task, onProgress) => {
    const { id, name, pages } = onePdf(task);
    const groups = splitGroups(task.options as unknown as SplitOptions, {
      count: pages.items.length,
      rangeText: pages.rangeText,
      chapters: pages.chapters,
    });
    const parts = await eachPart(engine, id, groups, onProgress, (group) =>
      resultName(name, partSuffix(group)),
    );
    return together(engine, parts, resultName(name, '-split.zip'));
  },

  'extract-pages': async (engine, task, onProgress) => {
    const { id, name } = onePdf(task);
    const kept = keep(task, 'keep');
    if (task.options['separate'] !== true || kept.length === 1) {
      const suffix =
        kept.length === 1 ? partSuffix(kept.map(({ page }) => page)) : '-extracted.pdf';
      return { name: resultName(name, suffix), blob: await make(engine, id, kept, onProgress) };
    }
    const groups = kept.map(({ page }) => [page]);
    const parts = await eachPart(engine, id, groups, onProgress, (group) =>
      resultName(name, partSuffix(group)),
    );
    return together(engine, parts, resultName(name, '-extracted.zip'));
  },

  'delete-pages': (engine, task, onProgress) =>
    single(engine, task, 'remove', '-pages-deleted.pdf', onProgress),
  reorder: (engine, task, onProgress) => single(engine, task, 'act', '-reordered.pdf', onProgress),
  rotate: (engine, task, onProgress) => single(engine, task, 'act', '-rotated.pdf', onProgress),
};

/** The tools for pages take one file, whose pages are known once it is open. */
function onePdf({ ids: [id], names: [name], pages }: Task) {
  if (id === undefined || name === undefined || pages === undefined) {
    throw new Error('A tool for pages needs one open file');
  }
  return { id, name, pages };
}

function keep(task: Task, choice: PageChoice): readonly PageItem[] {
  const kept = keptPages(onePdf(task).pages, choice);
  // The button is not offered without a page to keep.
  if (kept.length === 0) throw new Error('No page is left');
  return kept;
}

async function single(
  engine: RemoteEngine,
  task: Task,
  choice: PageChoice,
  suffix: string,
  onProgress: OnProgress,
): Promise<Output> {
  const { id, name } = onePdf(task);
  const blob = await make(engine, id, keep(task, choice), onProgress);
  return { name: resultName(name, suffix), blob };
}

/** A new document of the given pages, saved. Bookmarks to the pages kept stay. */
async function make(
  engine: RemoteEngine,
  document: DocumentId,
  pages: readonly PageItem[],
  onProgress?: OnProgress,
): Promise<Blob> {
  const picks = pages.map(({ page, rotation }) => ({ document, page, rotation }));
  const made = await engine.assemble(picks, { outline: 'keep' }, (share) => {
    onProgress?.(share * SHARE_OF_MAKING);
  });
  return saveAndClose(engine, made);
}

/** One document per group of pages, each saved and closed before the next is made. */
async function eachPart(
  engine: RemoteEngine,
  document: DocumentId,
  groups: readonly (readonly number[])[],
  onProgress: OnProgress,
  nameOf: (group: readonly number[]) => string,
): Promise<NamedBlob[]> {
  const parts: NamedBlob[] = [];
  for (const group of groups) {
    const blob = await make(
      engine,
      document,
      group.map((page) => ({ page, rotation: 0 })),
    );
    parts.push({ name: nameOf(group), blob });
    onProgress((parts.length / groups.length) * SHARE_OF_MAKING);
  }
  return parts;
}

/** Several files come with a ZIP of them all, made in the worker. One file comes alone. */
async function together(
  engine: RemoteEngine,
  parts: readonly NamedBlob[],
  archiveName: string,
): Promise<Output> {
  const [only] = parts;
  if (parts.length === 1 && only !== undefined) return only;
  const blob = await engine.archive(parts.map(({ name, blob: file }) => ({ name, file })));
  return { parts, archive: { name: archiveName, blob } };
}

async function saveAndClose(engine: RemoteEngine, document: DocumentId): Promise<Blob> {
  try {
    return await engine.save(document);
  } finally {
    await engine.close(document);
  }
}

function mergeOptions({ options: { outline }, names }: Task): MergeOptions {
  if (outline === 'none') return { outline };
  if (outline === 'nest') {
    return { outline, titles: names.map((name) => name.replace(/\.pdf$/i, '')) };
  }
  return { outline: 'keep' };
}
