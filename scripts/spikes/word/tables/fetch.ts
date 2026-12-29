import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { publicFiles } from '../files.ts';

/**
 * Fetches the public Arabic files with tables that addresses.txt beside this lists, into public-files/,
 * which git ignores. They have a list of their own, since documents and a guide speak of the 56 files of
 * scripts/public-files/. Says nothing about whoever runs it, as fetch.ts there.
 * Usage: node scripts/spikes/word/tables/fetch.ts [folder]
 */
const folder = process.argv[2] ?? path.join(publicFiles, 'arabic-tables');
const MOST = 60_000_000;
const list = await readFile(path.join(import.meta.dirname, 'addresses.txt'), 'utf8');
await mkdir(folder, { recursive: true });

async function fetchOne(address: string): Promise<string> {
  const { hostname, pathname } = new URL(address);
  const name = `${hostname}${pathname}`.replace(/[^a-z0-9]+/gi, '-').slice(-110) + '.pdf';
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
  return `fetched, ${String(bytes.length)} bytes`;
}

const addresses = list.split('\n').filter((line) => line.startsWith('https://'));
await Promise.all(
  addresses.map(async (address) => {
    const said = await fetchOne(address.trim()).catch((error: unknown) => String(error));
    console.log(`${said}  ${address}`);
  }),
);
