import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator } from '@pdf-tools/i18n';
import { chooseFiles, openPages, openTool, pdfFile, press, toolPages } from './frame.ts';
import { filesFor } from './tool-files.ts';

/** The closer look, and the thumbnails that open it, see docs/tools/workspace.md. */
const t = createTranslator('en');
const pathOf = (id: string) =>
  toolPages.find((page) => page.id === id && page.locale === 'en')?.path ?? '';
const viewer = (frame: Frame) => frame.locator('dialog.viewer');
const does = (frame: Frame, name: string) => frame.locator(`[data-viewer=${name}]`);
const title = (page: number, count: number) => t('pages.preview', { number: page, count });

async function openGrid(page: Page, id = 'split', pages = 8) {
  const frame = await openTool(page, pathOf(id));
  await chooseFiles(frame, [pdfFile('report.pdf', pages)]);
  await openPages(frame);
  await expect(frame.locator('.page-cell img').first()).toBeVisible();
  return frame;
}
const sheetWidth = async (frame: Frame) =>
  (await frame.locator('.viewer-sheet').boundingBox())?.width ?? 0;

for (const [width, height, least, most] of [
  [1280, 900, 160, 5],
  [390, 844, 120, 3],
] as const) {
  for (const id of [
    'split',
    'extract-pages',
    'delete-pages',
    'reorder',
    'rotate',
    'pdf-to-images',
  ]) {
    // The column of files beside a split is wider (D-133). On a phone three pages stand in a row,
    // or two where their direction has to be readable.
    const isThree = most === 3 && id !== 'rotate';
    const needed = isThree ? 90 : id === 'split' ? least - 10 : least;
    test(`${id}: thumbnails are at least ${String(needed)} px wide at ${String(width)}, and no control covers more than a tenth`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const frame = await openGrid(page, id, 4);
      const cells = await frame.locator('.page-row').first().locator('.page-cell').count();
      expect(cells).toBe(most === 5 ? 4 : isThree ? 3 : 2);
      const { sheet, shares, room } = await frame.evaluate(() => {
        const cell = document.querySelector('.page-cell');
        const box = cell?.querySelector('.page-sheet')?.getBoundingClientRect();
        const area = (box?.width ?? 0) * (box?.height ?? 0);
        const grid = document.querySelector('.page-scroller');
        return {
          sheet: box?.width ?? 0,
          // What can be seen of them. A place to cut can be hit further than its scissors reach.
          shares: [
            ...(cell?.querySelectorAll('.icon-button, .page-handle, .page-gap > span') ?? []),
          ]
            .filter((control) => control.querySelector('.icon')?.checkVisibility() !== false)
            .map((control) => {
              const { width: w, height: h } = control.getBoundingClientRect();
              return (w * h) / area;
            }),
          // Nothing is left below the last row.
          room:
            (grid?.clientHeight ?? 0) -
            (document.querySelector('.page-grid')?.getBoundingClientRect().height ?? 0),
        };
      });
      expect(sheet).toBeGreaterThanOrEqual(needed);
      expect(shares.length).toBeGreaterThan(0);
      for (const share of shares) expect(share).toBeLessThan(0.1);
      expect(room).toBeLessThan(2);
    });
  }
}

test('five pages fit side by side at 1280, and the buttons change how many', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const frame = await openGrid(page);
  const across = () => frame.locator('.page-row').first().locator('.page-cell').count();
  expect(await across()).toBe(5);
  await press(frame.locator('[data-page-size=plus]'));
  await expect.poll(across).toBe(3);
  await expect(frame.locator('[data-page-size=plus]')).toHaveAttribute('aria-disabled', 'true');
  await press(frame.locator('[data-page-size=minus]'));
  await press(frame.locator('[data-page-size=minus]'));
  await expect.poll(across).toBeGreaterThan(5);
});

