import { expect, test, type Frame, type Page } from '@playwright/test';
import { type Locale } from '@pdf-tools/i18n';
import { photoJpeg } from '../fixtures/pictures.ts';
import { chooseFiles, fixtureFile, openTool, pdfFile, toolPages } from './frame.ts';
import { picture } from './picture-ui.ts';
import { toolLocales } from './site.ts';

/** The layout of every tool with a page or picture to work on, see docs/tools/workspace.md. */
const stageTools = toolPages.filter(
  ({ tool }) => tool?.run.stage !== undefined || tool?.run.cropsPicture === true,
);
const windows = [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
];
const WORK = { timeout: 30_000 };
const both = toolLocales;

const fileFor = (id: string) =>
  id === 'crop-image'
    ? picture('photo.jpg', photoJpeg({ size: [1200, 800] }), 'image/jpeg')
    : id === 'fill-form'
      ? fixtureFile('form-detailed', 'form.pdf')
      : pdfFile('report.pdf', 8);

const pathOf = (id: string, locale: Locale = 'en') =>
  stageTools.find((page) => page.id === id && page.locale === locale)?.path;

const stageOf = (frame: Frame) => frame.locator('.stage-scroller');

/** Of something in the frame, in the window of the browser. */
async function placeOf(target: ReturnType<Frame['locator']>) {
  const box = await target.boundingBox();
  if (box === null) throw new Error('Not to be seen');
  return { ...box, end: box.y + box.height };
}

async function openWithFile(page: Page, id: string, locale: Locale = 'en') {
  const frame = await openTool(page, pathOf(id, locale));
  await chooseFiles(frame, [fileFor(id)]);
  await expect(stageOf(frame)).toBeVisible(WORK);
  return frame;
}

for (const { width, height } of windows) {
  for (const { id, locale, path } of stageTools) {
    // On a phone the pad or the report comes first, see first-window.spec.ts.
    if (
      ['sign', 'inspect', 'repair-arabic', 'pdf-to-word', 'pdf-to-excel'].includes(id) &&
      width < 768
    )
      continue;
    test(`${path}: stage and main control are in view at ${String(width)} x ${String(height)}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const frame = await openWithFile(page, id, locale);
      // The editor saves from its bar at the top, and has no other main button.
      const start = frame
        .locator(id === 'edit-pdf' ? '.save-place button' : '[data-action=start]')
        .first();
      // The page around the tool gives it the window, which takes a moment.
      await expect
        .poll(async () => {
          const [stage, main] = [await placeOf(stageOf(frame)), await placeOf(start)];
          return stage.y >= 0 && stage.y < height / 3 && main.y >= 0 && main.end <= height;
        })
        .toBe(true);
      const [stage, main] = [await placeOf(stageOf(frame)), await placeOf(start)];
      // Large enough to work on, and never under the button.
      expect(stage.height).toBeGreaterThan(height * 0.4);
      expect(stage.width).toBeGreaterThan(width * 0.55);
      const isBeside = main.x >= stage.x + stage.width || main.x + main.width <= stage.x;
      // In the editor it stands above the page.
      expect(isBeside || main.y >= stage.end || main.end <= stage.y).toBe(true);
    });
  }
}

test('the whole page fits the stage, and can be made larger and smaller', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const frame = await openWithFile(page, 'page-numbers');
  const sheet = frame.locator('.stage');
  await expect.poll(async () => (await placeOf(sheet)).height).toBeGreaterThan(500);
  const fits = async () => {
    const [outer, inner] = [await placeOf(stageOf(frame)), await placeOf(sheet)];
    return inner.y >= outer.y && inner.end <= outer.end && inner.width <= outer.width;
  };
  expect(await fits()).toBe(true);
  const before = (await placeOf(sheet)).height;
  await frame.locator('[data-zoom=minus]').click();
  await expect.poll(async () => (await placeOf(sheet)).height).toBeLessThan(before - 50);
  await frame.locator('[data-zoom=plus]').click();
  await frame.locator('[data-zoom=plus]').click();
  await expect.poll(async () => (await placeOf(sheet)).height).toBeGreaterThan(before + 50);
  expect(await fits()).toBe(false);
});

test('beside each other, the options scroll and the stage stays', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  const frame = await openWithFile(page, 'watermark');
  await expect.poll(async () => (await placeOf(stageOf(frame))).height).toBeGreaterThan(300);
  const before = await placeOf(stageOf(frame));
  const side = frame.locator('.workspace-side');
  await side.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  expect(await side.evaluate((element) => element.scrollTop)).toBeGreaterThan(50);
  expect(await placeOf(stageOf(frame))).toEqual(before);
});

for (const locale of both) {
  test(`${locale}: one line names the file and changes it`, async ({ page }) => {
    const frame = await openWithFile(page, 'crop', locale);
    const source = frame.locator('.source');
    await expect(source.locator('[data-name]')).toHaveText('report.pdf');
    await expect(source.locator('label')).toBeVisible();
    expect((await placeOf(source)).height).toBeLessThan(70);
    await source.locator('input[type=file]').setInputFiles([pdfFile('other.pdf', 2)]);
    await expect(source.locator('[data-name]')).toHaveText('other.pdf');
  });
}

test('the frame has the height of the window, whatever the file holds', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const heightWith = async (pages: number) => {
    const frame = await openTool(page, pathOf('crop'));
    await chooseFiles(frame, [pdfFile('report.pdf', pages)]);
    await expect(stageOf(frame)).toBeVisible(WORK);
    const own = page.locator('#tool-frame iframe');
    await expect.poll(async () => (await own.boundingBox())?.height).toBeGreaterThan(800);
    return (await own.boundingBox())?.height;
  };
  expect(await heightWith(1)).toBe(await heightWith(60));
});

test('nothing moves when the file is taken out again, and the page starts over', async ({
  page,
}) => {
  const frame = await openWithFile(page, 'crop');
  await frame.locator('[data-remove]').click();
  await expect(frame.locator('.picker')).toBeVisible();
  await expect
    .poll(async () => (await page.locator('#tool-frame iframe').boundingBox())?.height)
    .toBeLessThan(300);
});

for (const locale of both) {
  for (const [width, height] of [
    [1280, 900],
    [390, 844],
  ] as const) {
    test(`compare, ${locale}: pages and the way through the differences are in view at ${String(width)} x ${String(height)}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const frame = await openTool(
        page,
        toolPages.find((item) => item.id === 'compare' && item.locale === locale)?.path,
      );
      await chooseFiles(frame, [pdfFile('before.pdf', 2), pdfFile('after.pdf', 3)]);
      await frame.locator('[data-action=start]').click();
      const sheet = frame.locator('.stage[data-drawn=true]:visible').first();
      await expect(sheet).toBeVisible(WORK);
      const next = frame.locator('[data-go=later]');
      await expect
        .poll(async () => (await placeOf(frame.locator('.stage-scroller:visible').first())).end)
        .toBeLessThanOrEqual(height);
      expect((await placeOf(next)).y).toBeGreaterThanOrEqual(0);
      expect((await placeOf(next)).end).toBeLessThan(height);
      expect((await placeOf(sheet)).y).toBeLessThan(height / 2);
      // All of a page at first, as in the other tools.
      expect((await placeOf(sheet)).end).toBeLessThanOrEqual(height);
    });
  }
}
