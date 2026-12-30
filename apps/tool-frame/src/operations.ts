import {
  EngineError,
  isPageText,
  type CompressPreset,
  type DocumentId,
  type OnProgress,
  type RemoteEngine,
  type PageText,
  type SaveOptions,
  type Thing,
  type Trace,
} from '@pdf-tools/pdf-core';
import type { ToolRunner } from '@pdf-tools/tools';
import { batesFirsts, keptPages, outputParts, type PageChoice, type PageItem } from '@pdf-tools/ui';
import { targetBytes } from './compress-plan.ts';
import { planCrops } from './cropping.ts';
import { checked } from './checked.ts';
import { resultName } from './names.ts';
import { pageSuffix, partSuffix } from './split-plan.ts';
import { compressImage, convertImage, cropImage } from './pictures/batch.ts';
import { hasCanvasInWorkers, keepEncoder, prepare } from './pictures/connect.ts';
import { imagesToPdf, resizeImage } from './pictures/operations.ts';
import { batesStamps, stampPlanners, type StampPlanner } from './stamping.ts';
import type { LocalOperation, NamedBlob, Output, Task, WorkspaceSetup } from './workspace.ts';

/** Making a document is followed by saving it, which cannot report how far it is. */
const SHARE_OF_MAKING = 0.9;

/**
 * The work of each tool, by the name in its registry entry. That of "ocr" comes with its languages, from
 * "scan", and those for ZIP files from "archives".
 */
export const operations: Readonly<
  Record<
    Exclude<ToolRunner['operation'], 'ocr' | 'pdf-to-excel' | 'edit-pdf' | 'zip' | 'unzip'>,
    WorkspaceSetup['operate']
  >
