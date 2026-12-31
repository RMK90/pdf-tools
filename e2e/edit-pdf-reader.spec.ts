import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createSays, createTranslator, type Locale } from '@pdf-tools/i18n';
import {
  chooseFiles,
  fixtureFile,
  openPages,
  openTab,
  openTool,
  pdfFile,
  resultLink,
  toolPages,
} from './frame.ts';
import { controls, download, openPdf, press, pull, swipe, tool } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** The editor as a reader: the pages one under the other. See docs/tools/edit-pdf-reader.md. */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };

function reader(frame: Frame, locale: Locale) {
  const ui = controls(frame, locale, ID);
  const t = createTranslator(locale);
  return {
    ...ui,
    says: createSays(locale, ui.labels.says),
    frame,
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    placed: frame.locator('[data-placed]'),
    layer: frame.locator('.placed-layer'),
    view: frame.locator('.stage-scroller'),
    at: frame.locator('.stage-pages [aria-live]'),
    strip: frame.locator('.editor-strip'),
    tab: (name: string) => frame.locator(`[data-tab="${name}"]`),
    current: frame.locator('.page-cell[aria-current]'),
    /** The pages that are in the view or near it, by their number in the file from 1. */
    sheets: frame.locator('.stage-page'),
    sheet: (number: number) => frame.locator(`.stage-page[data-number="${String(number - 1)}"]`),
    open: frame.locator('.stage'),
    field: (name: string) => frame.locator(`.stage [data-field="${name}"]`),
  };
}
type Reader = ReturnType<typeof reader>;

async function open(page: Page, locale: Locale = 'en', file = pdfFile('report.pdf', 4)) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = reader(frame, locale);
  await chooseFiles(frame, [file]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return ui;
}
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};
/** Scrolls so that a page begins this far below the top of the view, in pixels. */
async function scrollTo(ui: Reader, number: number, below = 20) {
  // Only pages near the view are there, so it takes a few steps to one that is further away.
  await expect(async () => {
    const [first] = await ui.sheets.evaluateAll((all) =>
      all.map((one) => Number(one.getAttribute('data-number'))),
    );
    if ((await ui.sheet(number).count()) > 0) return;
    await ui.view.evaluate(
      (view, by) => {
        view.scrollTop += by * view.clientHeight * 0.7;
      },
      number - 1 > (first ?? 0) ? 1 : -1,
    );
    expect(await ui.sheet(number).count()).toBe(1);
  }).toPass();
  await ui.view.evaluate(
    (view, [at, room]) => {
      const sheet = view.querySelector(`.stage-page[data-number="${String(at)}"]`);
      if (sheet === null) throw new Error('The page is not near the view');
      view.scrollTop +=
        sheet.getBoundingClientRect().top - view.getBoundingClientRect().top - (room ?? 0);
    },
    [number - 1, below],
  );
}
/** On a phone the options lie over the page until they are closed. */
async function putAway(ui: Reader) {
  const close = ui.strip.locator('[data-close]');
  if ((await close.count()) > 0) await press(close);
}

for (const locale of own) {
  for (const size of [WIDE, PHONE]) {
    test(`${locale}, ${String(size.width)}: the pages follow one another, and the one in view is open @cross`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const ui = await open(page, locale);
      await expect(ui.at).toHaveText(ui.t('stage.page', { page: 1, total: 4 }));
      await scrollTo(ui, 2, 100);
      const [first, second] = [await boxOf(ui.sheet(1)), await boxOf(ui.sheet(2))];
      expect(second.y).toBeGreaterThan(first.y + first.height);
      expect(second.y).toBeLessThan(first.y + first.height + 30);

      await scrollTo(ui, 2);
      await expect(ui.at).toHaveText(ui.t('stage.page', { page: 2, total: 4 }));
      await expect(ui.sheet(2)).toHaveClass(/\bstage\b/);
      await expect(ui.sheet(2)).toHaveAttribute('data-drawn', 'true', WORK);
      await expect(ui.open).toHaveCount(1);
      if (size === WIDE) {
        await expect(ui.current).toHaveAccessibleName(
          ui.t('pages.pageAt', { page: 2, position: 2 }),
        );
      }
      // The buttons go on from there, and back to the top of a page.
      await press(ui.frame.locator('[data-page=later]'));
      await expect(ui.at).toHaveText(ui.t('stage.page', { page: 3, total: 4 }));
      await expect(ui.sheet(3)).toHaveClass(/\bstage\b/);
      const [view, third] = [await boxOf(ui.view), await boxOf(ui.sheet(3))];
      expect(third.y).toBeGreaterThanOrEqual(view.y);
      expect(third.y).toBeLessThan(view.y + 60);
    });
  }
}

