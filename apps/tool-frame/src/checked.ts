import {
  EngineError,
  type DocumentId,
  type Promised,
  type RemoteEngine,
} from '@pdf-tools/pdf-core';

/**
 * A tool that promises to take something out hands a file over only after this (D-181): the finished
 * file is read again by code that shares nothing with the code that made it.
 */
export async function checked(
  engine: Pick<RemoteEngine, 'lookAgain'>,
  file: Blob,
  promised: Promised,
  /** The open file that it was made of, and whose password it has. */
  like?: DocumentId,
): Promise<void> {
  const left = await engine.lookAgain([{ file, promised }], like);
  if (left.length > 0) throw new EngineError('still-there');
}
