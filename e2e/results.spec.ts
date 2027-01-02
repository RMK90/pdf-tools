import { expect, test } from '@playwright/test';
import { chooseFiles, openTool, press, toolPages } from './frame.ts';
import { tick } from './pages-ui.ts';
import { filesFor } from './tool-files.ts';

/** A look at what was made, before it is saved (SPECS.md 11.2), see docs/tools/workspace.md. */
const WORK = { timeout: 30_000 };
const pathOf = (id: string) =>
  toolPages.find((page) => page.id === id && page.locale === 'en')?.path ?? '';

for (const [width, height] of [
  [1280, 900],
  [390, 844],
] as const) {
  for (const [id, pictures] of [
    ['merge', 7],
    ['rotate', 8],
    ['pdf-to-images', 8],
    ['compress', 2],
    ['compress-image', 2],
    ['resize-image', 2],
    ['images-to-pdf', 2],
    ['flatten', 8],
    ['metadata', 8],
    ['bates', 2],
  ] as const) {
    test(`${id} shows what it made, with the download in view, at ${String(width)}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const frame = await openTool(page, pathOf(id));
      await chooseFiles(frame, filesFor(id));
      // These two wait for a change.
      if (id === 'rotate') {
        await press(frame.getByRole('button', { name: 'Rotate right' }));
      }
      if (id === 'resize-image') await frame.getByRole('spinbutton').first().fill('300');
      await expect(frame.locator('[data-action=start]')).toBeEnabled(WORK);
      await press(frame.locator('[data-action=start]'));
      const made = frame.locator('[data-made] button');
      await expect(made).toHaveCount(pictures, WORK);
      const first = made.first().locator('canvas, img:not([hidden])').first();
      await expect(first).toBeVisible(WORK);
      // Asked again, since the small picture may give way to the large one just then.
      await expect
        .poll(async () => (await first.boundingBox())?.width ?? 0)
        .toBeGreaterThan(width === 1280 ? 100 : 90);
      const save = frame.locator('.job a[data-kind=main]');
      const box = await save.boundingBox();
      expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(height);
      // All of them, also those that are not in view yet.
      // The row, since WebKit has no place yet for what is in a row that was never in view.
      await frame.locator('[data-made] > :last-child').scrollIntoViewIfNeeded();
      await expect(made.last().locator('canvas, img:not([hidden])').first()).toBeVisible(WORK);
      await press(made.first());
      await expect(frame.locator('.viewer-picture > *')).toBeVisible();
      await frame.locator('[data-viewer=close]').click();
      await expect(frame.locator('dialog.viewer')).toHaveCount(0);
    });
  }
}

test('pdf-to-images shows one page at the chosen settings, with the pixels it really gets', async ({
  page,
}) => {
  const frame = await openTool(page, pathOf('pdf-to-images'));
  await chooseFiles(frame, filesFor('pdf-to-images'));
  const sample = frame.locator('.sample');
  await expect(sample.locator('canvas')).toBeVisible(WORK);
  // Seen at once beside the pages. On a phone the options come below them.
  if ((page.viewportSize()?.width ?? 0) >= 1280) {
    await expect(sample.locator('canvas')).toBeInViewport({ ratio: 0.99 });
  }
  const said: string[] = [];
  for (const dpi of ['72', '300']) {
    await tick(frame.locator(`input[type=radio][value="${dpi}"]`));
    await expect(sample.locator('figcaption')).not.toHaveText(said[0] ?? '');
    said.push((await sample.locator('figcaption').textContent()) ?? '');
  }
  await tick(frame.locator('input[type=radio][value="72"]'));
  await expect(sample.locator('figcaption')).toHaveText(said[0] ?? '');
  await press(frame.locator('[data-action=start]'));
  const first = frame.locator('[data-made] img').first();
  await expect(first).toBeVisible(WORK);
  const [width, height] = await first.evaluate((image: HTMLImageElement) => [
    image.naturalWidth,
    image.naturalHeight,
  ]);
  expect(said[0]).toContain(`${String(width)}\u00A0×\u00A0${String(height)}`);
});

test('the result of protect can be looked at, though it needs the new password', async ({
  page,
}) => {
  const frame = await openTool(page, pathOf('protect'));
  await chooseFiles(frame, filesFor('protect'));
  await expect(frame.locator('[data-action=start]')).toBeEnabled(WORK);
  for (const field of [0, 1])
    await frame.locator('.new-password .part-field-box > input').nth(field).fill('s3');
  await press(frame.locator('[data-action=start]'));
  await expect(frame.locator('[data-made] canvas').first()).toBeVisible(WORK);
});
