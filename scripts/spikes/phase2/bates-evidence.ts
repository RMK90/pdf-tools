import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { geometryPdf } from '../../../fixtures/geometry.ts';
import { generatePdf, collect } from '../../../fixtures/pdf.ts';
import { bytesSource } from '../../../packages/pdf-core/src/engine.ts';
import { createMupdfEngine } from '../../../packages/pdf-core/src/mupdf-engine.ts';
import { fontFiles } from '../../../packages/pdf-core/src/text/font-files.ts';
import { stampAll } from './bates.ts';

const engine = createMupdfEngine();
engine.useFonts({
  arabic: bytesSource(new Uint8Array(readFileSync(fontFiles.arabic))),
  latin: bytesSource(new Uint8Array(readFileSync(fontFiles.latin))),
});
const files = [
  collect(generatePdf({ kind: 'text', pages: 3 })),
  geometryPdf(),
  collect(generatePdf({ kind: 'text', pages: 2 })),
];
const { ids, first, last } = stampAll(
  engine,
  files.map((file) => engine.open(bytesSource(file))),
  { prefix: 'ABC-', suffix: '-X', length: 6, start: 998 },
);
for (const [at, id] of ids.entries()) {
  const document = mupdf.Document.openDocument(
    new Uint8Array(await engine.save(id).arrayBuffer()),
    'application/pdf',
  );
  const found = Array.from(
    { length: document.countPages() },
    (_, page) => /ABC-\d+-X/.exec(document.loadPage(page).toStructuredText('').asText())?.[0],
  );
  console.log(
    `file ${String(at + 1)}: ${first[at] ?? ''} to ${last[at] ?? ''}; read back: ${found.join(' ')}`,
  );
}
