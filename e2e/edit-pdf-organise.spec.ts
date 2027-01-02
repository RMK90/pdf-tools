import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fixtureFile, pdfFile, resultLink, saveFile } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import {
  act,
  carry,
  hasFinger,
  middleOf,
  openEditor,
  openOrganiser,
  orderOf,
  organise,
  organiser,
  textsOf,
  WORK,
  type Organiser,
} from './organise-ui.ts';
import { download, openPdf, pageNumbers, press, rotations, swipe } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** All pages at once: docs/tools/edit-pdf-pages.md. Adding pages: edit-pdf-add-pages.spec.ts. */
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const NARROWEST = { width: 320, height: 640 };

/** Saves the whole file, from the view of one page. */
async function saved(page: Page, ui: Organiser) {
  await press(ui.act('done'));
  await saveFile(ui.frame);
  const { name, bytes } = await download(page, resultLink(ui.frame));
  return { name, pdf: openPdf(bytes) };
}
/** Chooses pages by the places where they stand. */
async function choose(ui: Organiser, ...places: number[]) {
  const isToggle = await hasFinger(ui);
  if (isToggle && (await ui.chosen.count()) > 0) {
    await press(ui.counted);
    await press(ui.act('none'));
    await ui.frame.page().keyboard.press('Escape');
  }
  for (const [at, place] of places.entries()) {
    if (isToggle) await press(ui.tile(place));
    else await ui.tile(place).click(at === 0 ? {} : { modifiers: ['ControlOrMeta'] });
  }
  await expect(ui.chosen).toHaveCount(places.length);
}

for (const locale of toolLocales) {
  test(`${locale}: pages are moved, turned, copied and deleted together, without any network activity @cross`, async ({
    page,
  }) => {
    let ui = organiser(page.mainFrame(), locale);
    await expectNoNetwork(page, {
      async load() {
        ui = await openOrganiser(page, locale, pdfFile('report.pdf', 5));
        await expect(ui.tiles.first().locator('img')).toBeVisible(WORK);
      },
      async operate() {
        await choose(ui, 2, 3);
        await expect(ui.counted).toContainText(ui.says('organiseCount', { count: 2 }));
        // Both go behind the last one.
        await carry(page, ui, { from: 2, to: 5, side: 'after' });
        await expect.poll(() => orderOf(ui)).toEqual([0, 3, 4, 1, 2]);
        await act(ui, 'rotate');
        await act(ui, 'duplicate');
        await expect.poll(() => orderOf(ui)).toEqual([0, 3, 4, 1, 2, 5, 6]);
        // The copies are chosen now.
        await expect(ui.chosen).toHaveCount(2);
        await choose(ui, 1);
        await act(ui, 'delete');
        await expect.poll(() => orderOf(ui)).toEqual([3, 4, 1, 2, 5, 6]);
        await press(ui.act('done'));
        await saveFile(ui.frame);
      },
    });
    const { name, bytes } = await download(page, resultLink(ui.frame));
    expect(name).toBe('report-edited.pdf');
    const pdf = openPdf(bytes);
    expect(pageNumbers(pdf)).toEqual([4, 5, 2, 3, 2, 3]);
    expect(rotations(pdf)).toEqual([0, 0, 90, 90, 90, 90]);
  });

  test(`${locale}: a page lands in the gap that is shown, and Escape puts it back @cross`, async ({
    page,
  }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 768, 'With a mouse');
    const ui = await openOrganiser(page, locale);
    await carry(page, ui, { from: 4, to: 2, side: 'before' }, async () => {
      // Between the two, on the side where the line of text comes from.
      await expect(ui.gap).toHaveAttribute('data-gap', '1');
      const [gap, first, second] = await Promise.all(
        [ui.gap, ui.tile(1), ui.tile(2)].map(middleOf),
      );
      if (!gap || !first || !second) throw new Error('Not visible');
      const [low, high] = [Math.min(first.x, second.x), Math.max(first.x, second.x)];
      expect(gap.x).toBeGreaterThan(low);
      expect(gap.x).toBeLessThan(high);
    });
    await expect.poll(() => orderOf(ui)).toEqual([0, 3, 1, 2]);
    await carry(page, ui, { from: 1, to: 4, side: 'after' }, async () => {
      await page.keyboard.press('Escape');
      await expect(ui.gap).toHaveCount(0);
    });
    expect(await orderOf(ui)).toEqual([0, 3, 1, 2]);
  });
}

