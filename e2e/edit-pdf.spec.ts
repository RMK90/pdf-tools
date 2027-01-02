import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createSays, createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import { writtenLines } from '../fixtures/written-text.ts';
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
import { expectNoNetwork } from './no-network.ts';
import { controls, download, dragPage, openPdf, pageNumbers, press, tool } from './pages-ui.ts';
import { pages, siteLocales, toolLocales } from './site.ts';

/** Text and the order of the pages in one tool, see docs/tools/edit-pdf.md. */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };

function editor(frame: Frame, locale: Locale) {
  const ui = controls(frame, locale, ID);
  const t = createTranslator(locale);
  return {
    ...ui,
    says: createSays(locale, ui.labels.says),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    placed: frame.locator('[data-placed]'),
    layer: frame.locator('.placed-layer'),
    stage: frame.locator('.stage-scroller'),
    at: frame.locator('.stage-pages [aria-live]'),
    strip: frame.locator('.editor-strip'),
    tab: (name: string) => frame.locator(`[data-tab="${name}"]`),
    later: frame.locator('[data-page=later]'),
    current: frame.locator('.page-cell[aria-current]'),
    hint: frame.locator('.start-says'),
  };
}
type Editor = ReturnType<typeof editor>;

async function open(page: Page, locale: Locale = 'en', file = pdfFile('report.pdf', 4)) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = editor(frame, locale);
  await chooseFiles(frame, [file]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return { frame, ui };
}

/** Clicks the page that is open, at a share of its width and height, and types there. */
async function write(page: Page, ui: Editor, text: string, [x, y] = [0.4, 0.5]) {
  // On a phone the options lie over the page until they are closed.
  if ((await ui.tab('text').getAttribute('aria-selected')) !== 'true') await press(ui.tab('text'));
  const close = ui.strip.locator('[data-close]');
  if ((await close.count()) > 0) await press(close);
  await ui.layer.scrollIntoViewIfNeeded();
  const box = await ui.layer.boundingBox();
  if (box === null) throw new Error('There is no page to write on');
  await ui.layer.click({ position: { x: box.width * x, y: box.height * y } });
  await expect(ui.typing).toBeFocused();
  await page.keyboard.insertText(text);
  await page.keyboard.press('Escape');
  await expect(ui.typing).toHaveCount(0);
  await expect(ui.placed.filter({ hasNot: ui.typing }).last()).toBeVisible();
}

/** What was typed, by the page of the result that it is on. It may stand on the line of a printed text. */
const typedOn = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, page) =>
    writtenLines(pdf.loadPage(page))
      .map((line) => line.replace(/^.*synthetic text/, ''))
      .filter((line) => line !== ''),
  );

const order = (ui: Editor) =>
  ui.cells.evaluateAll((cells) =>
    cells
      .toSorted((one, other) => Number(one.dataset['position']) - Number(other.dataset['position']))
      .map((cell) => Number(/\d+/.exec(cell.getAttribute('aria-label') ?? '')?.[0])),
  );

