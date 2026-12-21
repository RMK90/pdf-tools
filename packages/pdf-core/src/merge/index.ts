import * as mupdf from 'mupdf';
import type { MergeOptions, OnProgress } from '../engine.ts';
import { Copier } from './copier.ts';
import { Destinations } from './destinations.ts';
import { Form } from './form.ts';
import { PageLabels } from './labels.ts';
import { copyOutline, fileBookmark, writeOutline, type Bookmark } from './outline.ts';

/**
 * Makes one document from all pages of the sources, in order, with their links, annotations, form
 * fields, bookmarks and page labels. The result has no metadata: titles and authors describe the
 * sources, and could give away more than the user expects.
 */
export function mergePdfs(
  sources: readonly mupdf.PDFDocument[],
  options: MergeOptions,
  onProgress: OnProgress = () => undefined,
): mupdf.PDFDocument {
  const target = new mupdf.PDFDocument();
  const destinations = new Destinations(target, sources);
  const form = new Form(target, sources);
  const labels = new PageLabels(target);
  const bookmarks: Bookmark[] = [];

  const totalPages = sources.reduce((sum, source) => sum + source.countPages(), 0);
  let donePages = 0;
  const onPage = () => {
    const before = percent(donePages, totalPages);
    const after = percent(++donePages, totalPages);
    if (after !== before) onProgress(after / 100);
  };

  for (const [index, source] of sources.entries()) {
    const offset = target.countPages();
    const { rewrite, copyNamed } = destinations.forSource(index);
    let appearance = (value: string) => value;
    const copier: Copier = new Copier(target, source, {
      destination: (value) => rewrite(value, copier),
      appearance: (value) => appearance(value),
    });
    try {
      copier.copyPages(onPage);
      appearance = form.mergeFonts(source, copier);
      copier.copyAnnotations();
      form.addFields(source, copier, appearance);
      copyNamed(copier);
      labels.add(source, copier, offset);
      if (options.outline === 'none') continue;

      const own = copyOutline(source, copier);
      if (options.outline === 'nest') {
        const title = options.titles[index] ?? '';
        bookmarks.push(fileBookmark(target, title, copier.page(0), own));
      } else {
        bookmarks.push(...own);
      }
    } finally {
      copier.destroy();
    }
  }
  destinations.finish();
  form.finish();
  labels.finish();
  writeOutline(target, bookmarks);
  return target;
}

const percent = (done: number, total: number) => Math.floor((done / total) * 100);
