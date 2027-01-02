import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { locales } from '@pdf-tools/i18n';
import { FIELDS, fieldsPng, photoJpeg } from '../fixtures/pictures.ts';
import { chooseFiles, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { press } from './pages-ui.ts';
import {
  both,
  colourAt,
  decoded,
  expectNear,
  notOpenYet,
  open,
  picture,
  result,
  sizeOf,
  WORK,
} from './picture-ui.ts';

/** Cropping a picture, see docs/tools/images.md. */
const photo = () =>
  picture(
    'IMG_1.jpeg',
    photoJpeg({ size: [1200, 800], orientation: 6, place: 'SECRET' }),
    'image/jpeg',
  );

const box = (frame: Frame) => frame.locator('[data-box]');
const said = (frame: Frame) => frame.locator('[data-crop-size]');

/** From one place on the picture to another, both as shares of its width and height. */
async function drag(page: Page, frame: Frame, from: [number, number], to: [number, number]) {
  const layer = frame.locator('.box-layer');
  await layer.scrollIntoViewIfNeeded();
  const area = await layer.boundingBox();
  if (area === null) throw new Error('There is no picture to draw on');
  const at = ([x, y]: [number, number]) =>
    [area.x + x * area.width, area.y + y * area.height] as const;
  await page.mouse.move(...at(from));
  await page.mouse.down();
  await page.mouse.move(...at([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]));
  await page.mouse.move(...at(to));
  await page.mouse.up();
}

for (const locale of both) {
  test(`${locale}: what is drawn is what stays, without the engine or any network activity @cross`, async ({
    page,
  }) => {
    let { frame, ui } = notOpenYet(page, locale, 'crop-image');
    await expectNoNetwork(page, {
      withoutEngine: true,
      async load() {
        ({ frame, ui } = await open(page, 'crop-image', locale));
        await chooseFiles(frame, [photo()]);
        await expect(box(frame)).toBeVisible(WORK);
      },
      async operate() {
        // The top left quarter, which has one colour, begun away from the handles. The picture stands upright, as it is seen.
        await drag(page, frame, [0.45, 0.45], [0.1, 0.1]);
        await press(ui.start);
        const { name, bytes } = await result(page, resultLink(frame));
        expect(name).toBe('IMG_1-cropped.jpg');
        const [width = 0, height = 0] = sizeOf(bytes);
        expect(Math.abs(width - 420)).toBeLessThan(8);
        expect(Math.abs(height - 280)).toBeLessThan(8);
        const pixels = decoded(bytes);
        for (const [x, y] of [
          [0.1, 0.1],
          [0.9, 0.9],
        ] as const) {
          expectNear(colourAt(pixels, x, y), FIELDS.topLeft, 'top left', 30);
        }
        expect(bytes.toString('latin1')).not.toContain('SECRET');
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
  });

  test(`${locale}: no accessibility problems, and fits the narrowest phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const { frame } = await open(page, 'crop-image', locale);
    await chooseFiles(frame, [photo()]);
    await expect(box(frame)).toBeVisible(WORK);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    const sideways = await frame.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sideways).toBe(0);
  });
}

test('a box that is put back around everything has nothing to cut off', async ({ page }) => {
  const { frame, ui } = await open(page, 'crop-image');
  await chooseFiles(frame, [photo()]);
  await expect(box(frame)).toBeVisible(WORK);
  await expect(ui.start).toBeDisabled();
  await box(frame).focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(ui.start).toBeEnabled();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(ui.start).toBeDisabled();
});

test('4 x 6 cm has the pixels for printing, and the file says so', async ({ page }) => {
  const { frame, ui } = await open(page, 'crop-image');
  await chooseFiles(frame, [photo()]);
  await press(ui.choice('shape', '4x6cm'));
  await press(ui.start);
  const { bytes } = await result(page, resultLink(frame));
  expect(sizeOf(bytes)).toEqual([472, 709]);
  expect(bytes.subarray(6, 10).toString('latin1')).toBe('JFIF');
  expect([bytes[13], bytes.readUInt16BE(14), bytes.readUInt16BE(16)]).toEqual([1, 300, 300]);
});

test('an exact size in pixels keeps its shape while the box is drawn', async ({ page }) => {
  const { frame, ui } = await open(page, 'crop-image');
  await chooseFiles(frame, [photo()]);
  await press(ui.choice('shape', 'pixels'));
  await ui.number('width').fill('300');
  await ui.number('height').fill('100');
  await drag(page, frame, [0.1, 0.1], [0.4, 0.9]);
  await press(ui.start);
  const { bytes } = await result(page, resultLink(frame));
  expect(sizeOf(bytes)).toEqual([300, 100]);
});

for (const locale of both) {
  test(`${locale}: the shapes stand in rows below the picture, and a size is asked for only when chosen`, async ({
    page,
  }) => {
    const { frame, ui } = await open(page, 'crop-image', locale);
    await chooseFiles(frame, [photo()]);
    await expect(box(frame)).toBeVisible(WORK);
    const [stage, row] = [
      await frame.locator('.stage-scroller').boundingBox(),
      await frame.locator('.choice-row').boundingBox(),
    ];
    if (stage === null || row === null) throw new Error('Not in view');
    expect(row.y).toBeGreaterThanOrEqual(stage.y + stage.height);
    // Ten shapes in a column would be higher than the picture. On a phone they take three rows, and all are in view.
    const rows = (page.viewportSize()?.width ?? 0) < 768 ? 3 : 2;
    expect(row.height).toBeLessThan(rows * 60);
    expect(stage.height).toBeGreaterThan(row.height * 2);

    await expect(ui.number('width')).toHaveCount(0);
    await expect(frame.locator('details[data-fold=format]')).not.toHaveAttribute('open');
    await press(ui.choice('shape', 'pixels'));
    await expect(ui.number('width')).toBeVisible();
    await press(ui.choice('shape', '4x6cm'));
    await expect(ui.number('width')).toHaveCount(0);
  });
}

test('a picture that gets more pixels than were cut out is named', async ({ page }) => {
  const { frame, ui } = await open(page, 'crop-image');
  await chooseFiles(frame, [picture('small.png', fieldsPng(false), 'image/png')]);
  await press(ui.choice('shape', '4x6cm'));
  await expect(frame.locator('.tool')).toContainText(ui.t('cropImage.enlarged'));
});

test('a round picture is a PNG that is see-through around the circle', async ({ page }) => {
  const { frame, ui } = await open(page, 'crop-image');
  await chooseFiles(frame, [photo()]);
  await press(ui.choice('shape', 'round'));
  await press(ui.start);
  const { name, bytes } = await result(page, resultLink(frame));
  expect(name).toBe('IMG_1-cropped.png');
  expect(sizeOf(bytes)).toEqual([800, 800]);
  const pixels = decoded(bytes);
  const alpha = (x: number, y: number) =>
    pixels.getPixels()[(y * pixels.getWidth() + x) * pixels.getNumberOfComponents() + 3];
  expect([alpha(5, 5), alpha(794, 794), alpha(400, 400), alpha(400, 4)]).toEqual([0, 0, 255, 255]);
});

test('see-through parts stay in a PNG', async ({ page }) => {
  const { frame, ui } = await open(page, 'crop-image');
  await chooseFiles(frame, [picture('logo.png', fieldsPng(true), 'image/png')]);
  await expect(box(frame)).toBeVisible(WORK);
  await box(frame).focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await press(ui.start);
  const { name, bytes } = await result(page, resultLink(frame));
  expect(name).toBe('logo-cropped.png');
  expect(decoded(bytes).getAlpha()).toBe(1);
});

test('everything the pointer does, the keyboard does too @cross', async ({ page }) => {
  const { frame, ui } = await open(page, 'crop-image');
  await chooseFiles(frame, [photo()]);
  await expect(box(frame)).toBeVisible(WORK);
  await box(frame).focus();
  // Smaller first, since the whole picture has no room to move.
  for (let time = 0; time < 5; time++) await page.keyboard.press('Shift+ArrowLeft');
  for (let time = 0; time < 3; time++) await page.keyboard.press('ArrowRight');
  await expect(said(frame)).toContainText('1140 × 800');
  await press(ui.start);
  const { bytes } = await result(page, resultLink(frame));
  expect(sizeOf(bytes)).toEqual([1140, 800]);
});

test('corners can be dragged, and the box can be moved', async ({ page }) => {
  const { frame } = await open(page, 'crop-image');
  await chooseFiles(frame, [photo()]);
  await expect(box(frame)).toBeVisible(WORK);
  await drag(page, frame, [0.2, 0.2], [0.6, 0.6]);
  const place = () => box(frame).evaluate((own) => own.getAttribute('style') ?? '');
  const drawn = await place();
  await drag(page, frame, [0.4, 0.4], [0.5, 0.5]);
  const moved = await place();
  expect(moved).not.toBe(drawn);
  const size = await said(frame).textContent();
  await drag(page, frame, [0.7, 0.7], [0.9, 0.9]);
  expect(await place()).not.toBe(moved);
  expect(await said(frame).textContent()).not.toBe(size);
});

test('another picture starts with a box of its own', async ({ page }) => {
  const { frame } = await open(page, 'crop-image');
  await chooseFiles(frame, [photo()]);
  await expect(said(frame)).toContainText('1200 × 800', WORK);
  // Takes the place of the first one.
  await frame
    .locator('input[type=file]')
    .setInputFiles([picture('small.png', fieldsPng(false), 'image/png')]);
  await expect(said(frame)).toContainText('96 × 64', WORK);
});
