import { resultName } from '../names.ts';
import { oneFile } from '../operations.ts';
import type { Operation } from '../workspace.ts';
import { readFirst, type Loaded } from './read-first.ts';

/**
 * A Word file whose pages without text were read from their images first (docs/tools/scan-to-word.md). Whoever
 * stops the reading gets a file with the pages that were read. The others stay images in it.
 */
export const scanToWord =
  (loaded: Loaded): Operation =>
  async (engine, task, onProgress, signals) => {
    const { id, name } = oneFile(task);
    const { pages, reading, share } = await readFirst(loaded, engine, id, onProgress, signals);
    const result = await engine.toWord(id, pages, (written) => {
      onProgress(share + written * (1 - share));
    });
    const more = reading === undefined ? {} : { reading };
    if (result.outcome === 'nothing') return { report: { type: 'word', ...result, ...more } };
    const { file, differs, ...found } = result;
    return {
      name: resultName(name, '.docx'),
      blob: file,
      report: { type: 'word', ...found, differs: differs.map(({ page }) => page), ...more },
    };
  };
