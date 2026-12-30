import { EngineError } from '@pdf-tools/pdf-core';

/**
 * A folder that is dropped comes as a file too, and nothing but reading it tells. Said at once, not
 * after the work has begun. A folder never has a type, so of most files nothing is read. An empty file is
 * read whole: a part of nothing can always be read, also of a folder, which is empty on Windows.
 */
export async function mustBeFile(file: File): Promise<void> {
  if (file.type !== '') return;
  try {
    await (file.size === 0 ? file : file.slice(0, 1)).arrayBuffer();
  } catch {
    throw new EngineError('unsupported-file');
  }
}
