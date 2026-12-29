import { brokenArabicPdf, brokenKind } from '../../../fixtures/broken-arabic.ts';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';

/**
 * How long "repair-arabic" takes for a file with a label around most letters, beside one without any label.
 * The first is the most there can be to do: each label is looked at, taken out and checked. Alone on the
 * computer: node scripts/spikes/arabic-printed/time.ts [pages]
 */
const pages = Number(process.argv[2] ?? 2000);
const engine = createMupdfEngine();
for (const name of ['usual', 'printed']) {
  const file = brokenArabicPdf(brokenKind(name), pages);
  const id = engine.open(bytesSource(file));
  const start = performance.now();
  const { repairs } = engine.arabicReport(id);
  const looked = performance.now();
  const { outcome } = engine.repairArabic(id);
  const done = performance.now();
  engine.closeAll();
  const [report, repair] = [looked - start, done - looked].map((ms) => `${ms.toFixed(0)} ms`);
  console.log(
    `${name}, ${String(pages)} pages, ${String(repairs)} letters: report ${report ?? ''}, repair ${repair ?? ''}, ${outcome}`,
  );
}
