import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Fetches the public files that addresses.txt lists into public-files/, which git ignores. Files that
 * are there already stay. Says nothing about whoever runs it: a plain name for the program, no more.
 */
const here = import.meta.dirname;
const folder = path.resolve(here, '../../public-files');
const MOST = 60_000_000;

const addresses = (await readFile(path.join(here, 'addresses.txt'), 'utf8'))
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line !== '' && !line.startsWith('#'));
await mkdir(folder, { recursive: true });

async function fetchOne(address: string, name: string): Promise<string> {
  const target = path.join(folder, name);
  if (await stat(target).catch(() => undefined)) return 'there';
  const answer = await fetch(address, {
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; pdf-sample-fetch)',
      accept: 'application/pdf',
    },
    signal: AbortSignal.timeout(60_000),
  });
  if (!answer.ok) return `HTTP ${String(answer.status)}`;
  const bytes = new Uint8Array(await answer.arrayBuffer());
  if (bytes.length > MOST) return 'too large';
  if (!Buffer.from(bytes.subarray(0, 1024)).includes('%PDF-')) return 'not a PDF';
  await writeFile(target, bytes);
  return 'fetched';
}

const queue = addresses.map((address) => ({ address, name: nameOf(address) }));
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
      const said = await fetchOne(next.address, next.name).catch((error: unknown) => String(error));
      if (said !== 'there') console.log(`${said}  ${next.address}`);
    }
  }),
);

/** From the address, so that a changed list does not change the names of the others. */
function nameOf(address: string): string {
  const { hostname, pathname, search } = new URL(address);
  return `${hostname}${pathname}${search}`.replace(/[^a-z0-9]+/gi, '-').slice(-110) + '.pdf';
}
