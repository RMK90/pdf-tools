import { expect, test } from '@playwright/test';
import { chooseFiles, openTool, pdfFile } from './frame.ts';
import { measured } from './measure-step.ts';
import { chooseWay, press, showFiles } from './pages-ui.ts';
import { pages } from './site.ts';
import { filesFor } from './tool-files.ts';

/**
 * What can be pressed is at least 44 pixels high and wide, in the states that "first-window.spec.ts" and
 * "one-scrollbar.spec.ts" do not reach, which measure every tool.
 */
const path = (id: string, locale = 'en') =>
  pages.find((page) => page.id === id && page.locale === locale && !page.variant)?.path ?? '';
const windows = [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
];

for (const size of windows) {
  const at = `at ${String(size.width)}`;

  test(`split, ${at}: the files that pages are picked for`, async ({ page }) => {
    await page.setViewportSize(size);
    const frame = await openTool(page, path('split'));
    await chooseFiles(frame, [pdfFile('report.pdf', 12)]);
    await chooseWay(frame, 'pick');
    await showFiles(frame);
    await expect(frame.locator('.part-row').first()).toBeVisible();
    // The sheet of a phone slides in, and what is still below the window cannot be pressed.
    await frame
      .locator('.parts')
      .evaluate((parts) =>
        Promise.all(
          (parts.closest('.part-sheet')?.getAnimations() ?? []).map(({ finished }) => finished),
        ),
      );
    expect((await measured(frame)).small).toEqual([]);
  });

  test(`watermark, ${at}: the field for a picture comes below the choice, which stays`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const frame = await openTool(page, path('watermark'));
    await chooseFiles(frame, filesFor('watermark'));
    const choice = frame.locator('label', { has: frame.locator('input[value=picture]') });
    // Somebody has come to the choice, and sees what it does.
    await choice.evaluate((label) => {
      label.scrollIntoView({ block: 'center' });
    });
    const before = await choice.boundingBox();
    await press(choice);
    await expect(frame.locator('.sign-image')).toBeVisible();
    expect((await choice.boundingBox())?.y).toBeCloseTo(before?.y ?? NaN, 0);
    expect((await measured(frame)).small).toEqual([]);
  });

  test(`merge, ${at}: long names stay in their place`, async ({ page }) => {
    await page.setViewportSize(size);
    const name = 'a report about everything that happened in the last quarter of the year';
    const frame = await openTool(page, path('merge'));
    await chooseFiles(frame, [pdfFile(`${name}.pdf`, 3), pdfFile(`${name} (2).pdf`, 4)]);
    const line = frame.locator('.stage-pages');
    await expect(line).toContainText(name);
    // Not over what stands above and below it.
    const [all, words] = await Promise.all([
      line.boundingBox(),
      line.locator('[aria-live]').boundingBox(),
    ]);
    expect(words?.height).toBeLessThanOrEqual(all?.height ?? 0);
    await expect(line.locator('[aria-live]')).toBeInViewport();
    const { small, beyond } = await measured(frame);
    expect({ small, beyond }).toEqual({ small: [], beyond: [] });
  });

  test(`compress, ${at}: the closer look has its buttons in one row`, async ({ page }) => {
    await page.setViewportSize(size);
    const frame = await openTool(page, path('compress'));
    await chooseFiles(frame, filesFor('compress'));
    await press(frame.locator('[data-action=start]'));
    await press(frame.locator('.made').first());
    const placeOf = async (what: string) => {
      const box = await frame.locator(`.viewer [data-viewer=${what}]`).boundingBox();
      if (box === null) throw new Error(`no ${what}`);
      return box;
    };
    const [larger, close] = [await placeOf('larger'), await placeOf('close')];
    expect(close.y).toBe(larger.y);
    expect(close.x).toBeGreaterThan(larger.x);
  });

  test(`inspect, ${at}: no page of the result lies over its number`, async ({ page }) => {
    await page.setViewportSize(size);
    const frame = await openTool(page, path('inspect'));
    await chooseFiles(frame, filesFor('inspect'));
    await expect(frame.locator('.inspect-looking')).toHaveCount(0);
    await press(frame.locator('[data-action=start]'));
    const pictures = frame.locator('.made-pages .made > *');
    await expect(pictures).toHaveCount(2);
    const spills = await pictures.evaluateAll((all) =>
      all.map((picture) => {
        const [inner, outer] = [picture, picture.parentElement].map((one) =>
          one?.getBoundingClientRect(),
        );
        return Math.round((inner?.bottom ?? 0) - (outer?.bottom ?? 0));
      }),
    );
    expect(Math.max(...spills)).toBeLessThanOrEqual(0);
  });

  test(`reorder, ${at}: nothing lies over the help`, async ({ page }) => {
    await page.setViewportSize(size);
    const frame = await openTool(page, path('reorder'));
    await chooseFiles(frame, filesFor('reorder'));
    await press(frame.locator('[data-help]'));
    const help = frame.locator('.help-text');
    await expect(help).toBeVisible();
    const isOnTop = await help.evaluate((box) => {
      const { left, top, width, height } = box.getBoundingClientRect();
      return [0.1, 0.3, 0.5, 0.7, 0.9].map((part) =>
        box.contains(document.elementFromPoint(left + width / 2, top + height * part)),
      );
    });
    expect(isOnTop).toEqual([true, true, true, true, true]);
  });

  for (const id of ['merge', 'images-to-pdf']) {
    test(`${id}, ${at}: the row of a file is as high as its words and buttons, and no higher`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const frame = await openTool(page, path(id));
      await chooseFiles(frame, filesFor(id));
      const rows = frame.locator('.workspace-side .file');
      await expect(rows.nth(1).locator('.hint')).toBeVisible();
      for (const row of await rows.all()) {
        const box = await row.boundingBox();
        expect(box?.height).toBeLessThan(110);
      }
    });
  }

  for (const locale of ['ar', 'fr'] as const) {
    test(`reorder, ${at}, ${locale}: where a page was stands in one line below it @cross`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const frame = await openTool(page, path('reorder', locale));
      await chooseFiles(frame, [pdfFile('report.pdf', 12)]);
      await frame.locator('.page-cell').first().focus();
      await page.keyboard.press('Control+End');
      await page.keyboard.press('Control+Alt+Home');
      const was = frame.locator('.page-was');
      await expect(was).toHaveCount(12);
      const spills = await was.evaluateAll((all) =>
        all.map((text) => {
          const line = text.parentElement?.getBoundingClientRect();
          const cell = text.closest('.page-cell')?.getBoundingClientRect();
          const own = text.getBoundingClientRect();
          if (line === undefined || cell === undefined) return 'no cell';
          return own.height > line.height || own.left < cell.left - 1 || own.right > cell.right + 1;
        }),
      );
      expect(spills).toEqual(spills.map(() => false));
    });
  }

  for (const locale of ['ar', 'en'] as const) {
    test(`header-footer, ${at}, ${locale}: a text is said below the place where it goes @cross`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const frame = await openTool(page, path('header-footer', locale));
      await chooseFiles(frame, filesFor('header-footer'));
      // The date, at the end of a line of this language, and the number of the page.
      await press(frame.locator('.slot-starts button').last());
      await expect(frame.locator('[data-slot-says=headerEnd]')).toContainText(/\d{4}/);
      for (const slot of ['headerEnd', 'footerCenter']) {
        const [says, place] = await Promise.all([
          frame.locator(`[data-slot-says=${slot}]`).boundingBox(),
          frame.locator(`[data-slot=${slot}]`).boundingBox(),
        ]);
        expect(Math.abs((says?.x ?? 0) - (place?.x ?? NaN))).toBeLessThanOrEqual(2);
      }
    });
  }
}