for (const locale of own) {
  test(`${locale}: text and pages are changed together and saved once, without any network activity @cross`, async ({
    page,
  }) => {
    const words = locale === 'ar' ? ['مرحبا', 'شكرا'] : ['Hello', 'Thanks'];
    let frame = page.mainFrame();
    let ui = editor(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
        await openPages(frame);
        await expect(ui.cells.first().locator('img')).toBeVisible();
      },
      async operate() {
        await write(page, ui, words[0] ?? '');
        await openPages(frame);
        await dragPage(page, ui, 1, 2);
        await expect(ui.at).toHaveText(ui.t('stage.page', { page: 2, total: 4 }));
        // Another page is opened with a click on it, and written on.
        await press(ui.cell(2));
        await expect(ui.at).toHaveText(ui.t('stage.page', { page: 1, total: 4 }));
        await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible();
        await write(page, ui, words[1] ?? '');
        await press(ui.start);
        await expect(resultLink(frame)).toBeVisible(WORK);
      },
    });
    const { name, bytes } = await download(page, resultLink(frame));
    expect(name).toBe('report-edited.pdf');
    const pdf = openPdf(bytes);
    expect(pageNumbers(pdf)).toEqual([2, 1, 3, 4]);
    expect(typedOn(pdf)).toEqual([[words[1]], [words[0]], [], []]);
  });

  test(`${locale}: one undo goes back through text and pages in turn @cross`, async ({ page }) => {
    const { frame, ui } = await open(page, locale);
    await openPages(frame);
    const [undo, redo] = [ui.button(ui.t('pages.undo')), ui.button(ui.t('pages.redo'))];
    // One of each, however many lists of steps there are.
    await expect(undo).toHaveCount(1);
    await expect(undo).toHaveAttribute('aria-disabled', 'true');
    await write(page, ui, 'First');
    await openPages(frame);
    await dragPage(page, ui, 1, 2);
    await write(page, ui, 'Second', [0.4, 0.8]);
    await expect(ui.placed).toHaveCount(2);

    await openPages(frame);
    await press(undo);
    await expect(ui.placed).toHaveCount(1);
    expect(await order(ui)).toEqual([2, 1, 3, 4]);
    await press(undo);
    expect(await order(ui)).toEqual([1, 2, 3, 4]);
    await expect(ui.placed).toHaveCount(1);
    await press(undo);
    await expect(ui.placed).toHaveCount(0);
    await expect(undo).toHaveAttribute('aria-disabled', 'true');
    await expect(ui.start).toBeDisabled();

    await press(redo);
    await expect(ui.placed).toHaveCount(1);
    await press(redo);
    await expect.poll(() => order(ui)).toEqual([2, 1, 3, 4]);
    await press(redo);
    await expect(ui.placed).toHaveCount(2);
    await expect(redo).toHaveAttribute('aria-disabled', 'true');
  });

  test(`${locale}, 1280: the page gets the width, with its options in a strip above it`, async ({
    page,
  }) => {
    await page.setViewportSize(WIDE);
    const { frame, ui } = await open(page, locale);
    // The font is that of the computer. Some have a wide one, as Linux has on GitHub.
    for (const font of ['', "Verdana, 'DejaVu Sans'"]) {
      await frame.locator(':root').evaluate((root, wide) => {
        if (wide !== '') root.style.setProperty('--font-body', wide);
      }, font);
      for (const name of ['text', 'pages']) {
        await openTab(frame, name);
        const [pages, strip, scroller, sheet] = await Promise.all(
          ['.workspace-pages', '.editor-strip', '.stage-scroller', '.stage'].map((part) =>
            frame.locator(part).boundingBox(),
          ),
        );
        if (!pages || !strip || !scroller || !sheet) throw new Error('A part is missing');
        const isBefore = locale === 'ar' ? pages.x > scroller.x : pages.x < scroller.x;
        expect(isBefore).toBe(true);
        expect(strip.y + strip.height).toBeLessThanOrEqual(scroller.y);
        // It was 415 wide while the options had a column of their own.
        expect(sheet.width).toBeGreaterThanOrEqual(800);
        expect(scroller.height).toBeGreaterThanOrEqual(480);
      }
    }
    await expect(ui.start).toBeInViewport({ ratio: 1 });
    await expect(frame.locator('.workspace-side, details[data-fold]')).toHaveCount(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
    await expect(ui.current).toHaveCount(1);
  });

  test(`${locale}, 390: the bar stays in view, and the options open from below`, async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    const { frame, ui } = await open(page, locale);
    // The page comes first. Nothing lies over it, and nothing has to be scrolled to.
    await expect(ui.strip).toHaveCount(0);
    for (const part of [ui.tab('text'), ui.tab('pages'), ui.stage, ui.start]) {
      await expect(part).toBeInViewport({ ratio: 1 });
    }
    await press(ui.tab('text'));
    await expect(ui.tab('text')).toHaveAttribute('aria-expanded', 'true');
    const [strip, height] = [await ui.strip.boundingBox(), PHONE.height];
    expect((strip?.y ?? 0) + (strip?.height ?? 0)).toBeGreaterThan(height - 30);
    // The main button stays in reach.
    await expect(ui.start).toBeInViewport({ ratio: 1 });
    expect(strip?.y ?? 0).toBeGreaterThan(height * 0.35);
    await expect(ui.tab('text')).toBeInViewport({ ratio: 1 });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
    // Another tab takes its place, and Escape puts it away with the focus on the tab.
    await press(ui.tab('pages'));
    await expect(ui.cells.first()).toBeVisible();
    await ui.strip.getByRole('button').first().focus();
    await page.keyboard.press('Escape');
    await expect(ui.strip).toHaveCount(0);
    await expect(ui.tab('pages')).toBeFocused();
    // Something is put on the page from the options, which then make room for it.
    await press(ui.tab('text'));
    await press(frame.locator('.editor-strip input[value=tick]'));
    await press(frame.locator('[data-action=add-item]'));
    await expect(ui.placed).toHaveCount(1);
    await expect(ui.strip).toHaveCount(0);
  });

  for (const size of [WIDE, PHONE]) {
    test(`${locale}, ${String(size.width)}: a first visit takes a place, a text and one button`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      // One line says what to do, and the button what is missing.
      const isTouch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
      const line = ui.t(isTouch ? 'first.add-text.tap' : 'first.add-text');
      await expect(frame.locator('.first-step')).toHaveText(line);
      await expect(ui.start).toBeDisabled();
      await expect(ui.start).toBeInViewport({ ratio: 1 });
      await expect(ui.hint).toHaveText(ui.says('needsOne'));
      await expect(frame.locator('.editor-note')).toHaveText(
        ui.says(isTouch ? 'lineHowTap' : 'lineHow'),
      );
      await write(page, ui, 'Hello');
      await expect(ui.start).toBeEnabled();
      await press(ui.start);
      const { bytes } = await download(page, resultLink(frame));
      const pdf = openPdf(bytes);
      expect(typedOn(pdf)).toEqual([['Hello'], [], [], []]);
      expect(pageNumbers(pdf)).toEqual([1, 2, 3, 4]);
    });

    test(`${locale}, ${String(size.width)}: a page can be moved without writing anything`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await openPages(frame);
      await press(ui.button(ui.t('pages.later')));
      await expect(ui.start).toBeEnabled();
      // Back where it was, there is nothing to save.
      await press(ui.button(ui.t('pages.earlier')));
      await expect(ui.start).toBeDisabled();
      await press(ui.button(ui.t('pages.later')));
      await press(ui.start);
      const { bytes } = await download(page, resultLink(frame));
      expect(pageNumbers(openPdf(bytes))).toEqual([2, 1, 3, 4]);
    });
  }
}