test('of a long file, only the pages near the view are there @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page, 'en', pdfFile('long.pdf', 2000));
  expect(await ui.sheets.count()).toBeLessThan(6);
  await ui.view.evaluate((view) => {
    view.scrollTop = view.scrollHeight;
  });
  await expect(ui.at).toHaveText('Page 2,000 of 2,000');
  await expect(ui.sheet(2000)).toHaveClass(/\bstage\b/);
  await expect(ui.sheet(2000)).toHaveAttribute('data-drawn', 'true', WORK);
  expect(await ui.sheets.count()).toBeLessThan(6);
  await expect(ui.sheet(1)).toHaveCount(0);
  // The pictures of pages that are out of view are let go, so all of them together take no more memory
  // than the one large page did before.
  const pixels = await ui.frame
    .locator('.page-picture canvas')
    .evaluateAll((all) =>
      all.reduce(
        (sum, one) => sum + (one as HTMLCanvasElement).width * (one as HTMLCanvasElement).height,
        0,
      ),
    );
  expect(pixels).toBeGreaterThan(100_000);
  expect(pixels).toBeLessThan(8_300_000);
});

test('what lies on other pages is seen there, and can be used with the first press @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  const { width, height } = await boxOf(ui.layer);
  await scrollTo(ui, 1, -height / 2);
  await ui.layer.click({ position: { x: width * 0.4, y: height * 0.8 } });
  await page.keyboard.insertText('Hello');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toBeFocused();
  const live = await boxOf(ui.placed);
  // Both pages are in view, and the second has more of it.
  await scrollTo(ui, 2, 330);
  await press(ui.tab('pages'));
  await ui.sheet(2).click({ position: { x: 20, y: 60 } });
  await expect(ui.sheet(2)).toHaveClass(/\bstage\b/);
  await expect(ui.placed).toHaveCount(0);
  const still = ui.sheet(1).locator('.still-item');
  await expect(still.locator('canvas')).toBeVisible();
  const seen = await boxOf(still);
  expect(seen.width).toBeCloseTo(live.width, 0);
  expect(seen.x).toBeCloseTo(live.x, 0);
  await expect(ui.sheet(1).locator('button, input')).toHaveCount(0);

  // Taken hold of and dragged at once, although its page was not the open one.
  const middle = { x: seen.x + seen.width / 2, y: seen.y + seen.height / 2 };
  await pull(page, middle, { x: middle.x + 60, y: middle.y - 40 });
  await expect(ui.sheet(1)).toHaveClass(/\bstage\b/);
  await expect(ui.tab('text')).toHaveAttribute('aria-selected', 'true');
  const moved = await boxOf(ui.placed);
  expect(Math.abs(moved.x - seen.x - 60)).toBeLessThan(3);
  expect(Math.abs(moved.y - seen.y + 40)).toBeLessThan(3);
});

