import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Fetches the documents that languages.txt lists into spike-files/languages/, which git ignores. Files that are
 * there already stay. One request at a time, with a pause, and nothing that the robots.txt of a site asks
 * programs to leave alone. It says nothing about whoever runs it (docs/studies/five-languages.md).
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/public-files/languages-fetch.ts
 */
export interface Listed {
  readonly language: string;
  /** "text" for a file with text of its own, "scan" for pictures of paper. */
  readonly kind: string;
  readonly name: string;
  readonly publisher: string;
  readonly address: string;
}

const main = process.env.PDF_TOOLS_FILES ?? path.resolve(import.meta.dirname, '../..');
export const folder = path.join(main, 'spike-files/languages');

export async function listed(
  from = path.join(import.meta.dirname, 'languages.txt'),
): Promise<Listed[]> {
  return (await readFile(from, 'utf8'))
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '' && !line.startsWith('#'))
    .map((line) => {
      const [language = '', kind = '', name = '', publisher = '', address = ''] = line
        .split('|')
        .map((part) => part.trim());
      return { language, kind, name, publisher, address };
    });
}

const PAUSE = 2500;
const MOST = 100_000_000;
const headers = { 'user-agent': 'Mozilla/5.0 (compatible; pdf-sample-fetch)' };
const pause = () => new Promise((resolve) => setTimeout(resolve, PAUSE));

type Rule = readonly [allows: boolean, path: string];
const known = new Map<string, readonly Rule[]>();

/** The rules for every program. A site without the file asks for nothing. */
async function rulesOf(origin: string): Promise<readonly Rule[]> {
  const before = known.get(origin);
  if (before !== undefined) return before;
  const answer = await fetch(`${origin}/robots.txt`, {
    headers,
    signal: AbortSignal.timeout(30_000),
  }).catch(() => undefined);
  const text = answer?.ok === true ? await answer.text() : '';
  const rules: Rule[] = [];
  let [isForAll, wasAgent] = [false, false];
  for (const line of text.split('\n')) {
    const [, field = '', value = ''] = /^\s*([\w-]+)\s*:\s*([^#]*?)\s*(?:#.*)?$/.exec(line) ?? [];
    const isAgent = field.toLowerCase() === 'user-agent';
    if (isAgent) isForAll = (wasAgent && isForAll) || value === '*';
    if (field !== '') wasAgent = isAgent;
    if (isForAll && value !== '' && /^(dis)?allow$/i.test(field))
      rules.push([field.toLowerCase() === 'allow', value]);
  }
  known.set(origin, rules);
  await pause();
  return rules;
}

async function isAllowed(address: string): Promise<boolean> {
  const { origin, pathname, search } = new URL(address);
  const fits = (rule: string) =>
    new RegExp(
      `^${rule
        .replace(/[.+?^{}()|[\]\\]/g, String.raw`\$&`)
        .replaceAll('*', '.*')
        .replace(/\$(?!$)/g, String.raw`\$`)}`,
    ).test(pathname + search);
  const [longest] = (await rulesOf(origin))
    .filter(([, rule]) => fits(rule))
    .toSorted(([a, one], [b, other]) => other.length - one.length || Number(b) - Number(a));
  return longest?.[0] ?? true;
}

async function fetchOne({ name, address }: Listed): Promise<string> {
  const target = path.join(folder, `${name}.pdf`);
  if (await stat(target).catch(() => undefined)) return 'there';
  if (!(await isAllowed(address))) return 'robots.txt says no';
  await pause();
  const answer = await fetch(address, {
    headers: { ...headers, accept: 'application/pdf,*/*;q=0.5' },
    signal: AbortSignal.timeout(170_000),
  });
  if (!answer.ok) return `HTTP ${String(answer.status)}`;
  const bytes = new Uint8Array(await answer.arrayBuffer());
  if (bytes.length > MOST) return 'too large';
  if (!Buffer.from(bytes.subarray(0, 1024)).includes('%PDF-')) return 'not a PDF';
  await writeFile(target, bytes);
  return `fetched, ${String(Math.round(bytes.length / 1000))} KB`;
}

if (import.meta.main) {
  await mkdir(folder, { recursive: true });
  for (const one of await listed(process.argv[2])) {
    const said = await fetchOne(one).catch((error: unknown) => String(error));
    if (said !== 'there') console.log(`${one.name}: ${said}`);
  }
}
