import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Fetches the public files with marks that marks.txt lists into public-files/marks, which git ignores. Files that are
 * there already stay. Says nothing about whoever runs it: a plain name for the program, no more.
 */
const here = import.meta.dirname;
const main = process.env.PDF_TOOLS_FILES ?? path.resolve(here, '../..');
const folder = path.join(main, 'public-files/marks');
await mkdir(folder, { recursive: true });

let from = '';
const queue: { readonly address: string; readonly name: string }[] = [];
for (const line of (await readFile(path.join(here, 'marks.txt'), 'utf8')).split('\n')) {
  if (line === '' || line.startsWith('#')) continue;
  const [, repository, state] = /^@ (\S+) (\S+)/.exec(line) ?? [];
  if (repository !== undefined && state !== undefined) from = `${repository}/${state}`;
  else
    queue.push({
      address: `https://raw.githubusercontent.com/${from}/${line.split('/').map(encodeURIComponent).join('/')}`,
      name: `${from.split('/')[1] ?? ''}-${line.split('/').at(-1) ?? ''}`,
    });
}

async function fetchOne(address: string, name: string): Promise<string> {
  const target = path.join(folder, name);
  if (await stat(target).catch(() => undefined)) return 'there';
  const answer = await fetch(address, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; pdf-sample-fetch)' },
    signal: AbortSignal.timeout(60_000),
  });
  if (!answer.ok) return `HTTP ${String(answer.status)}`;
  await writeFile(target, new Uint8Array(await answer.arrayBuffer()));
  return 'fetched';
}

await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
      const said = await fetchOne(next.address, next.name).catch((error: unknown) => String(error));
      if (said !== 'there') console.log(`${said}  ${next.address}`);
    }
  }),
);
