import { EngineError } from '@pdf-tools/pdf-core';
import { entryNames } from '@pdf-tools/pdf-core/zip/entry-names';
import { decodeName, saveName } from '@pdf-tools/pdf-core/zip/names';
import type { UnpackedReport } from '@pdf-tools/ui';
import type { ZipContents } from '@pdf-tools/ui/archive.tsx';
import type { LocalOperation, NamedBlob } from '../workspace.ts';
import { connectZip } from './connect.ts';

/** Reads what a ZIP says it holds. Nothing is taken out. */
export async function lookInto(file: File): Promise<ZipContents> {
  const end = new AbortController();
  try {
    const ask = await connectZip(end.signal);
    const answer = await ask({ list: file, password: undefined });
    if (!('entries' in answer)) throw new EngineError('engine-failure');
    return { entries: answer.entries.filter(({ isFolder }) => !isFolder) };
  } finally {
    end.abort();
  }
}

/** Takes out the files that were ticked. "limit" is what may come out in all, whatever the ZIP says. */
export function unpackWith(
  contentsOf: (file: File) => ZipContents | undefined,
  limit: number,
): LocalOperation {
  return async ({ files: [file], input: { archive } }, onProgress, signal) => {
    const contents = file && contentsOf(file);
    if (file === undefined || contents === undefined || archive?.picked === undefined)
      throw new Error('Nothing was chosen');
    const picked = new Set(archive.picked);
    const { password, encoding = 'utf-8' } = archive;
    const entries = contents.entries.filter(({ index }) => picked.has(index));
    const ask = await connectZip(signal);
    if (entries.some(({ locked }) => locked !== undefined)) {
      const answer = await ask({ list: file, password });
      if (!('opens' in answer) || !answer.opens) throw new EngineError('encrypted-needs-password');
    }
    const answer = await ask({ takeOut: file, entries, password, limit }, onProgress);
    if (!('out' in answer)) throw new EngineError('engine-failure');
    const names = entryNames(
      entries.map(({ name, isUtf8 }) => saveName(decodeName(name, isUtf8 ? 'utf-8' : encoding))),
    );
    const parts: NamedBlob[] = [];
    const problems: UnpackedReport['problems'][number][] = [];
    for (const [at, { file: blob, problem }] of answer.out.entries()) {
      const name = names[at] ?? '';
      if (blob !== undefined) parts.push({ name, blob });
      else problems.push({ name, problem: problem ?? 'damaged' });
    }
    const report: UnpackedReport = { type: 'unpacked', problems };
    // There is no ZIP of what came out of a ZIP. Each file is saved by itself.
    return parts.length === 0
      ? { report }
      : { parts, archive: { name: '', blob: new Blob(), report } };
  };
}