test('390: a small page that comes into view in the options is not under the main button', async ({
  page,
}) => {
  await page.setViewportSize({ ...PHONE, height: 640 });
  const { frame, ui } = await open(page);
  await openPages(frame);
  await expect(ui.cells.first()).toBeVisible();
  const grip = ui.cell(1).locator('[data-handle]');
  await ui.cell(1).focus();
  await ui.cell(1).scrollIntoViewIfNeeded();
  const [lower, bar] = [await grip.boundingBox(), await ui.start.boundingBox()];
  if (lower === null || bar === null) throw new Error('The page or the button is not there');
  expect(lower.y + lower.height).toBeLessThanOrEqual(bar.y);
  const isReached = await grip.evaluate((mark) => {
    const at = mark.getBoundingClientRect();
    const hit = document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2);
    return hit !== null && mark.contains(hit);
  });
  expect(isReached).toBe(true);
});

test('Delete takes the small page with the focus, not the open one, and undo keeps the focus @cross', async ({
  page,
}) => {
  const { frame, ui } = await open(page, 'en', pdfFile('report.pdf', 5));
  await openPages(frame);
  await press(ui.cell(1));
  await expect(ui.current).toHaveAccessibleName(ui.t('pages.pageAt', { page: 1, position: 1 }));
  // As a screen reader does it, without an arrow key or a click.
  await ui.cell(3).focus();
  await page.keyboard.press('Delete');
  await expect.poll(() => order(ui)).toEqual([1, 2, 4, 5]);
  await expect(ui.cell(4)).toBeFocused();
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(() => order(ui)).toEqual([1, 2, 3, 4, 5]);
  await expect(ui.cell(4)).toBeFocused();
  await page.keyboard.press('Delete');
  await expect.poll(() => order(ui)).toEqual([1, 2, 3, 5]);
});

