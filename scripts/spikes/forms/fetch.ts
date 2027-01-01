import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as mupdf from 'mupdf';

/**
 * Fetches the public forms of addresses.txt into spike-files/s46-forms/, which git ignores, and says of each how
 * many pages it has, whether it holds fields, and whether its words are letters or a picture:
 * node scripts/spikes/forms/fetch.ts
 */
const here = import.meta.dirname;
const folder = path.resolve(here, '../../../spike-files/s46-forms');
const MOST = 20_000_000;

const addresses = (await readFile(path.join(here, 'addresses.txt'), 'utf8'))
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line !== '' && !line.startsWith('#'));
await mkdir(folder, { recursive: true });

/** Empty once the file is there. */
async function fetchOne(address: string, target: string): Promise<string> {
  if (await stat(target).catch(() => undefined)) return '';
  const answer = await fetch(address, {
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; pdf-sample-fetch)',
      accept: 'application/pdf',
    },
    signal: AbortSignal.timeout(40_000),
  });
  if (!answer.ok) return `HTTP ${String(answer.status)}`;
  const bytes = new Uint8Array(await answer.arrayBuffer());
  if (bytes.length > MOST) return 'too large';
  if (!Buffer.from(bytes.subarray(0, 1024)).includes('%PDF-')) return 'not a PDF';
  await writeFile(target, bytes);
  return '';
}

/** Read before anything is done with a file: is it one that was never made to be filled in? */
async function facts(target: string): Promise<string> {
  const bytes = await readFile(target);
  const document = new mupdf.PDFDocument(bytes);
  try {
    const root = document.getTrailer().get('Root');
    const form = root.get('AcroForm');
    const fields = form.isDictionary() ? form.get('Fields') : form;
    const count = fields.isArray() ? fields.length : 0;
    const pages = document.countPages();
    let letters = 0;
    for (let at = 0; at < Math.min(pages, 3); at++) {
      const page = document.loadPage(at);
      letters += page.toStructuredText('').asText().replace(/\s/g, '').length;
      page.destroy();
    }
    const kind =
      count > 0
        ? `${String(count)} FIELDS`
        : !form.isDictionary() || form.get('XFA').isNull()
          ? 'no fields'
          : 'XFA';
    return `${kind.padEnd(12)} ${String(pages).padStart(3)} pages  ${String(Math.round(bytes.length / 1024)).padStart(6)} KB  ${String(letters).padStart(6)} letters`;
  } finally {
    document.destroy();
  }
}

await Promise.all(
  addresses.map(async (address) => {
    const { hostname, pathname, search } = new URL(address);
    const name = `${hostname}${decodeURIComponent(pathname)}${search}`
      .replace(/[^a-z0-9]+/gi, '-')
      .slice(-80);
    const target = path.join(folder, `${name}.pdf`);
    const failed = await fetchOne(address, target).catch((error: unknown) =>
      String(error).slice(0, 80),
    );
    const said =
      failed === '' ? await facts(target).catch((error: unknown) => String(error)) : failed;
    console.log(`${said}  ${name}`);
  }),
);
