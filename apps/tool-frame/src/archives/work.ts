import { EngineError } from '@pdf-tools/pdf-core';
import {
  checksumOf,
  opensWith,
  readZip,
  takeOut,
  ZipError,
  type ZipEntry,
} from '@pdf-tools/pdf-core/zip/read';
import { entryNames } from '@pdf-tools/pdf-core/zip/entry-names';
import { writeZip } from '@pdf-tools/pdf-core/zip/write';
import type { Inside, TakenOut, ZipAnswer, ZipRequest } from './messages.ts';

/** What the worker does, apart from it, so that a test can ask the same. */
export async function answerZip(
  request: ZipRequest,
  onShare: (share: number) => void,
): Promise<ZipAnswer> {
  try {
    if ('pack' in request) {
      const { pack, password, inner } = request;
      const [first, second] = inner === undefined ? [1, 0] : [0.5, 0.5];
      const zip = await writeZip(pack, {
        password: inner === undefined ? password : undefined,
        onProgress: (share) => {
          onShare(share * first);
        },
      });
      const sizes = (await readZip(zip)).map((entry) => entry.packed);
      if (inner === undefined) return { packed: zip, sizes };
      // Without a day: that of the ZIP inside would only say when it was packed.
      const packed = await writeZip([{ name: inner, file: zip }], {
        password,
        onProgress: (share) => {
          onShare(first + share * second);
        },
      });
      return { packed, sizes };
    }
    if ('check' in request) return { isRight: await isRight(request, onShare) };
    if ('list' in request) {
      const { list, password } = request;
      const entries = await readZip(list);
      const isLocked = entries.some(({ locked }) => locked !== undefined);
      const opens =
        !isLocked ||
        (password !== undefined && (await opensWith(list, entries, password, Infinity)));
      return { entries, isLocked, opens };
    }
    const { mostInside, limit } = request;
    if (mostInside === undefined) return { out: await allOf(request, onShare) };
    const out = await allOf(request, (share) => {
      onShare(share / 2);
    });
    const [zip] = out;
    if (zip?.file === undefined) return { out };
    const inside = await openInside(zip.file, limit - zip.file.size, mostInside, (share) => {
      onShare((1 + share) / 2);
    });
    return { out, inside };
  } catch (error) {
    if (error instanceof ZipError) return { error: error.problem };
    const isTooLarge = error instanceof EngineError && error.code === 'too-large';
    return { error: isTooLarge ? 'too-large' : 'engine-failure' };
  }
}

/** Every file is there once, under its name, and the same byte for byte. Hidden names: both ZIPs are opened. */
async function isRight(
  { check, files, password, inner }: Extract<ZipRequest, { readonly check: Blob }>,
  onShare: (share: number) => void,
): Promise<boolean> {
  if (inner !== undefined) {
    const [entry, ...others] = await readZip(check);
    if (entry === undefined || others.length > 0 || password === undefined) return false;
    const isNamed = new TextDecoder().decode(entry.name) === inner;
    const isFree = entry.problem === undefined && entry.otherName === undefined;
    if (!isNamed || !isFree || entry.locked === undefined) return false;
    const inside = await takeOut(check, entry, { password, limit: Infinity });
    return isRight({ check: inside, files, password: undefined }, onShare);
  }
  const entries = await readZip(check);
  const names = entryNames(files.map(({ name }) => name));
  if (entries.length !== files.length) return false;
  for (const [index, entry] of entries.entries()) {
    const source = files[index]?.file;
    const isNamed = new TextDecoder().decode(entry.name) === names[index];
    const isFree = entry.problem === undefined && entry.otherName === undefined;
    if (source === undefined || !isNamed || !isFree) return false;
    if ((password !== undefined) !== (entry.locked !== undefined)) return false;
    const out = await takeOut(check, entry, { password, limit: Infinity });
    if (out.size !== source.size || (await checksumOf(out)) !== (await checksumOf(source)))
      return false;
    onShare((index + 1) / entries.length);
  }
  return true;
}

/** One after another. What cannot be taken out is named, and does not stop the rest. */
async function allOf(
  { takeOut: zip, entries, password, limit }: Extract<ZipRequest, { readonly takeOut: Blob }>,
  onShare: (share: number) => void,
): Promise<TakenOut[]> {
  const out: TakenOut[] = [];
  let left = limit;
  for (const entry of entries) {
    out.push(await one(zip, entry, password, left));
    left -= out.at(-1)?.file?.size ?? 0;
    onShare(out.length / entries.length);
  }
  return out;
}

/**
 * The ZIP that came out of a locked one, under every rule of any other. It has passed its own checksum or
 * seal before it gets here.
 */
async function openInside(
  zip: Blob,
  limit: number,
  most: number,
  onShare: (share: number) => void,
): Promise<Inside> {
  const closed = { count: 0, entries: [], out: [] };
  let files: ZipEntry[];
  try {
    files = (await readZip(zip)).filter(({ isFolder }) => !isFolder);
  } catch {
    return { ...closed, became: 'damaged' };
  }
  const count = files.length;
  if (files.some(({ locked }) => locked !== undefined))
    return { ...closed, count, became: 'locked' };
  const entries = files.slice(0, most);
  const out = await allOf({ takeOut: zip, entries, password: undefined, limit }, onShare);
  const became = out.some(({ file }) => file !== undefined) ? 'opened' : 'nothing';
  return { became, count, entries, out };
}

async function one(
  zip: Blob,
  entry: ZipEntry,
  password: string | undefined,
  limit: number,
): Promise<TakenOut> {
  const { index } = entry;
  try {
    const file = await takeOut(zip, entry, { password, limit });
    // Of no type that a browser would show, so that it is only ever saved.
    return { index, file: file.slice(0, file.size, 'application/octet-stream') };
  } catch (error) {
    return { index, problem: error instanceof ZipError ? error.problem : 'damaged' };
  }
}