test('the way to the other pages follows their new order', async ({ page }) => {
  const { frame, ui } = await open(page);
  await openPages(frame);
  await press(ui.button(ui.t('pages.later')));
  await expect(ui.at).toHaveText('Page 2 of 4');
  await expect(ui.current).toHaveAccessibleName(ui.t('pages.pageAt', { page: 1, position: 2 }));
  await press(ui.later);
  await expect(ui.current).toHaveAccessibleName(ui.t('pages.pageAt', { page: 3, position: 3 }));
  await press(frame.locator('[data-page=earlier]'));
  await press(frame.locator('[data-page=earlier]'));
  await expect(ui.current).toHaveAccessibleName(ui.t('pages.pageAt', { page: 2, position: 1 }));
  await expect(ui.at).toHaveText('Page 1 of 4');
});

test('a page is carried to the end of a long file, past what the column shows @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page, 'en', pdfFile('report.pdf', 12));
  const first = await ui.cell(1).boundingBox();
  const column = await frame.locator('.workspace-pages .page-scroller').boundingBox();
  if (first === null || column === null) throw new Error('The pages are not visible');
  await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2);
  await page.mouse.down();
  // Held at the lower edge, the column goes on by itself.
  await page.mouse.move(first.x + first.width / 2, column.y + column.height - 10, { steps: 10 });
  // It goes on with every picture that is drawn, and WebKit on GitHub draws four in a second.
  await expect(ui.cell(12)).toBeInViewport({ ratio: 0.9, timeout: 20_000 });
  await page.mouse.up();
  await expect(ui.at).toHaveText('Page 12 of 12');
  // The page that is open stays in view.
  await expect(ui.current).toBeInViewport({ ratio: 0.5 });
});

test('a small page has its present number, a mark if it was moved, and its old number by name', async ({
  page,
}) => {
  const { frame, ui } = await open(page, 'en', pdfFile('report.pdf', 5));
  await openPages(frame);
  await dragPage(page, ui, 1, 3);
  await expect.poll(() => order(ui)).toEqual([2, 3, 1, 4, 5]);
  await expect(ui.grid.locator('.page-number')).toHaveText(['1', '2', '3', '4', '5']);
  // The pages that made room for it have no mark.
  await expect(ui.grid.locator('.page-moved')).toHaveCount(1);
  await expect(ui.cell(1).locator('.page-moved')).toHaveCount(1);
  await expect(ui.cell(1)).toHaveAccessibleName(ui.t('pages.pageAt', { page: 1, position: 3 }));
  await expect(ui.cell(2)).toHaveAccessibleName(ui.t('pages.pageAt', { page: 2, position: 1 }));
  await press(ui.button(ui.t('pages.undo')));
  await expect(ui.grid.locator('.page-moved')).toHaveCount(0);
});

test('the tabs work with the arrow keys, and what is chosen on the page opens its tab', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await write(page, ui, 'Hello');
  await ui.tab('text').focus();
  await page.keyboard.press('ArrowRight');
  await expect(ui.tab('sign')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(ui.tab('draw')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(ui.tab('pages')).toBeFocused();
  await expect(ui.tab('pages')).toHaveAttribute('aria-selected', 'true');
  await expect(frame.locator('[data-item]')).toHaveCount(0);
  // A click beside the text adds nothing while the pages are open.
  await ui.layer.click({ position: { x: 20, y: 20 } });
  await expect(ui.typing).toHaveCount(0);
  await ui.placed.click();
  await expect(ui.tab('text')).toHaveAttribute('aria-selected', 'true');
  await expect(frame.locator('.editor-strip [data-item=remove]')).toBeVisible();
});

test('the keys undo once, wherever the focus is @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { ui } = await open(page);
  const first = ui.cell(1);
  await first.focus();
  await page.keyboard.press('Alt+ArrowDown');
  await page.keyboard.press('Alt+ArrowDown');
  await expect.poll(() => order(ui)).toEqual([2, 3, 1, 4]);
  // With the focus on the pages, where their own tool listens too.
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(() => order(ui)).toEqual([2, 1, 3, 4]);
  await ui.stage.focus();
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(() => order(ui)).toEqual([1, 2, 3, 4]);
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect.poll(() => order(ui)).toEqual([2, 1, 3, 4]);
});

