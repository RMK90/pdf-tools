import { readPages, textOf } from '@pdf-tools/reading';
import type { DocumentId, Engine, FileText, OnProgress } from '../engine.ts';

/** The engine knows where letters stand, packages/reading in which order they are read. */
export function readText(
  engine: Pick<Engine, 'pageCount' | 'letters'>,
  id: DocumentId,
  onProgress?: OnProgress,
): FileText {
  const count = engine.pageCount(id);
  let said = 0;
  function* letters() {
    for (let page = 0; page < count; page++) {
      yield engine.letters(id, page);
      const percent = Math.floor(((page + 1) / count) * 100);
      if (percent > said) onProgress?.((said = percent) / 100);
    }
  }
  const pages = readPages(letters()).map(textOf);
  return {
    pages,
    unreadable: pages.reduce((sum, text) => sum + (text.match(NO_MEANING)?.length ?? 0), 0),
  };
}

/** What the engine gives for a letter without a meaning, and signs that only one font knows. */
const NO_MEANING = /[\uFFFD\uE000-\uF8FF]/g;
