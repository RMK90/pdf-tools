import { strFromU8, unzipSync } from 'fflate';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { files } from './paths.mjs';

/**
 * Fetches public Word files of governments, found on the web by the makers of the list
 * huggingface.co/datasets/superdoc-dev/docx-corpus, into spike-files/office/real. Takes a file only if
 * Word saved its own count of pages in it: that is what we compare with. Files are data, never run.
 * Usage: node --use-system-ca scripts/spikes/office/real.mjs [how many of each language]
 */
const EACH = Number(process.argv[2] ?? 15);
const ROWS = 'https://datasets-server.huggingface.co/filter';
const folder = path.join(files, 'real');
await mkdir(folder, { recursive: true });
const list = [];
for (const language of ['ar', 'en']) {
  const query = new URLSearchParams({
    dataset: 'superdoc-dev/docx-corpus',
    config: 'default',
    split: 'train',
    where: `"language"='${language}' AND "topic"='government' AND "word_count">400 AND "word_count"<9000`,
    length: '100',
  });
  const answer = await fetch(`${ROWS}?${query}`, { signal: AbortSignal.timeout(90_000) });
  if (!answer.ok) throw new Error(`list: HTTP ${answer.status}`);
  const { rows } = await answer.json();
  let taken = 0;
  let refused = 0;
  for (const { row } of rows) {
    if (taken === EACH) break;
    const response = await fetch(row.url, { signal: AbortSignal.timeout(30_000) }).catch(
      () => undefined,
    );
    if (!response?.ok) {
      refused += 1;
      continue;
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    const word = bytes.length < 3_000_000 ? pagesByWord(bytes) : undefined;
    if (word === undefined) {
      refused += 1;
      continue;
    }
    taken += 1;
    const name = `${language}-${row.id.slice(0, 8)}.docx`;
    await writeFile(path.join(folder, name), bytes);
    list.push({ name, address: row.url, bytes: bytes.length, ...word });
  }
  console.log(`${language}: ${taken} files taken, ${refused} passed over`);
}
await writeFile(path.join(folder, 'list.json'), JSON.stringify(list, null, 1));

/** What Word wrote about the file when it saved it last, and the fonts its text names. */
function pagesByWord(bytes) {
  let parts;
  try {
    parts = unzipSync(bytes, {
      filter: ({ name }) => /^(docProps\/app|word\/document|word\/styles)\.xml$/.test(name),
    });
  } catch {
    return undefined;
  }
  const app = parts['docProps/app.xml'] ? strFromU8(parts['docProps/app.xml']) : '';
  const pages = Number(/<Pages>(\d+)<\/Pages>/.exec(app)?.[1]);
  if (!/Microsoft Office Word/.test(app) || !(pages >= 2 && pages <= 40)) return undefined;
  const xml = ['word/document.xml', 'word/styles.xml']
    .map((name) => (parts[name] ? strFromU8(parts[name]) : ''))
    .join('');
  const fonts = new Map();
  for (const [, name] of xml.matchAll(/w:(?:ascii|cs)="([^"]+)"/g))
    fonts.set(name, (fonts.get(name) ?? 0) + 1);
  return {
    pages,
    version: /<AppVersion>([^<]*)/.exec(app)?.[1],
    fonts: [...fonts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name),
  };
}