> = {
  'images-to-pdf': imagesToPdf,
  'resize-image': { local: resizeImage, prepare: keepEncoder },
  'convert-image': withPictures(convertImage, true),
  'compress-image': withPictures(compressImage),

  'pdf-to-images': async (engine, task, onProgress) => {
    const { id, name, pages } = onePdf(task);
    const format = task.options['format'] === 'png' ? 'png' : 'jpg';
    const dpi = Number(task.options['dpi']);
    const wanted = keptPages(pages, 'some');
    const parts: NamedBlob[] = [];
    // One after another, so that only one page at a time is in memory as pixels.
    for (const { page } of wanted) {
      const blob = await engine.renderPicture(id, page, { format, dpi });
      parts.push({ name: resultName(name, pageSuffix([page], format)), blob });
      onProgress((parts.length / wanted.length) * SHARE_OF_MAKING);
    }
    return together(engine, parts, resultName(name, '-images.zip'));
  },

  merge: async (engine, task, onProgress) => {
    // Bookmarks are always kept (D-040).
    const merged = await engine.merge(task.ids, { outline: 'keep' }, (share) => {
      onProgress(share * SHARE_OF_MAKING);
    });
    return { name: 'merged.pdf', blob: await saveAndClose(engine, merged) };
  },

  split: async (engine, task, onProgress) => {
    const { id, name, pages } = onePdf(task);
    const groups = outputParts(pages.plan);
    // The button is not offered until a part has pages.
    if (groups.length === 0) throw new Error('A split needs a part with pages');
    const parts = await eachPart(engine, id, groups, onProgress, (_, index) =>
      resultName(name, partSuffix(index, groups.length)),
    );
    return together(engine, parts, resultName(name, '-split.zip'));
  },

  'extract-pages': async (engine, task, onProgress) => {
    const { id, name } = onePdf(task);
    const kept = keep(task, 'keep');
    if (task.options['separate'] !== true || kept.length === 1) {
      const suffix =
        kept.length === 1 ? pageSuffix(kept.map(({ page }) => page)) : '-extracted.pdf';
      return { name: resultName(name, suffix), blob: await make(engine, id, kept, onProgress) };
    }
    const groups = kept.map(({ page }) => [page]);
    const parts = await eachPart(engine, id, groups, onProgress, (group) =>
      resultName(name, pageSuffix(group)),
    );
    return together(engine, parts, resultName(name, '-extracted.zip'));
  },

  'delete-pages': (engine, task, onProgress) =>
    single(engine, task, 'remove', '-pages-deleted.pdf', onProgress),
  reorder: (engine, task, onProgress) => single(engine, task, 'act', '-reordered.pdf', onProgress),
  rotate: (engine, task, onProgress) => single(engine, task, 'act', '-rotated.pdf', onProgress),

  protect: async (engine, task) => {
    const { id, name } = oneFile(task);
    const { options, input } = task;
    const { newPassword: password } = input;
    // The interface does not start without one.
    if (password === undefined) throw new Error('Protecting needs a password');
    const forbid = {
      print: options['noPrinting'] === true,
      copy: options['noCopying'] === true,
      edit: options['noEditing'] === true,
    };
    return {
      name: resultName(name, '-protected.pdf'),
      blob: await engine.protect(id, { password, forbid }),
    };
  },

  unlock: async (engine, task) => {
    const { id, name } = oneFile(task);
    const { file, had } = await engine.unlock(id);
    if (had !== 'nothing') await checked(engine, file, { without: ['password'] });
    return { name: resultName(name, '-unlocked.pdf'), blob: file, report: { type: 'unlock', had } };
  },

  sign: (engine, task, onProgress) => placed(engine, task, '-signed.pdf', onProgress),
  'add-text': (engine, task, onProgress) => placed(engine, task, '-text-added.pdf', onProgress),

  watermark: (engine, task, onProgress) =>
    stamped(engine, task, stampPlanners.watermark, '-watermarked.pdf', onProgress),
  'page-numbers': (engine, task, onProgress) =>
    stamped(engine, task, stampPlanners['page-numbers'], '-numbered.pdf', onProgress),
  'header-footer': (engine, task, onProgress) =>
    stamped(engine, task, stampPlanners['header-footer'], '-header-footer.pdf', onProgress),

  bates: async (engine, { ids, names, options }, onProgress) => {
    const shapes = await Promise.all(ids.map((id) => engine.pageSizes(id)));
    const firsts = batesFirsts(
      Number(options['start']),
      shapes.map(({ length }) => length),
    );
    const all = shapes.reduce((sum, { length }) => sum + length, 0);
    const parts: NamedBlob[] = [];
    let done = 0;
    // One after another, so that only one copy at a time is in the engine.
    for (const [index, id] of ids.entries()) {
      const pages = (shapes[index] ?? []).map(([width, height]) => ({ width, height }));
      const { contents, places } = batesStamps(options, firsts[index] ?? 0, pages);
      const copy = await engine.stamp(id, contents, places, (share) => {
        onProgress(((done + share * pages.length) / all) * SHARE_OF_MAKING);
      });
      const blob = await saveAndClose(engine, copy, { protectLike: id });
      parts.push({ name: resultName(names[index] ?? '', '-numbered.pdf'), blob });
      done += pages.length;
    }
    return together(engine, parts, 'numbered-files.zip');
  },

  'fill-form': async (engine, task) => {
    const flatten = task.options['flatten'] === true;
    return changed(engine, task, '-filled.pdf', (id) =>
      engine.fillForm(id, task.input.formValues ?? {}, { flatten }),
    );
  },

  flatten: async (engine, task) => {
    const what = task.options['what'];
    return changed(engine, task, '-flattened.pdf', (id) =>
      engine.flatten(id, { forms: what !== 'comments', annotations: what !== 'forms' }),
    );
  },

  crop: async (engine, task, onProgress) => {
    const { id, pages } = onePdf(task);
    const { crops, report } = await planCrops(engine, id, task, pages, (share) => {
      onProgress(share * SHARE_OF_MAKING);
    });
    const done = await changed(engine, task, '-cropped.pdf', (copyOf) =>
      engine.crop(copyOf, crops),
    );
    return { ...done, report };
  },

  metadata: async (engine, task) => {
    const { options, input } = task;
    const properties = options['what'] === 'remove' ? 'remove' : input.properties;
    // The interface shows them before it can start.
    if (properties === undefined) throw new Error('There is nothing to write');
    const done = await changed(engine, task, '-properties.pdf', (id) =>
      engine.setProperties(id, properties),
    );
    await checked(
      engine,
      done.blob,
      properties === 'remove'
        ? { without: ['properties', 'private-notes', 'versions'] }
        : { without: ['versions'], says: properties },
      oneFile(task).id,
    );
    return done;
  },

  'crop-image': withPictures(cropImage, true),

  'pdf-to-text': async (engine, task, onProgress) => {
    const { id, name } = oneFile(task);
    const { pages, unreadable } = await engine.readText(id, onProgress);
    const without = pages.flatMap((text, page) => (text === '' ? [page] : []));
    if (without.length === pages.length) return { report: { type: 'text', outcome: 'none' } };
    // An empty line between pages.
    const text = pages.filter((page) => page !== '').join('\n\n');
    return {
      name: resultName(name, '.txt'),
      blob: new Blob([text, '\n'], { type: 'text/plain;charset=utf-8' }),
      report: { type: 'text', outcome: 'found', text, without, unreadable },
    };
  },

  compare: async (engine, { ids: [before, after] }, onProgress) => {
    if (before === undefined || after === undefined) throw new Error('Comparing needs two files');
    return { report: { type: 'compare', ...(await engine.compare(before, after, onProgress)) } };
  },

  redact: async (engine, task, onProgress) => {
    const { id, name } = oneFile(task);
    const colour = task.options['colour'] === 'white' ? 'white' : 'black';
    const result = await engine.redact(id, task.input.marks ?? [], { colour }, onProgress);
    if (result.outcome === 'refused') return { report: { type: 'redact', ...result } };
    const { file, ...found } = result;
    await checked(engine, file, { without: REDACTED }, id);
    return {
      name: resultName(name, '-redacted.pdf'),
      blob: file,
      report: { type: 'redact', ...found },
    };
  },

  inspect: async (engine, task, onProgress) => {
    const { id, name } = oneFile(task);
    const { things = [], stays = [] } = task.input;
    const result = await engine.cleanCopy(id, things, onProgress);
    if (result.outcome === 'refused') return { report: { type: 'inspect', ...result } };
    const { file, ...done } = result;
    // Text is no entry of the file. The engine looked for it again itself.
    const without = things.filter((thing): thing is Exclude<Thing, PageText> => !isPageText(thing));
    await checked(engine, file, { without }, id);
    return {
      name: resultName(name, '-clean.pdf'),
      blob: file,
      report: { type: 'inspect', stays, ...done },
    };
  },

  /** The engine opens the copy again and compares it with the file itself, so "checked" is not needed. */
  'repair-arabic': async (engine, task, onProgress) => {
    const { id, name } = oneFile(task);
    const result = await engine.repairArabic(id, onProgress);
    const { outcome } = result;
    if (outcome !== 'done') return { report: { type: 'letters', outcome } };
    const { file, repairs, unreadable, wasSigned } = result;
    return {
      name: resultName(name, '-arabic.pdf'),
      blob: file,
      report: { type: 'letters', outcome, repairs, unreadable, wasSigned },
    };
  },

  /** The engine checks the file itself, with code that shares nothing with what wrote it. */
  'pdf-to-word': async (engine, task, onProgress) => {
    const { id, name } = oneFile(task);
    const keepsLayout = task.options['result'] === 'layout';
    const result = await (keepsLayout ? engine.toWordWithLayout : engine.toWord)(
      id,
      [],
      onProgress,
    );
    if (result.outcome === 'nothing') return { report: { type: 'word', ...result } };
    const { file, differs, ...found } = result;
    return {
      name: resultName(name, '.docx'),
      blob: file,
      report: {
        type: 'word',
        ...found,
        ...(keepsLayout ? { keepsLayout } : {}),
        differs: differs.map(({ page }) => page),
      },
    };
  },

  repair: async (engine, task, onProgress) => {
    const { id, name } = oneFile(task);
    const result = await engine.repair(id, onProgress);
    if (!('file' in result)) return { report: { type: 'repair', ...result } };
    const { file, ...found } = result;
    return {
      name: resultName(name, '-repaired.pdf'),
      blob: file,
      report: { type: 'repair', ...found },
    };
  },

  compress: async (engine, task, onProgress) => {
    const { id, name, size } = oneFile(task);
    const original = await firstPage(engine, id);
    const { file, unchanged, preview } = await engine.compress(
      id,
      { preset: presetOf(task.options['preset']), ...extras(task), preview: PREVIEW_SIZE },
      onProgress,
    );
    await checkStripped(engine, task, file);
    const report = { before: size, unchanged, original, result: preview };
    return { name: resultName(name, '-compressed.pdf'), blob: file, report };
  },

  'compress-to-size': async (engine, task, onProgress) => {
    const { id, name, size } = oneFile(task);
    const target = targetBytes(task.options);
    const original = await firstPage(engine, id);
    const rasterise = task.options['rasterise'] === true;
    const result = await engine.compressToSize(
      id,
      { target, ...extras(task), rasterise, preview: PREVIEW_SIZE },
      onProgress,
    );
    const { file, unchanged, reached, rasterised, preview } = result;
    await checkStripped(engine, task, file);
    const report = {
      before: size,
      unchanged,
      target,
      reached,
      rasterised,
      original,
      result: preview,
    };
    return { name: resultName(name, '-compressed.pdf'), blob: file, report };
  },
};

