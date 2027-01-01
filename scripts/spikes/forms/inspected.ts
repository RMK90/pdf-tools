import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';
import type { Thing } from '../../../packages/pdf-core/src/inspect/things.ts';

/**
 * What our own tool "inspect" says about our own forms, and what is left of them in its copy:
 * node scripts/spikes/forms/inspected.ts <folder for the copies> <pdf>...
 */
const [folder = '', ...files] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });
for (const file of files) {
  const engine = createMupdfEngine();
  const id = engine.open(bytesSource(new Uint8Array(readFileSync(file))));
  const findings = [...engine.inspectFile(id).findings];
  for (let page = 0; page < engine.pageCount(id);) {
    const seen = engine.inspectPages(id, page, 1000);
    findings.push(...seen.findings);
    page = seen.next;
  }
  console.log(path.basename(file));
  const kinds = [...new Set(findings.map(({ thing }) => thing))];
  for (const kind of kinds) {
    const own = findings.filter(({ thing }) => thing === kind);
    const count = own.reduce((sum, one) => sum + (one.count ?? 1), 0);
    console.log(
      `  ${kind}: ${String(count)}, for example ${JSON.stringify(own[0]?.text.slice(0, 90))}`,
    );
  }
  const scripts = kinds.filter((kind): kind is Thing => kind === 'scripts');
  if (scripts.length === 0) continue;
  const copy = engine.cleanCopy(id, scripts);
  if (copy.outcome !== 'done') {
    console.log(`  no copy: ${copy.reason}`);
    continue;
  }
  const bytes = new Uint8Array(await copy.file.arrayBuffer());
  writeFileSync(path.join(folder, path.basename(file)), bytes);
  const left = createMupdfEngine();
  const after = left.open(bytesSource(bytes));
  console.log(
    `  copy without scripts: ${String(left.formFields(after).fields.length)} fields, scripts left: ${String(left.inspectFile(after).findings.filter(({ thing }) => thing === 'scripts').length)}`,
  );
}
