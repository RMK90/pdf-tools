import { describe, expect, test, vi } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import type { CompressPreset } from '@pdf-tools/pdf-core';
import { nodeEngine } from '../src/node.ts';
import { renderPdf } from '../src/raster.ts';
import { snapshotPdf } from '../src/snapshot.ts';
import { similarity } from '../src/ssim.ts';

// Files of photographs of several MB take seconds to make and compress on a slow CI runner.
vi.setConfig({ testTimeout: 30_000 });

/**
 * The quality guard of compression: pages look nearly the same, and text and structure are
 * exactly the same. Thresholds sit below what the fixtures reach (docs/spikes/S08-compress.md).
 */
const LEAST_SIMILARITY: Readonly<Record<CompressPreset, number>> = {
  light: 0.98,
  balanced: 0.97,
  strong: 0.95,
};
const names = ['photos', 'scan-colour', 'mixed', 'masks', 'plain', 'structure', 'forms'] as const;

const text = (bytes: Uint8Array) => snapshotPdf(bytes).pages.map((page) => page.text);

describe.each(Object.keys(LEAST_SIMILARITY) as CompressPreset[])('the %s preset', (preset) => {
  test.each(names)('keeps %s looking the same, with the same text and structure', async (name) => {
    const before = fixture(name).make();
    const engine = nodeEngine();
    const id = await engine.open(new Blob([before]));
    const { file } = await engine.compress(id, { preset });
    const after = new Uint8Array(await file.arrayBuffer());

    expect(text(after)).toEqual(text(before));
    expect(snapshotPdf(after)).toEqual(snapshotPdf(before));
    for (const page of snapshotPdf(before).pages.keys()) {
      const options = { page, dpi: 100 };
      const seen = similarity(renderPdf(before, options), renderPdf(after, options));
      expect(seen, `page ${String(page + 1)}`).toBeGreaterThanOrEqual(LEAST_SIMILARITY[preset]);
    }
  });
});