/** What the page of "redact" says is always removed. */
const REDACTED = [
  'properties',
  'private-notes',
  'thumbnails',
  'attachments',
  'scripts',
  'launch',
  'submit',
  'versions',
  'labels',
] as const satisfies readonly Trace[];

/** With the option for it, compressing promises the same as removing the properties. */
async function checkStripped(engine: RemoteEngine, task: Task, file: Blob): Promise<void> {
  if (task.options['stripMetadata'] !== true) return;
  const without = ['properties', 'private-notes'] as const;
  await checked(engine, file, { without }, oneFile(task).id);
}

/** Work on pictures. Its worker and the encoder for JPG are loaded only by the tools that need them. */
function withPictures(local: LocalOperation, writesJpeg = false): WorkspaceSetup['operate'] {
  return {
    local,
    prepare: () => Promise.all([prepare(), writesJpeg ? keepEncoder() : undefined]),
    isApart: hasCanvasInWorkers,
  };
}

/** Puts what people placed on the pages, each thing where they left it. */
export async function placed(
  engine: RemoteEngine,
  task: Task,
  suffix: string,
  onProgress: OnProgress,
): Promise<NamedBlob> {
  return stampedCopy(engine, task, suffix, task.input.stamps, onProgress);
}

/** Puts what the options say on the pages. */
async function stamped(
  engine: RemoteEngine,
  task: Task,
  plan: StampPlanner,
  suffix: string,
  onProgress: OnProgress,
): Promise<NamedBlob> {
  const { options, input } = task;
  const stamps = await plan(engine, { options, input, pages: onePdf(task).pages });
  return stampedCopy(engine, task, suffix, stamps, onProgress);
}

