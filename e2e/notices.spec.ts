import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { createTranslator } from '@pdf-tools/i18n';
import { parseCreditLines } from '../scripts/notices/components.ts';
import { openTool, toolOrigin, toolPages } from './frame.ts';

const file = '/THIRD_PARTY_NOTICES.txt';
const creditLines = parseCreditLines(
  readFileSync(new URL('../docs/THIRD_PARTY.md', import.meta.url), 'utf8'),
);

test('both sites publish the notices with the credit lines word for word', async ({ request }) => {
  expect(creditLines).toEqual([
    'This software is based in part on the work of the Independent JPEG Group.',
    'Portions of this software are copyright © 2026 The FreeType Project (https://freetype.org). All rights reserved.',
  ]);
  for (const url of [file, toolOrigin + file]) {
    const response = await request.get(url);
    expect(response.status()).toBe(200);
    const text = await response.text();
    for (const line of creditLines) expect(text.split('\n')).toContain(line);
  }
});

for (const { path, locale } of toolPages) {
  test(`the licence of the Arabic font is published with ${path}`, async ({ request }) => {
    const response = await request.get(`${toolOrigin}/licences/noto-sans-arabic.txt`);
    expect(await response.text()).toContain('SIL OPEN FONT LICENSE Version 1.1');
  });

  test(`${path} links the notices from the footer and from the tool frame`, async ({ page }) => {
    const name = createTranslator(locale)('footer.notices');
    const frame = await openTool(page, path);
    await expect(page.locator('footer').getByRole('link', { name })).toHaveAttribute('href', file);

    // A download, so that the tool and the chosen files stay where they are.
    const downloading = page.waitForEvent('download');
    await frame.getByRole('link', { name }).click();
    expect((await downloading).suggestedFilename()).toBe('THIRD_PARTY_NOTICES.txt');
  });
}