test('Ctrl adds a page, Shift all up to one, and the count says how many @cross', async ({
  page,
}) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, 'With a mouse');
  const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 8));
  await expect(ui.counted).toContainText(ui.says('organiseNone'));
  for (const name of ['rotate', 'duplicate', 'extract', 'crop', 'delete']) {
    await expect(ui.act(name)).toHaveAttribute('aria-disabled', 'true');
    // And it looks like it, also in the colours of its bar.
    await expect(ui.act(name)).toHaveCSS('opacity', '0.45');
  }
  await ui.tile(2).click();
  await ui.tile(5).click({ modifiers: ['Shift'] });
  await expect(ui.chosen).toHaveCount(4);
  await ui.tile(7).click({ modifiers: ['ControlOrMeta'] });
  await ui.tile(3).click({ modifiers: ['ControlOrMeta'] });
  await expect(ui.counted).toContainText(ui.says('organiseCount', { count: 4 }));
  // A click alone chooses that one.
  await ui.tile(1).click();
  await expect(ui.chosen).toHaveCount(1);
  await ui.tile(1).focus();
  await page.keyboard.press('ControlOrMeta+a');
  await expect(ui.chosen).toHaveCount(8);
  await page.keyboard.press('Escape');
  await expect(ui.chosen).toHaveCount(0);
});

test('pages are chosen by typing their numbers @cross', async ({ page }) => {
  const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 8));
  await press(ui.counted);
  await ui.ranges.fill('2-3, 9');
  await expect(
    ui.frame.getByText(ui.t('pages.rangeError.out-of-range', { part: '9', count: 8 })),
  ).toBeVisible();
  await ui.ranges.fill('2-3, 7-');
  await expect(ui.chosen).toHaveCount(4);
  await press(ui.act('all'));
  await expect(ui.chosen).toHaveCount(8);
  await press(ui.act('none'));
  await expect(ui.chosen).toHaveCount(0);
  await ui.ranges.fill('5');
  await page.keyboard.press('Enter');
  await expect(ui.ranges).toHaveCount(0);
  await expect(ui.counted).toBeFocused();
  await expect(ui.tile(5)).toHaveAttribute('aria-selected', 'true');
});

test('everything works with the keys alone, and says what moved where @cross', async ({ page }) => {
  const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 6));
  const said = (text: string) => expect(ui.status.filter({ hasText: text })).not.toHaveCount(0);
  // The open page has the focus at once.
  await expect(ui.tile(1)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await page.keyboard.press('Shift+ArrowRight');
  await expect(ui.chosen).toHaveCount(2);
  await expect(ui.tile(3)).toBeFocused();
  await page.keyboard.press('Alt+ArrowRight');
  await expect.poll(() => orderOf(ui)).toEqual([0, 3, 1, 2, 4, 5]);
  await said(ui.t('pages.movedMany', { count: 2, position: 3 }));
  await page.keyboard.press('ControlOrMeta+d');
  await expect.poll(() => orderOf(ui)).toEqual([0, 3, 1, 2, 6, 7, 4, 5]);
  await said(ui.says('organiseCopied', { count: 2 }));
  await page.keyboard.press('r');
  await said(ui.t('pages.rotatedMany', { count: 2 }));
  await page.keyboard.press('Escape');
  await expect(ui.chosen).toHaveCount(0);
  // With none chosen, the keys are about the page that has the focus.
  await page.keyboard.press('ControlOrMeta+Home');
  await page.keyboard.press('Alt+ArrowRight');
  await said(ui.t('pages.moved', { page: 1, position: 2, total: 8 }));
  await page.keyboard.press('Delete');
  await expect.poll(() => orderOf(ui)).toEqual([3, 1, 2, 6, 7, 4, 5]);
  await expect(ui.tile(2)).toBeFocused();
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(() => orderOf(ui)).toEqual([3, 0, 1, 2, 6, 7, 4, 5]);
  await expect(ui.tiles.and(ui.frame.locator(':focus'))).toHaveCount(1);
  // Enter leads to the page itself.
  await page.keyboard.press('Enter');
  await expect(ui.view).toHaveCount(0);
  await page.keyboard.press('ControlOrMeta+s');
  await expect(resultLink(ui.frame)).toBeVisible(WORK);
  const { bytes } = await download(page, resultLink(ui.frame));
  expect(pageNumbers(openPdf(bytes))).toEqual([4, 1, 2, 3, 2, 3, 5, 6]);
});

