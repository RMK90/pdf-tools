import { expect, test } from '@playwright/test';
import { readerPdf } from '../fixtures/reader.ts';
import { openComments } from './editor-ui.ts';
import { fixtureFile, pdfFile } from './frame.ts';
import { middleOf, openEditor, WORK, type Organiser } from './organise-ui.ts';
import { press } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** The panels beside the page: small pages, contents and comments. See docs/tools/edit-pdf-pages.md. */
const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

const book = () => ({
  ...{ name: 'book.pdf', mimeType: 'application/pdf' },
  buffer: Buffer.from(readerPdf()),
});
const book200 = () => pdfFile('long.pdf', 200);
function sideOf(ui: Organiser) {
  const panel = ui.frame.locator('.side-panel');
  const tiles = panel.locator('.tile');
  return {
    panel,
    tiles,
    tab: (name: string) => panel.locator(`[data-tab=${name}]`),
    current: panel.locator('.tile[aria-current=page]'),
    tile: (place: number) => panel.locator(`.tile[data-position="${String(place - 1)}"]`),
    order: () =>
      tiles.evaluateAll((all) =>
        all
          .toSorted(
            (one, other) => Number(one.dataset['position']) - Number(other.dataset['position']),
          )
          .map((tile) => Number(tile.dataset['page'])),
      ),
  };
}

for (const locale of toolLocales)
  test(`${locale}: a small page opens its page, and can be moved, copied and deleted there @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(WIDE);
    const ui = await openEditor(page, locale);
    const side = sideOf(ui);
    await expect(side.current).toHaveAttribute('data-position', '0');
    await press(side.tile(3));
    await expect(side.current).toHaveAttribute('data-position', '2');
    await side.tile(3).focus();
    await page.keyboard.press('Alt+ArrowUp');
    await expect.poll(side.order).toEqual([0, 2, 1, 3]);
    await expect(side.tile(2)).toBeFocused();
    await page.keyboard.press('ControlOrMeta+d');
    await expect.poll(side.order).toEqual([0, 2, 4, 1, 3]);
    await expect(side.tile(3)).toBeFocused();
    await page.keyboard.press('Delete');
    await expect.poll(side.order).toEqual([0, 2, 1, 3]);
  });

test('a small page is carried to another place @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await openEditor(page);
  const side = sideOf(ui);
  const [from, to] = [await middleOf(side.tile(1)), await middleOf(side.tile(3))];
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y + 50, { steps: 8 });
  await expect(side.panel.locator('.tile-gap')).toHaveAttribute('data-gap', '3');
  await page.mouse.up();
  await expect.poll(side.order).toEqual([1, 2, 0, 3]);
});

test('Delete takes the small page with the focus, not the open one, and undo keeps the focus @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await openEditor(page, 'en', pdfFile('report.pdf', 5));
  const side = sideOf(ui);
  await expect(side.current).toHaveAttribute('data-page', '0');
  // As a screen reader does it, without an arrow key or a click.
  await side.tile(3).focus();
  await page.keyboard.press('Delete');
  await expect.poll(side.order).toEqual([0, 1, 3, 4]);
  const fourth = side.panel.locator('.tile[data-page="3"]');
  await expect(fourth).toBeFocused();
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(side.order).toEqual([0, 1, 2, 3, 4]);
  await expect(fourth).toBeFocused();
  await page.keyboard.press('Delete');
  await expect.poll(side.order).toEqual([0, 1, 2, 4]);
});

test('the open page is in view in a long file, wherever people go @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await openEditor(page, 'en', book200());
  const side = sideOf(ui);
  expect(await side.tiles.count()).toBeLessThan(30);
  await side.tile(1).focus();
  await page.keyboard.press('End');
  await expect(side.tile(200)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(side.current).toHaveAttribute('data-position', '199');
  await expect(side.current).toBeInViewport();
});

test('the contents lead to their places, and a file without any has no such tab @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await openEditor(page, 'en', book());
  const side = sideOf(ui);
  await press(side.tab('contents'));
  const entries = side.panel.locator('.side-contents li');
  await expect(entries).toHaveCount(3);
  await press(side.panel.getByRole('button', { name: 'الفصل الأول' }));
  await expect(ui.frame.locator('.stage')).toHaveAttribute('data-number', '2');
  await expect(side.panel.locator('.side-contents [aria-current]')).toHaveCount(1);
});

test('a file without contents has no tab for them', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const side = sideOf(await openEditor(page, 'en', pdfFile('report.pdf', 2)));
  await expect(side.tab('pages')).toBeVisible();
  await expect(side.tab('comments')).toBeVisible();
  await expect(side.tab('contents')).toHaveCount(0);
});

for (const size of [WIDE, PHONE])
  test(`${String(size.width)}: every mark is listed with who wrote it, and a press goes there @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const ui = await openEditor(page, 'en', fixtureFile('marks'));
    await openComments(ui.frame);
    const panel = ui.frame.locator('.comments-panel');
    const cards = panel.locator('[data-comment]');
    await expect(cards.first()).toBeVisible(WORK);
    await expect(cards.first()).toBeFocused();
    expect(await cards.count()).toBeGreaterThan(3);
    await expect(panel.locator('.mark-by').first()).toBeVisible();
    await expect(panel.locator('.comment-replies').first()).toBeVisible();
    await press(cards.nth(1));
    if (size === PHONE) {
      await expect(panel).toHaveCount(0);
      return;
    }
    // Up to the edge of the window, without a strip beside it.
    const place = await panel.locator('.part-panel').evaluate((one) => {
      const { width, right } = one.getBoundingClientRect();
      return { width, beside: document.documentElement.clientWidth - right };
    });
    expect(place).toEqual({ width: 320, beside: 0 });
    await expect(panel.locator('.comment-card[data-chosen]')).toHaveCount(1);
    await expect(panel.locator('.comment-card[data-chosen]')).toBeInViewport();
    await cards.nth(1).focus();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
  });

test('the comments are listed once, on the side where they were opened last @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await openEditor(page, 'en', fixtureFile('marks'));
  const side = sideOf(ui);
  const cards = side.panel.locator('[data-comment]');
  const panel = ui.frame.locator('.comments-panel');
  await press(side.tab('comments'));
  await expect(cards.first()).toBeVisible(WORK);
  await openComments(ui.frame);
  await expect(panel).toBeVisible();
  await expect(cards).toHaveCount(0);
  await expect(side.tile(1)).toBeVisible();
  await press(side.tab('comments'));
  await expect(panel).toHaveCount(0);
  await expect(cards.first()).toBeVisible();
  await expect(side.tab('comments')).toBeFocused();
});

test('a file without marks says so', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await openEditor(page);
  await press(sideOf(ui).tab('comments'));
  await expect(ui.frame.getByText(ui.says('commentsNone'))).toBeVisible();
});
