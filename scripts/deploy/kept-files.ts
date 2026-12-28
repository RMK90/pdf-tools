import { createHash } from 'node:crypto';
import { setDefaultResultOrder } from 'node:dns';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { eightAtATime } from './answers.ts';

// For every request of a publication: over IPv6 the computer of the owner loses many of them (S36).
setDefaultResultOrder('ipv4first');

/**
 * A page from before a publication asks for scripts and styles by names that hold a digest of what is
 * in them. The new version has other names, so without this the page would find nothing: right after a
 * publication, and in a tab that has been open since. So every publication takes along the files of
 * the version that it replaces.
 *
 * Each is kept for seven days from the publication that replaced it, and is left out by the first
 * publication after that. Nothing else removes them, so without one they stay longer.
 */
export const KEPT_DAYS = 7;
/** Served beside the files, so that the next publication knows them, from any computer. */
export const KEPT_LIST = 'kept-files.json';

/** The folders whose files have a digest in their name: Astro's and Vite's. */
export const NAMED_BY_DIGEST = /^(assets|_astro)\/[\w.-]+$/;

export interface KeptFile {
  readonly path: string;
  readonly sha256: string;
  /** Only for a file of an earlier version. */
  readonly until?: string;
}

interface Site {
  /** The build that will be uploaded. */
  readonly root: string;
  readonly origin: string;
  readonly now?: Date;
  readonly ask?: (url: string, signal: AbortSignal) => Promise<Response>;
  /** Milliseconds for one answer, with all that is in it. */
  readonly patience?: number;
}

const PATIENCE = 15_000;
const TRIES = 2;

export const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

export const keptUntil = (now: Date) =>
  new Date(now.getTime() + KEPT_DAYS * 86_400_000).toISOString();

function builtFiles(root: string): KeptFile[] {
  return ['_astro', 'assets']
    .filter((folder) => existsSync(path.join(root, folder)))
    .flatMap((folder) => readdirSync(path.join(root, folder)).map((name) => `${folder}/${name}`))
    .sort()
    .map((name) => ({ path: name, sha256: digest(readFileSync(path.join(root, name))) }));
}

interface Kept {
  readonly count: number;
  /** What the live site says about its files, unless it has no list yet. */
  readonly live: readonly KeptFile[] | undefined;
}

/** Adds the files of the live version to a build. */
export async function keepPreviousFiles(site: Site): Promise<Kept> {
  const {
    root,
    origin,
    now = new Date(),
    ask = (url: string, signal: AbortSignal) => fetch(url, { cache: 'no-store', signal }),
    patience = PATIENCE,
  } = site;
  /** The bytes of a file, or undefined if the site has none. One lost answer is no reason to stop. */
  const read = async (name: string): Promise<Uint8Array | undefined> => {
    const url = `${origin}/${name}`;
    let reason = '';
    for (let left = TRIES; left > 0; left--) {
      try {
        const answer = await ask(url, AbortSignal.timeout(patience));
        if (answer.status === 404) return undefined;
        if (answer.ok) return new Uint8Array(await answer.arrayBuffer());
        reason = String(answer.status);
      } catch (error) {
        reason = error instanceof Error ? error.message : String(error);
      }
    }
    throw new Error(`${url} did not come, asked ${String(TRIES)} times: ${reason}`);
  };
  const own = builtFiles(root);
  const names = new Set(own.map((file) => file.path));
  const list = await read(KEPT_LIST);
  const live =
    list === undefined
      ? undefined
      : (JSON.parse(new TextDecoder().decode(list)) as { files: readonly KeptFile[] }).files;
  const until = keptUntil(now);
  const kept = (live ?? [])
    .filter((file) => !names.has(file.path))
    .map((file) => ({ path: file.path, sha256: file.sha256, until: file.until ?? until }))
    .filter((file) => new Date(file.until) > now);
  await eightAtATime(kept, async (file) => {
    if (!NAMED_BY_DIGEST.test(file.path)) {
      throw new Error(`${origin} lists "${file.path}", which is not a file of the build`);
    }
    const bytes = await read(file.path);
    // What is published again under our name must be what was published before.
    if (bytes === undefined || digest(bytes) !== file.sha256) {
      throw new Error(`${origin}/${file.path} is not the file that was published there`);
    }
    mkdirSync(path.dirname(path.join(root, file.path)), { recursive: true });
    writeFileSync(path.join(root, file.path), bytes);
  });
  writeFileSync(path.join(root, KEPT_LIST), `${JSON.stringify({ files: [...own, ...kept] })}\n`);
  return { count: kept.length, live };
}
