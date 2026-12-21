import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { goldenCases } from '@pdf-tools/golden/cases';
import { differingShare, renderPdf } from '@pdf-tools/golden/raster';
import type {} from '../apps/tool-frame/src/golden.ts';
import { goldenOrigin } from '../playwright.config.ts';

/**
 * Runs the golden suite with the engine in a browser's worker, against the files that Node also
 * has to match (packages/golden/test/golden.test.ts). A difference between the two is a bug, and it
 * would mean that results of the corpus runner say nothing about browsers.
 */
for (const { name, operation, inputs } of goldenCases) {
  test(`${name}: same result as in Node`, async ({ page }) => {
    await page.goto(`${goldenOrigin}/golden.html`);
    // The engine loads before the page's own script runs, which can be after the load event.
    await page.waitForFunction(() => 'runGolden' in globalThis);
    const encoded = inputs().map(({ bytes, password }) => ({
      base64: bytes.toBase64(),
      password,
    }));
    const result = await page.evaluate(([wanted, files]) => globalThis.runGolden(wanted, files), [
      operation,
      encoded,
    ] as const);

    const file = new URL(`../packages/golden/golden/${name}.json`, import.meta.url);
    expect(result.text).toBe(readFileSync(file, 'utf8'));

    // The first page of the result shows the first page of the first file.
    const [first] = inputs();
    if (first === undefined) return;
    const inNode = renderPdf(first.bytes, { page: 0, dpi: 72, password: first.password });
    const inBrowser = { ...result.picture, pixels: Uint8Array.fromBase64(result.picture.base64) };
    expect(differingShare(inNode, inBrowser)).toBe(0);
  });
}
