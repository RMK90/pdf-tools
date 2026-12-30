import { writeFileSync } from 'node:fs';
import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import { recognisedProblems, type RecognisedText } from '../../packages/reading/src/index.ts';
import { nodeTesseract } from '../../apps/tool-frame/src/recognise/node.ts';
import type { RecogniserLanguage } from '../../apps/tool-frame/src/recognise/languages.ts';
import { DPI } from '../../apps/tool-frame/src/recognise/picture.ts';
import { readPage } from '../../apps/tool-frame/src/recognise/read-page.ts';
import { reportPdf, reports, scanPdf, scans } from '../scans.ts';

/**
 * Reads every page of "fixtures/scans.ts" and writes down what the engine said, as it is, faults included.
 * For tests of what comes after recognition. All words are of texts that we made up.
 * Usage: node fixtures/recognised/make.ts [the first letters of a name]
 */
const all = [
  ...scans.map((scan) => ({ ...scan, pdf: () => scanPdf(scan) })),
  ...reports.map((report) => ({ ...report, pdf: () => reportPdf(report) })),
];
const [only] = process.argv.slice(2);
for (const scan of all.filter(({ name }) => only === undefined || name.startsWith(only))) {
  const languages = scan.languages as readonly RecogniserLanguage[];
  const tesseract = await nodeTesseract(languages);
  const engine = createMupdfEngine();
  const bytes = new Uint8Array(await scan.pdf().arrayBuffer());
  const document = engine.open(bytesSource(bytes));
  const pages = engine.pageSizes(document).map((size, page) => {
    const drawn = engine.renderPage(document, page, DPI / 72);
    return readPage(tesseract, { page, size, drawn }, languages[0] ?? 'en');
  });
  engine.closeAll();
  const read: RecognisedText = { languages, pages };
  const problems = recognisedProblems(read);
  if (problems.length > 0) throw new Error(`${scan.name}: ${problems.join(', ')}`);
  // Hundredths of a point are finer than a dot of any scan.
  const text = JSON.stringify(
    read,
    (_key, value: unknown) => (typeof value === 'number' ? Math.round(value * 100) / 100 : value),
    1,
  );
  writeFileSync(new URL(`${scan.name}.json`, import.meta.url), `${text}\n`);
  console.log(
    scan.name,
    pages.map(({ slant, unread }) => [slant.toFixed(2), unread.toFixed(3)]),
  );
}
