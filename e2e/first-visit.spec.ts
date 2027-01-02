import { createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { photoJpeg } from '../fixtures/pictures.ts';
import { chooseFiles, fixtureFile, openTool, press, toolPages } from './frame.ts';
import { putOnPage, tick } from './pages-ui.ts';
import { filesFor } from './tool-files.ts';
import { toolLocales } from './site.ts';

/** What someone meets who has never seen a tool, see docs/tools/first-visit.md. */
const both = toolLocales;
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const WORK = { timeout: 30_000 };

async function openWith(page: Page, id: string, locale: Locale, files = filesFor(id)) {
  const frame = await openTool(
    page,
    toolPages.find((one) => one.id === id && one.locale === locale)?.path,
  );
  await chooseFiles(frame, files);
  await expect(frame.locator('[data-view]:visible').first()).toBeVisible(WORK);
  const isTouch = await frame.evaluate(() => matchMedia('(pointer: coarse)').matches);
  return {
    frame,
    t: createTranslator(locale, { isTouch }),
    start: frame.locator('[data-action=start]'),
    says: frame.locator('.start-says'),
    first: frame.locator('.first-step'),
  };
}

const scrolling = (frame: Frame) =>
  frame.evaluate(() =>
    [...document.querySelectorAll('.workspace-side, .workspace-side *')]
      .filter((box) => /auto|scroll/.test(getComputedStyle(box).overflowY))
      .filter((box) => box.scrollHeight > box.clientHeight + 1)
      .map((box) => `${box.className} ${String(box.scrollHeight - box.clientHeight)}`),
  );

for (const locale of both) {
  for (const id of ['pdf-to-images', 'add-text', 'page-numbers', 'watermark', 'bates']) {
    test(`${id}, ${locale}: nothing beside the page scrolls at 1280 x 900`, async ({ page }) => {
      await page.setViewportSize(WIDE);
      const { frame } = await openWith(page, id, locale);
      expect(await scrolling(frame)).toEqual([]);
    });
  }

  for (const size of [WIDE, PHONE]) {
    const at = `${locale}, ${String(size.width)}`;

    test(`rotate, ${at}: the button waits for a turn, and the line goes with it`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, t, start, says, first } = await openWith(page, 'rotate', locale);
      await expect(first).toHaveText(t('first.rotate'));
      await expect(first).toBeVisible();
      await expect(start).toBeDisabled();
      await expect(says).toHaveText(t('rotate.needsOne'));
      const before = await frame.locator('.page-scroller').boundingBox();
      await press(frame.locator('.page-action').first());
      await expect(start).toBeEnabled();
      await expect(first).toBeHidden();
      // Nothing moved when the line went.
      expect(await frame.locator('.page-scroller').boundingBox()).toEqual(before);
    });

    test(`reorder, ${at}: the button waits for a move`, async ({ page }) => {
      await page.setViewportSize(size);
      const { frame, t, start, says, first } = await openWith(page, 'reorder', locale);
      await expect(first).toHaveText(t('first.reorder'));
      await expect(says).toHaveText(t('reorder.needsOne'));
      await expect(start).toBeDisabled();
      await press(frame.getByRole('button', { name: t('pages.later'), exact: true }));
      await expect(start).toBeEnabled();
      await expect(first).toBeHidden();
    });

    test(`crop-image, ${at}: the button waits for the box`, async ({ page }) => {
      await page.setViewportSize(size);
      const { frame, t, start, says, first } = await openWith(page, 'crop-image', locale);
      await expect(first).toHaveText(t('first.crop'));
      await expect(says).toHaveText(t('picture.needsBox'));
      await expect(start).toBeDisabled();
      await press(frame.locator('.choice-row label').nth(1));
      await expect(start).toBeEnabled();
    });

    test(`resize-image, ${at}: the button waits for a size or a limit`, async ({ page }) => {
      await page.setViewportSize(size);
      const { frame, t, start, says } = await openWith(page, 'resize-image', locale);
      const labels = toolContent['resize-image']?.labels[locale].options ?? {};
      const field = (name: string) => frame.getByLabel(labels[name]?.label ?? '', { exact: true });
      await expect(says).toHaveText(t('picture.needsSize'));
      await expect(start).toBeDisabled();
      await expect(field('width')).toHaveValue('');
      await field('width').fill('600');
      // The other side follows for as long as the proportions are locked.
      await expect(field('height')).toHaveValue('400');
      await expect(start).toBeEnabled();
      const lock = frame.getByRole('button', { name: t('picture.lock') });
      await expect(lock).toHaveAttribute('aria-pressed', 'true');
      await press(lock);
      await field('height').fill('600');
      await expect(field('width')).toHaveValue('600');
      await expect(field('height')).toHaveValue('600');
      await expect(lock).toHaveAttribute('aria-pressed', 'false');
      await press(lock);
      await expect(field('height')).toHaveValue('400');
      await field('width').fill('');
      await expect(field('height')).toHaveValue('');
      await expect(start).toBeDisabled();
      await field('kilobytes').fill('50');
      await expect(start).toBeEnabled();
    });

    test(`convert-image, ${at}: offers a format that the files do not have, above them`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, t, start, says } = await openWith(page, 'convert-image', locale);
      const format = (name: string) => frame.locator(`input[type=radio][value=${name}]`);
      await expect(format('png')).toBeChecked();
      await expect(start).toBeEnabled();
      await press(frame.locator('label', { has: format('jpg') }));
      await expect(start).toBeDisabled();
      await expect(says).toHaveText(t('picture.needsFormat'));
      if (size === PHONE) {
        const [options, list] = await Promise.all([
          frame.locator('.options').boundingBox(),
          frame.locator('.files').boundingBox(),
        ]);
        expect((options?.y ?? 0) + (options?.height ?? 0)).toBeLessThanOrEqual(list?.y ?? 0);
        await expect(format('webp')).toBeInViewport();
      }
    });

    test(`watermark, ${at}: one click shows a watermark`, async ({ page }) => {
      await page.setViewportSize(size);
      const { frame, start } = await openWith(page, 'watermark', locale);
      await expect(start).toBeDisabled();
      await press(frame.locator('[data-start-text]').first());
      await expect(frame.locator('.stamp-shown canvas').first()).toBeVisible(WORK);
      await expect(start).toBeEnabled();
    });

    test(`add-text and sign, ${at}: buttons for an item come with it, and the page stays`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, t, first } = await openWith(page, 'add-text', locale);
      await expect(first).toHaveText(t('first.add-text'));
      // It floats over the page, and is no larger than its words.
      expect((await first.boundingBox())?.height).toBeLessThan(64);
      const chosen = frame.getByRole('toolbar', { name: t('text.tick'), exact: true });
      await expect(chosen).toHaveCount(0);
      const stage = frame.locator('.stage-scroller');
      const before = await stage.boundingBox();
      await tick(frame.getByRole('radio', { name: t('text.tick'), exact: true }));
      await putOnPage(frame);
      await expect(chosen).toBeVisible();
      await expect(first).toBeHidden();
      expect((await stage.boundingBox())?.height).toBeCloseTo(before?.height ?? 0, 1);
      if (size === WIDE) {
        // The options beside the page stay free.
        const [bar, room] = [await chosen.boundingBox(), await stage.boundingBox()];
        expect((bar?.x ?? 0) + (bar?.width ?? 0)).toBeLessThanOrEqual(
          (room?.x ?? 0) + (room?.width ?? 0),
        );
        expect(bar?.x).toBeGreaterThanOrEqual(room?.x ?? 0);
      }
      const row = await chosen.evaluate((box) => [box.scrollWidth, box.clientWidth]);
      expect(row[0]).toBeLessThanOrEqual(row[1] ?? 0);
    });
  }

  test(`sign, ${locale}, on a phone: the pad comes first, all of it in the first window`, async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    const { frame, first, t } = await openWith(page, 'sign', locale);
    await expect(frame.locator('.sign-pad')).toBeInViewport({ ratio: 1 });
    await expect(first).toBeHidden();
    const [pad, stage] = await Promise.all([
      frame.locator('.sign-pad').boundingBox(),
      frame.locator('.stage-scroller').boundingBox(),
    ]);
    expect(pad?.y).toBeLessThan(stage?.y ?? 0);
    await tick(frame.getByRole('radio', { name: t('sign.type'), exact: true }));
    await frame.getByLabel(t('sign.name'), { exact: true }).fill('A B');
    await press(frame.locator('[data-action=add-name]'));
    await expect(first).toBeVisible();
    await expect(first).toHaveText(t('first.sign'));
  });
}