test('in Arabic the arrow keys go where they point @cross', async ({ page }) => {
  const ui = await openOrganiser(page, 'ar', pdfFile('report.pdf', 6));
  await expect(ui.tile(1)).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(ui.tile(2)).toBeFocused();
  const [first, second] = [await middleOf(ui.tile(1)), await middleOf(ui.tile(2))];
  expect(second.x).toBeLessThan(first.x);
  await page.keyboard.press('Alt+ArrowLeft');
  await expect.poll(() => orderOf(ui)).toEqual([0, 2, 1, 3, 4, 5]);
});

test('a file keeps one page at least, and says so', async ({ page }) => {
  const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 3));
  await ui.tile(1).focus();
  await page.keyboard.press('ControlOrMeta+a');
  await act(ui, 'delete');
  await expect(ui.frame.getByText(ui.t('pages.keepOne'))).toBeVisible();
  await expect(ui.tiles).toHaveCount(3);
  // From the button that was pressed, too.
  await page.keyboard.press('Escape');
  await expect(ui.chosen).toHaveCount(0);
  await choose(ui, 1, 2);
  await act(ui, 'delete');
  await expect(ui.tiles).toHaveCount(1);
});

test('some pages are saved as a file of their own, and the work goes on @cross', async ({
  page,
}) => {
  const ui = await openOrganiser(page);
  await choose(ui, 2, 4);
  await act(ui, 'extract');
  await expect(resultLink(ui.frame)).toBeVisible(WORK);
  const { name, bytes } = await download(page, resultLink(ui.frame));
  expect(name).toBe('report-extracted.pdf');
  expect(pageNumbers(openPdf(bytes))).toEqual([2, 4]);
});

test('chosen pages are cropped with one box, which undo takes away @cross', async ({ page }) => {
  const ui = await openOrganiser(page);
  await choose(ui, 2, 3);
  await act(ui, 'crop');
  const box = ui.frame.locator('[data-box]');
  await expect(box).toBeFocused();
  for (let step = 0; step < 20; step++) await page.keyboard.press('Shift+ArrowUp');
  await press(ui.act('crop-done'));
  await expect(ui.view.locator('[data-cropped]')).toHaveCount(2);
  const { pdf } = await saved(page, ui);
  const heights = [0, 1, 2, 3].map((at) => {
    const [, top, , bottom] = pdf.loadPage(at).getBounds();
    return Math.round(bottom - top);
  });
  expect(heights[1]).toBeLessThan((heights[0] ?? 0) * 0.9);
  expect(heights[2]).toBe(heights[1]);
  expect(heights[3]).toBe(heights[0]);
});

test('pages of several files go through every action @cross', async ({ page }) => {
  const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 2));
  await ui.picker.setInputFiles([fixtureFile('collision-first')]);
  // New pages are chosen when they are there.
  await expect(ui.chosen).toHaveCount(2, WORK);
  await act(ui, 'rotate');
  await act(ui, 'duplicate');
  await expect(ui.tiles).toHaveCount(6);
  await act(ui, 'crop');
  for (let step = 0; step < 10; step++) await page.keyboard.press('Shift+ArrowUp');
  await press(ui.act('crop-done'));
  await expect(ui.view.locator('[data-cropped]')).toHaveCount(2);
  await ui.tile(1).focus();
  await page.keyboard.press('Escape');
  await choose(ui, 3);
  await act(ui, 'delete');
  const places = await orderOf(ui);
  expect(places).toHaveLength(5);
  const { pdf } = await saved(page, ui);
  const texts = textsOf(pdf);
  expect(texts).toHaveLength(5);
  const added = texts.filter((text) => text.includes('The first file'));
  expect(added).toHaveLength(3);
  expect(rotations(pdf).filter((turn) => turn === 90)).toHaveLength(3);
});

