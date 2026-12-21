import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import { describe, expect, test } from 'vitest';
import { fixtures } from '../../../fixtures/index.ts';
import { goldenCases } from '../src/cases.ts';
import { differingShare, renderPdf } from '../src/raster.ts';
import { goldenText, runOperation, snapshotPdf, type SuiteEngine } from '../src/index.ts';

/** The same engine as in the browser, called directly instead of through a worker. */
function nodeEngine(): SuiteEngine {
  const engine = createMupdfEngine();
  return {
    ...engine,
    open: async (file, password) =>
      engine.open(bytesSource(new Uint8Array(await file.arrayBuffer())), password),
  };
}

/**
 * Golden files hold the structure that each case must have. After an intended change, look at the
 * difference, then run "pnpm vitest run packages/golden -u". e2e/golden.spec.ts compares the same
 * files with what the browsers produce.
 */
describe('golden files', () => {
  test.each(goldenCases.map((item) => [item.name, item] as const))('%s', async (name, item) => {
    const { snapshot } = await runOperation(nodeEngine(), item.operation, item.inputs());
    await expect(goldenText(snapshot)).toMatchFileSnapshot(`../golden/${name}.json`);
  });
});

describe('saving changes nothing', () => {
  const readable = fixtures.filter((item) => item.error === undefined);

  test.each(readable.map((item) => [item.name, item] as const))('%s', async (_name, item) => {
    const before = item.make();
    const engine = nodeEngine();
    const id = await engine.open(new Blob([before]), item.password);
    const after = new Uint8Array(await (await engine.save(id)).arrayBuffer());

    const expected = snapshotPdf(before, item.password);
    expect(snapshotPdf(after, item.password)).toEqual(expected);
    for (const page of expected.pages.keys()) {
      const options = { page, dpi: 72, password: item.password };
      expect(differingShare(renderPdf(before, options), renderPdf(after, options))).toBe(0);
    }
  });
});

test('merged pages look like the pages they came from', async () => {
  const names = ['geometry', 'images', 'forms', 'scanned'];
  const sources = names.map((name) => fixtures.find((item) => item.name === name)?.make());
  const engine = nodeEngine();
  const ids = [];
  for (const source of sources) ids.push(await engine.open(new Blob([source ?? ''])));
  const saved = await engine.save(await engine.merge(ids));
  const merged = new Uint8Array(await saved.arrayBuffer());

  const originals = sources.flatMap((source) =>
    source === undefined ? [] : snapshotPdf(source).pages.map((_, page) => ({ source, page })),
  );
  for (const [index, { source, page }] of originals.entries()) {
    // Form fields are lost for now, see known-gaps.test.ts. All other pages must be the same.
    if (source === sources[2]) continue;
    const share = differingShare(
      renderPdf(source, { page, dpi: 72 }),
      renderPdf(merged, { page: index, dpi: 72 }),
    );
    expect(share, `page ${String(index + 1)}`).toBe(0);
  }
});