for (const isTouch of [false, true]) {
  test.describe(isTouch ? 'by a finger' : 'by the mouse', () => {
    test.use({ hasTouch: isTouch, viewport: isTouch ? PHONE : WIDE });

    test('a press on the next page writes there, and nothing moves under it @cross', async ({
      page,
    }) => {
      const ui = await open(page);
      await scrollTo(ui, 2, 330);
      await expect(ui.sheet(1)).toBeVisible();
      await openTab(ui.frame, 'text');
      await putAway(ui);
      // Whichever of the two is open, the other one is pressed.
      const other = (await ui.sheet(1).getAttribute('class'))?.includes('stage ') ? 2 : 1;
      const [view, box] = [await boxOf(ui.view), await boxOf(ui.sheet(other))];
      const y = other === 2 ? view.y + view.height - 40 : view.y + 60;
      const x = box.x + box.width / 3;
      if (isTouch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await expect(ui.sheet(other)).toHaveClass(/\bstage\b/);
      await expect(ui.typing).toBeFocused();
      const typed = await boxOf(ui.typing);
      expect(Math.abs(typed.y + typed.height / 2 - y)).toBeLessThan(20);
      await page.keyboard.insertText('There');
      await page.keyboard.press('Escape');
      await expect(ui.placed).toHaveCount(1);
      await press(ui.start);
      await expect(resultLink(ui.frame)).toBeVisible(WORK);
      const pdf = openPdf((await download(page, resultLink(ui.frame))).bytes);
      expect(
        pdf
          .loadPage(other - 1)
          .toStructuredText('')
          .asText(),
      ).toContain('There');
    });

    test('a press on a field of the next page fills it in @cross', async ({ page }) => {
      const ui = await open(page, 'en', fixtureFile('form-pages', 'form.pdf'));
      await scrollTo(ui, 2, 300);
      const field = ui.sheet(2).locator('.form-control').first();
      await expect(field).toBeVisible();
      if ((await ui.sheet(2).getAttribute('class'))?.includes('stage ')) {
        await scrollTo(ui, 2, 480);
        await expect(ui.sheet(1)).toHaveClass(/\bstage\b/);
      }
      const box = await boxOf(field);
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      if (isTouch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await expect(ui.sheet(2)).toHaveClass(/\bstage\b/);
      await expect(ui.tab('form')).toHaveAttribute('aria-selected', 'true');
      await expect(ui.sheet(2).locator('.form-control:focus')).toHaveCount(1);
    });
  });
}

test('a page stays open while something on it is worked on and in view', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  const { width, height } = await boxOf(ui.layer);
  await scrollTo(ui, 1, -height / 2);
  await ui.layer.click({ position: { x: width * 0.4, y: height * 0.9 } });
  await page.keyboard.insertText('Hello');
  // The next page fills most of the view, and the box that is typed in is still there.
  await scrollTo(ui, 2, 200);
  await expect(ui.at).toHaveText('Page 2 of 4');
  await page.keyboard.insertText(' there');
  await expect(ui.typing).toHaveValue('Hello there');
  await expect(ui.sheet(1)).toHaveClass(/\bstage\b/);
  // Out of view, it is left as with a click elsewhere, and nothing of it is lost.
  await scrollTo(ui, 3);
  await expect(ui.sheet(3)).toHaveClass(/\bstage\b/);
  await expect(ui.typing).toHaveCount(0);
  await press(ui.frame.locator('[data-page=earlier]'));
  await press(ui.frame.locator('[data-page=earlier]'));
  await expect(ui.placed).toHaveAccessibleName(ui.t('text.item', { text: 'Hello there' }));
});

test('moved, turned and deleted pages stand where they are now, and the view stays', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await openPages(ui.frame);
  await press(ui.button(ui.t('pages.rotateRight')));
  await expect
    .poll(async () => (await boxOf(ui.sheet(1))).width / (await boxOf(ui.sheet(1))).height)
    .toBeGreaterThan(1);
  await press(ui.button(ui.t('pages.later')));
  await expect(ui.at).toHaveText('Page 2 of 4');
  const [view, first] = [await boxOf(ui.view), await boxOf(ui.sheet(1))];
  expect(Math.abs(first.y - view.y)).toBeLessThan(60);
  await press(ui.button(ui.t('pages.delete')));
  await expect(ui.sheet(1)).toHaveCount(0);
  await expect(ui.at).toHaveText('Page 2 of 3');
  await expect(ui.sheet(3)).toHaveClass(/\bstage\b/);
  expect(Math.abs((await boxOf(ui.sheet(3))).y - view.y)).toBeLessThan(60);
});

test.describe('390, by a finger', () => {
  test.use({ hasTouch: true, viewport: PHONE });

  test('scrolling goes from page to page, and begins no text', async ({ page }) => {
    const ui = await open(page);
    const { x, y, width, height } = await boxOf(ui.view);
    for (let time = 0; time < 3; time++) {
      await swipe(page, { x: x + width / 2, y: y + height - 40 }, { x: x + width / 2, y: y + 30 });
    }
    await expect(ui.at).not.toHaveText('Page 1 of 4');
    await expect(ui.typing).toHaveCount(0);
  });
});
