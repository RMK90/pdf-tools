import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Site } from './check-build.ts';
import { digest, KEPT_LIST, keptUntil, NAMED_BY_DIGEST, type KeptFile } from './kept-files.ts';

interface Versions {
  readonly site: Site;
  /** The live version, built again. It gets the files. */
  readonly old: string;
  /** The version to publish. */
  readonly next: string;
  /** What the live site says about its files. */
  readonly live: readonly KeptFile[];
  readonly now?: Date;
}

/**
 * For the first of the two uploads of a publication. For a while after an upload some servers still have
 * the version before, and a new page could ask one of them for a script that it lacks. So the old version
 * is uploaded once more with the new scripts beside it, and the new pages only when those answer
 * everywhere. The tool origin also gets the pages that it did not have: the new shell embeds them.
 *
 * Returns the paths of what was added.
 */
export function addNewFiles({ site, old, next, live, now = new Date() }: Versions): string[] {
  for (const file of live.filter(({ until }) => until === undefined)) {
    const at = path.join(old, file.path);
    if (!existsSync(at) || digest(readFileSync(at)) !== file.sha256) {
      throw new Error(`The live version could not be built again: ${file.path} is another file`);
    }
  }
  const added = readdirSync(next, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(next, path.join(entry.parentPath, entry.name)))
    .map((name) => name.replaceAll('\\', '/'))
    .filter((name) => NAMED_BY_DIGEST.test(name) || (site === 'tool' && name.endsWith('.html')))
    .filter((name) => !existsSync(path.join(old, name)))
    .sort();
  for (const name of added) cpSync(path.join(next, name), path.join(old, name));

  // The old files stay "its own". If the second upload fails, the publication can start again.
  const known = new Set(live.map((file) => file.path));
  const until = keptUntil(now);
  const others = added
    .filter((name) => NAMED_BY_DIGEST.test(name) && !known.has(name))
    .map((name) => ({ path: name, sha256: digest(readFileSync(path.join(old, name))), until }));
  writeFileSync(path.join(old, KEPT_LIST), `${JSON.stringify({ files: [...live, ...others] })}\n`);
  return added;
}
