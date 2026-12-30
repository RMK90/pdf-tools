import { EngineError } from '@pdf-tools/pdf-core';
import { entryNames } from '@pdf-tools/pdf-core/zip/entry-names';
import {
  decodeName,
  guessEncoding,
  holdsLockedZip,
  saveName,
  type NameEncoding,
} from '@pdf-tools/pdf-core/zip/names';
import type { ZipEntry } from '@pdf-tools/pdf-core/zip/read';
import type { InsideReport, UnpackedReport, ZipName } from '@pdf-tools/ui';
import { MOST_ROWS, type ZipContents } from '@pdf-tools/ui/archive.tsx';
import type { LocalOperation, NamedBlob } from '../workspace.ts';
import { connectZip } from './connect.ts';
import type { TakenOut } from './messages.ts';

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
    const mostInside = holdsLockedZip(contents.entries, encoding) ? { mostInside: MOST_ROWS } : {};
    const answer = await ask(
      { takeOut: file, entries, password, limit, ...mostInside },
      onProgress,
    );
    if (!('out' in answer)) throw new EngineError('engine-failure');
    const { out, inside } = answer;
    const outer = sorted(entries, out, encoding);
    // The letters of the names inside are guessed, as they are for a list.
    const unsure = inside?.entries.filter(({ isUtf8 }) => !isUtf8).map(({ name }) => name) ?? [];
    const inner = inside && sorted(inside.entries, inside.out, guessEncoding(unsure));
    const { parts } = inside?.became === 'opened' && inner !== undefined ? inner : outer;
    const report: UnpackedReport = {
      type: 'unpacked',
      problems: [...outer.problems, ...(inner?.problems ?? [])],
      ...(inside && {
        inside: {
          became: inside.became,
          count: inside.count,
          shown: inside.entries.length,
          names: inner?.names ?? [],
        } satisfies InsideReport,
      }),
    };
    // There is no ZIP of what came out of a ZIP. Each file is saved by itself.
    return parts.length === 0
      ? { report }
      : { parts, archive: { name: '', blob: new Blob(), report } };
  };
}

/** What came out, under names to save it by, and what did not. */
function sorted(entries: readonly ZipEntry[], out: readonly TakenOut[], encoding: NameEncoding) {
  const read = (name: Uint8Array, isUtf8: boolean) => decodeName(name, isUtf8 ? 'utf-8' : encoding);
  const saved = entryNames(entries.map(({ name, isUtf8 }) => saveName(read(name, isUtf8))));
  const parts: NamedBlob[] = [];
  /** As the ZIP has them, of the same files. */
  const names: ZipName[] = [];
  const problems: UnpackedReport['problems'][number][] = [];
  for (const [at, { name: own, otherName: other, isUtf8 }] of entries.entries()) {
    const { file: blob, problem = 'damaged' } = out[at] ?? {};
    const name = saved[at] ?? '';
    if (blob === undefined) {
      problems.push({ name, problem });
      continue;
    }
    parts.push({ name, blob });
    const otherName = other && { otherName: read(other, isUtf8) };
    names.push({ name: read(own, isUtf8), ...otherName });
  }
  return { parts, names, problems };
}