test('the viewer goes from page to page and changes its size by mouse', async ({ page }) => {
  const frame = await openGrid(page);
  await press(frame.locator('.page-enlarge').nth(1));
  await expect(viewer(frame)).toBeVisible();
  await expect(viewer(frame).locator('h2')).toHaveText(title(2, 8));
  await expect(frame.locator('.viewer-picture canvas')).toBeVisible();
  const fits = await sheetWidth(frame);
  await does(frame, 'larger').click();
  await expect.poll(() => sheetWidth(frame)).toBeGreaterThan(fits * 1.4);
  await does(frame, 'smaller').click();
  await does(frame, 'smaller').click();
  await expect.poll(() => sheetWidth(frame)).toBeLessThan(fits);
  await does(frame, 'fit-width').click();
  await expect(does(frame, 'fit-width')).toHaveAttribute('aria-pressed', 'true');
  const room = await frame.locator('.viewer-scroller').evaluate((box) => box.clientWidth);
  await expect.poll(() => sheetWidth(frame)).toBeGreaterThan(room * 0.9);
  await does(frame, 'fit-page').click();
  await expect.poll(async () => Math.abs((await sheetWidth(frame)) - fits)).toBeLessThan(2);
  await does(frame, 'next').click();
  await expect(viewer(frame).locator('h2')).toHaveText(title(3, 8));
  await does(frame, 'previous').click();
  await does(frame, 'previous').click();
  await expect(does(frame, 'previous')).toHaveAttribute('aria-disabled', 'true');
  await does(frame, 'close').click();
  await expect(viewer(frame)).toHaveCount(0);
});

test('the viewer works by keyboard, keeps the focus, and gives it back @cross', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'mobile', 'A keyboard');
  const frame = await openGrid(page);
  await frame.locator('[data-gap][tabindex="0"]').focus();
  await page.keyboard.press('p');
  await expect(viewer(frame).locator('h2')).toHaveText(title(1, 8));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(viewer(frame).locator('h2')).toHaveText(title(3, 8));
  await expect(frame.locator('.viewer-picture')).toBeVisible();
  const fits = await sheetWidth(frame);
  await page.keyboard.press('+');
  await expect.poll(() => sheetWidth(frame)).toBeGreaterThan(fits * 1.4);
  await page.keyboard.press('0');
  await expect.poll(async () => Math.abs((await sheetWidth(frame)) - fits)).toBeLessThan(2);
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let press = 0; press < 12; press++) {
      await page.keyboard.press(key);
      expect(
        await frame.evaluate(
          () => document.hasFocus() && document.activeElement?.closest('dialog') !== null,
        ),
        `${key}, ${String(press)}`,
      ).toBe(true);
    }
  }
  await page.keyboard.press('Escape');
  await expect(viewer(frame)).toHaveCount(0);
  await expect(frame.locator('[data-gap="2"]')).toBeFocused();
});

test('two fingers make the page larger, and the window stays as it is', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'A touch screen');
  const frame = await openGrid(page);
  await press(frame.locator('.page-enlarge').first());
  await expect(frame.locator('.viewer-picture canvas')).toBeVisible();
  const before = await sheetWidth(frame);
  const box = await frame.locator('.viewer-scroller').boundingBox();
  if (box === null) throw new Error('The viewer is not in view');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const session = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', apart: number) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd'
          ? []
          : [
              { x: x - apart, y, id: 0 },
              { x: x + apart, y, id: 1 },
            ],
    });
  await touch('touchStart', 30);
  for (const apart of [40, 50, 60, 75]) await touch('touchMove', apart);
  await touch('touchEnd', 0);
  await expect.poll(() => sheetWidth(frame)).toBeGreaterThan(before * 2);
  expect(await page.evaluate(() => visualViewport?.scale)).toBe(1);
});

for (const id of ['compress', 'merge', 'images-to-pdf', 'convert-image']) {
  test(`${id}: the page and every thumbnail open the viewer`, async ({ page }) => {
    const frame = await openTool(page, pathOf(id));
    await chooseFiles(frame, filesFor(id));
    await press(frame.locator('[data-look]'));
    await expect(frame.locator('.viewer-picture > *')).toBeVisible();
    await does(frame, 'close').click();
    if (id === 'compress') return;
    await press(frame.locator('button.preview').nth(1));
    // The second file, whatever comes before it.
    await expect(does(frame, 'previous')).toHaveAttribute('aria-disabled', 'false');
    await page.keyboard.press('Escape');
    await expect(viewer(frame)).toHaveCount(0);
  });
}