for (const { width, height } of [WIDE, PHONE]) {
  for (const id of ['unlock', 'rotate', 'sign']) {
    test(`${id}, ${String(width)}: a locked file asks for its password, below its line`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const path = toolPages.find((one) => one.id === id && one.locale === 'en')?.path;
      const frame = await openTool(page, path);
      await chooseFiles(frame, [fixtureFile('encrypted-aes-256', 'locked.pdf')]);
      const boxes = await Promise.all(
        ['.source', '.password', '.start'].map((part) => frame.locator(part).boundingBox()),
      );
      const [source, password, start] = boxes.map((box) => ({
        top: box?.y ?? 0,
        end: (box?.y ?? 0) + (box?.height ?? 0),
      }));
      expect(password?.top).toBeGreaterThanOrEqual(source?.end ?? Infinity);
      if (width === WIDE.width) expect(start?.top).toBeGreaterThanOrEqual(password?.end ?? 0);
      expect((source?.end ?? 0) - (source?.top ?? 0)).toBeLessThan(70);
      await expect(frame.locator('[data-view]')).toHaveCount(0);
      await expect(frame.locator('.start-says')).toHaveText('Enter the password.');
    });
  }
}

test('a JPG with another name can still become a JPG', async ({ page }) => {
  const { frame, start } = await openWith(page, 'convert-image', 'en', [
    { name: 'b.jfif', mimeType: 'image/jpeg', buffer: Buffer.from(photoJpeg({ size: [90, 60] })) },
  ]);
  await expect(frame.locator('input[type=radio][value=jpg]')).toBeChecked();
  await expect(start).toBeEnabled();
});
