import { EngineError } from '@pdf-tools/pdf-core';

/**
 * A folder that is dropped comes as a file too, and nothing but reading it tells. Said at once, not
 * after the work has begun.
 */
export async function mustBeFile(file: File): Promise<void> {
  try {
    await file.slice(0, 1).arrayBuffer();
  } catch {
    throw new EngineError('unsupported-file');
  }
}