test('what was put on a page is on its copy too, and one undo takes both away @cross', async ({
  page,
}) => {
  const ui = await openEditor(page, 'en', fixtureFile('collision-first'));
  const field = ui.frame.locator('.form-layer').getByRole('textbox').first();
  await field.fill('Mona');
  await organise(ui);
  const before = await ui.tiles.count();
  await choose(ui, 1);
  await act(ui, 'duplicate');
  await expect(ui.tiles).toHaveCount(before + 1);
  await page.keyboard.press('ControlOrMeta+z');
  await expect(ui.tiles).toHaveCount(before);
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect(ui.tiles).toHaveCount(before + 1);
  const { pdf } = await saved(page, ui);
  const answers = [0, 1].map((at) =>
    pdf
      .loadPage(at)
      .getWidgets()
      .filter((widget) => widget.isText() && widget.getValue() === 'Mona')
      .map((widget) => widget.getName()),
  );
  expect(answers[0]).toHaveLength(1);
  expect(answers[1]).toHaveLength(1);
  expect(answers[0]).not.toEqual(answers[1]);
});

test('only the pages in view are drawn, however many there are', async ({ page }) => {
  const ui = await openOrganiser(page, 'en', pdfFile('long.pdf', 2000));
  expect(await ui.tiles.count()).toBeLessThan(80);
  await ui.tile(1).focus();
  await page.keyboard.press('ControlOrMeta+End');
  await expect(ui.tile(2000)).toBeFocused();
  await expect(ui.tile(2000).locator('img')).toBeVisible(WORK);
  expect(await ui.tiles.count()).toBeLessThan(80);
});

test('the menu of the right mouse button has the same actions', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, 'With a mouse');
  const ui = await openOrganiser(page);
  await ui.tile(3).click({ button: 'right' });
  await expect(ui.chosen).toHaveCount(1);
  await expect(ui.frame.locator('[role=menu] [data-item]')).toHaveCount(5);
  await press(ui.frame.locator('[data-item=duplicate]'));
  await expect.poll(() => orderOf(ui)).toEqual([0, 1, 2, 4, 3]);
});

for (const locale of ['en', 'ar'] as const)
  for (const size of [WIDE, PHONE, NARROWEST])
    test(`${locale}, ${String(size.width)}: nothing stands in the way of a screen reader`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const ui = await openOrganiser(page, locale);
      const violations = async () =>
        (await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => [
          id,
          nodes.map((node) => node.html),
        ]);
      expect(await violations()).toEqual([]);
      const sideways = () =>
        ui.frame.evaluate(() => {
          const { scrollWidth, clientWidth } = document.documentElement;
          return scrollWidth - clientWidth;
        });
      expect(await sideways()).toBe(0);
      // Large enough for a finger.
      expect((await ui.tile(1).boundingBox())?.width).toBeGreaterThanOrEqual(44);
      await press(ui.tile(2));
      await press(ui.counted);
      expect(await violations()).toEqual([]);
      await page.keyboard.press('Escape');
      await act(ui, 'crop');
      expect(await violations()).toEqual([]);
    });

test.describe('with a finger', () => {
  test.use({ hasTouch: true, viewport: PHONE });
  test.skip(({ browserName }) => browserName !== 'chromium', 'Real touch events');

  test('a tap chooses, a held page is carried, and a quick pull scrolls', async ({ page }) => {
    const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 12));
    await ui.tile(1).tap();
    await ui.tile(2).tap();
    await expect(ui.chosen).toHaveCount(2);
    await ui.tile(1).tap();
    await expect(ui.chosen).toHaveCount(1);
    await ui.tile(2).tap();
    await carry(page, ui, { from: 1, to: 4, side: 'after' });
    await expect.poll(async () => (await orderOf(ui)).slice(0, 5)).toEqual([1, 2, 3, 0, 4]);
    // No page was chosen or moved by a finger that scrolls.
    const grid = ui.view.locator('.tiles');
    const before = await grid.evaluate((element) => element.scrollTop);
    const from = await middleOf(ui.tile(3));
    await swipe(page, from, { x: from.x, y: from.y - 250 });
    await expect
      .poll(() => grid.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(before + 50);
    await expect(ui.chosen).toHaveCount(0);
    expect((await orderOf(ui)).slice(0, 5)).toEqual([1, 2, 3, 0, 4]);
  });

  test('undo and every action are in reach', async ({ page }) => {
    const ui = await openOrganiser(page);
    await ui.tile(2).tap();
    for (const name of ['rotate', 'duplicate', 'extract', 'crop', 'delete']) {
      const box = await ui.act(name).boundingBox();
      expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
    }
    await ui.act('delete').tap();
    await expect(ui.tiles).toHaveCount(3);
    await ui.act('undo').tap();
    await expect(ui.tiles).toHaveCount(4);
    await ui.act('back').tap();
    await expect(ui.view).toHaveCount(0);
  });
});