function stampedCopy(
  engine: RemoteEngine,
  task: Task,
  suffix: string,
  { contents, places }: NonNullable<Task['input']['stamps']> = { contents: [], places: [] },
  onProgress: OnProgress,
): Promise<NamedBlob> {
  return changed(engine, task, suffix, (id) =>
    engine.stamp(id, contents, places, (share) => {
      onProgress(share * SHARE_OF_MAKING);
    }),
  );
}

/** A changed copy of the one file, saved by the password rule (D-043). */
async function changed(
  engine: RemoteEngine,
  task: Task,
  suffix: string,
  change: (id: DocumentId) => Promise<DocumentId>,
): Promise<NamedBlob> {
  const { id, name } = oneFile(task);
  const blob = await saveAndClose(engine, await change(id), { protectLike: id });
  return { name: resultName(name, suffix), blob };
}

/** Longest side of the pictures of the first page before and after, in pixels. */
const PREVIEW_SIZE = 240;

const PRESETS = ['light', 'balanced', 'strong'] as const;
const presetOf = (value: unknown): CompressPreset =>
  PRESETS.find((preset) => preset === value) ?? 'balanced';

const extras = ({ options }: Task) => ({
  grayscale: options['grayscale'] === true,
  stripMetadata: options['stripMetadata'] === true,
});

/** A page that cannot be drawn leaves its picture out, not the result. */
const firstPage = (engine: RemoteEngine, id: DocumentId) =>
  engine.renderPage(id, 0, { fit: PREVIEW_SIZE }).catch(() => undefined);

export function oneFile({ ids: [id], names: [name], sizes: [size] }: Task) {
  if (id === undefined || name === undefined || size === undefined) {
    throw new Error('This tool needs one open file');
  }
  return { id, name, size };
}

/** The tools for pages take one file, whose pages are known once it is open. */
export function onePdf({ ids: [id], names: [name], pages }: Task) {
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

/**
 * A new document of the given pages, saved. Bookmarks to the pages kept stay. Protected with the
 * password of the file if it needed one (D-043).
 */
const make = (
  engine: RemoteEngine,
  document: DocumentId,
  pages: readonly PageItem[],
  onProgress?: OnProgress,
): Promise<Blob> => makeFrom(engine, document, pages, { like: document, onProgress });

/** The same from a copy that something was written into. The password is that of the file itself. */
export async function makeFrom(
  engine: RemoteEngine,
  document: DocumentId,
  pages: readonly PageItem[],
  { like, onProgress }: { readonly like: DocumentId; readonly onProgress: OnProgress | undefined },
): Promise<Blob> {
  const picks = pages.map(({ page, rotation }) => ({ document, page, rotation }));
  const made = await engine.assemble(picks, { outline: 'keep' }, (share) => {
    onProgress?.(share * SHARE_OF_MAKING);
  });
  const blob = await saveAndClose(engine, made, { protectLike: like });
  await checked(engine, blob, { pages: pages.length }, like);
  return blob;
}

/** One file per group of pages. */
async function eachPart(
  engine: RemoteEngine,
  document: DocumentId,
  groups: readonly (readonly number[])[],
  onProgress: OnProgress,
  nameOf: (group: readonly number[], index: number) => string,
): Promise<NamedBlob[]> {
  const blobs = await engine.assembleEach(document, groups, (share) => {
    onProgress(share * SHARE_OF_MAKING);
  });
  const files = blobs.map((file, at) => ({ file, promised: { pages: groups[at]?.length ?? 0 } }));
  if ((await engine.lookAgain(files, document)).length > 0) throw new EngineError('still-there');
  return blobs.map((blob, index) => ({ name: nameOf(groups[index] ?? [], index), blob }));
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

async function saveAndClose(
  engine: RemoteEngine,
  document: DocumentId,
  options?: SaveOptions,
): Promise<Blob> {
  try {
    return await engine.save(document, options);
  } finally {
    await engine.close(document);
  }
}
