import * as mupdf from 'mupdf';
import type { MergeOptions, OnProgress } from '../engine.ts';
import { Copier } from './copier.ts';
import { Destinations } from './destinations.ts';
import { Form } from './form.ts';
import { PageLabels } from './labels.ts';
import { copyOutline, fileBookmark, writeOutline, type Bookmark } from './outline.ts';

/** One page of the new file: page "page" of source "source", turned by "rotation" degrees. */
export interface PagePlan {
  readonly source: number;
  readonly page: number;
  /** Clockwise, added to the rotation the page already has. */
  readonly rotation?: number;
}

/**
 * Makes one document from the given pages, in order, with their links, annotations, form fields,
 * bookmarks and page labels (docs/tools/pages.md). What only belongs to pages left out is left out
 * too. The result has no metadata: titles and authors describe the sources, and could give away
 * more than the user expects.
 */
export function assemblePdf(
  sources: readonly mupdf.PDFDocument[],
  plan: readonly PagePlan[],
  options: MergeOptions,
  onProgress: OnProgress = () => undefined,
): mupdf.PDFDocument {
  const target = new mupdf.PDFDocument();
  const destinations = new Destinations(target, sources);
  const form = new Form(target, sources);
  const labels = new PageLabels(target);
  const bookmarks: Bookmark[] = [];

  // Sources in the order their first page appears. Names that clash are settled in this order.
  const used = [...new Set(plan.map(({ source }) => source))].flatMap((index) => {
    const source = sources[index];
    if (source === undefined) return [];
    const { rewrite, isLeftBehind, copyNamed } = destinations.forSource(index);
    const part = {
      index,
      source,
      copyNamed,
      appearance: (value: string) => value,
      copier: undefined as unknown as Copier,
    };
    part.copier = new Copier(target, source, {
      destination: (value) => rewrite(value, part.copier),
      appearance: (value) => part.appearance(value),
      isLeftBehind: (value) => isLeftBehind(value, part.copier),
    });
    labels.read(index, source, part.copier);
    return [part];
  });
  const copiers = new Map(used.map((part) => [part.index, part.copier]));

  try {
    for (const [at, { source, page, rotation = 0 }] of plan.entries()) {
      const copier = copiers.get(source);
      if (copier === undefined || page < 0 || page >= copier.pageCount) continue;
      copier.copyPage(page, rotation);
      labels.place(source, page, target.countPages() - 1);
      const [before, after] = [percent(at, plan.length), percent(at + 1, plan.length)];
      if (after !== before) onProgress(after / 100);
    }
    // Links, fields and bookmarks can lead to any page, so they wait until all pages are there.
    for (const part of used) {
      const { index, source, copier } = part;
      part.appearance = form.mergeFonts(source, copier);
      copier.copyAnnotations();
      form.addFields(source, copier, part.appearance);
      part.copyNamed(copier);
      if (options.outline === 'none') continue;

      const own = copyOutline(source, copier);
      if (options.outline === 'nest') {
        const title = options.titles[index] ?? '';
        bookmarks.push(fileBookmark(target, title, copier.firstPage(), own));
      } else {
        bookmarks.push(...own);
      }
    }
  } finally {
    for (const { copier } of used) copier.destroy();
  }
  destinations.finish();
  form.finish();
  labels.finish();
  writeOutline(target, bookmarks);
  return target;
}

/** All pages of the sources, in order. */
export function mergePdfs(
  sources: readonly mupdf.PDFDocument[],
  options: MergeOptions,
  onProgress?: OnProgress,
): mupdf.PDFDocument {
  const plan = sources.flatMap((source, index) =>
    Array.from({ length: source.countPages() }, (_, page) => ({ source: index, page })),
  );
  return assemblePdf(sources, plan, options, onProgress);
}

const percent = (done: number, total: number) => Math.floor((done / total) * 100);
