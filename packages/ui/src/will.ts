import type { ToolRunner } from '@pdf-tools/tools';
import type { OptionValues, ToolState } from './model.ts';
import { keptPages } from './pages.ts';
import { outputParts } from './split-parts.ts';

/** What the main button will do, in a few words beside it. */
export type Will =
  | {
      readonly key: 'will.files' | 'will.pictures' | 'will.pages' | 'will.turned';
      readonly count: number;
    }
  /** Of a tool that says it with its own texts. */
  | { readonly says: string }
  | { readonly key: 'will.pdf' | 'will.text' | 'will.word' | 'will.compare' | 'will.picture' };

/** Undefined while that cannot be known. */
export function willDo(run: ToolRunner, state: ToolState, options: OptionValues): Will | undefined {
  const { files, pages } = state;
  if (files.length === 0 || files.some((entry) => entry.state.type !== 'ready')) return undefined;
  const count = files.length;
  const all = files.reduce(
    (sum, entry) => sum + (entry.state.type === 'ready' ? entry.state.pages : 0),
    0,
  );
  const several = (key: 'will.files' | 'will.pictures', of: number): Will =>
    of === 1 ? { key: key === 'will.files' ? 'will.pdf' : 'will.picture' } : { key, count: of };
  const kept = (choice: 'keep' | 'remove' | 'act' | 'some') =>
    pages === undefined ? 0 : keptPages(pages, choice).length;
  switch (run.operation) {
    case 'split':
      return pages && several('will.files', outputParts(pages.plan).length);
    case 'extract-pages':
      return options['separate'] === true
        ? several('will.files', kept('keep'))
        : { key: 'will.pages', count: kept('keep') };
    case 'delete-pages':
      return { key: 'will.pages', count: kept('remove') };
    case 'reorder':
      return { key: 'will.pages', count: kept('act') };
    case 'rotate':
      return {
        key: 'will.turned',
        count: pages?.items.filter(({ rotation }) => rotation !== 0).length ?? 0,
      };
    case 'merge':
    case 'images-to-pdf':
      return { key: 'will.pages', count: all };
    case 'pdf-to-images':
      return several('will.pictures', kept('some'));
    case 'convert-image':
    case 'compress-image':
      return several('will.pictures', count);
    case 'bates':
      return several('will.files', count);
    case 'resize-image':
    case 'crop-image':
      return { key: 'will.picture' };
    case 'pdf-to-text':
      return { key: 'will.text' };
    case 'pdf-to-word':
      return { key: 'will.word' };
    case 'compare':
      return { key: 'will.compare' };
    default:
      return { key: 'will.pdf' };
  }
}