test('everything is still there after a look at the result, and gone with the file', async ({
  page,
}) => {
  const { frame, ui } = await open(page);
  await openPages(frame);
  await write(page, ui, 'Hello');
  await openPages(frame);
  await press(ui.button(ui.t('pages.later')));
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  await press(ui.change);
  await expect(ui.placed).toHaveCount(1);
  await openPages(frame);
  expect(await order(ui)).toEqual([2, 1, 3, 4]);
  const undo = ui.button(ui.t('pages.undo'));
  await press(undo);
  await expect.poll(() => order(ui)).toEqual([1, 2, 3, 4]);

  await frame.locator('input[type=file]').setInputFiles([pdfFile('other.pdf', 2)]);
  await expect(frame.locator('[data-file] [data-name]')).toHaveText(['other.pdf']);
  await expect(ui.placed).toHaveCount(0);
  await expect(undo).toHaveAttribute('aria-disabled', 'true');
  await expect(ui.start).toBeDisabled();
});

test('a file with a password keeps it, with text and pages changed', async ({ page }) => {
  const frame = await openTool(page, tool(ID));
  const ui = editor(frame, 'en');
  await chooseFiles(frame, [fixtureFile('encrypted-aes-256', 'locked.pdf')]);
  await frame.locator('input[type=password]').fill('secret');
  await page.keyboard.press('Enter');
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  await openPages(frame);
  await write(page, ui, 'Hello');
  await openPages(frame);
  await press(ui.button(ui.t('pages.later')));
  await press(ui.start);
  const { bytes } = await download(page, resultLink(frame));
  const pdf = openPdf(bytes);
  expect(pdf.needsPassword()).toBe(true);
  expect(pdf.authenticatePassword('secret')).toBeGreaterThan(0);
  expect(typedOn(pdf)[1]).toContain('Hello');
});

test('its result goes on to another tool', async ({ page }) => {
  const { frame, ui } = await open(page);
  await write(page, ui, 'Hello');
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  const name = toolContent['compress']?.name.en ?? '-';
  await press(frame.locator('[data-next]', { hasText: name }));
  await expect(frame.locator('[data-file] [data-name]')).toHaveText(['report-edited.pdf']);
});

// The names of the tabs are the longest in the languages that have few other tests.
for (const locale of siteLocales) {
  const found = pages.find((one) => one.id === ID && one.locale === locale && !one.variant);
  if (found === undefined) continue;
  test(`${locale}: on a phone, every tab is in view, in one line`, async ({ page }) => {
    await page.setViewportSize(PHONE);
    const frame = await openTool(page, found.path);
    await chooseFiles(frame, [pdfFile('report.pdf', 2)]);
    await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
    const tabs = frame.getByRole('tab');
    await expect(tabs).toHaveCount(5);
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: PHONE.height });
      // The font is that of the computer. Some have a wide one, as Linux has on GitHub.
      for (const font of ['', "Verdana, 'DejaVu Sans'"]) {
        await frame.locator(':root').evaluate((root, wide) => {
          root.style.setProperty('--font-body', wide);
        }, font);
        for (const one of await tabs.all()) await expect(one).toBeInViewport({ ratio: 1 });
        const tops = await tabs.evaluateAll((all) =>
          all.map((one) => Math.round(one.getBoundingClientRect().top)),
        );
        expect(new Set(tops).size, `${String(width)} px, ${font}`).toBe(1);
      }
    }
  });
}
