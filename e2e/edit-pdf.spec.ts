import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createSays, createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import { writtenLines } from '../fixtures/written-text.ts';
import {
  chooseFiles,
  fixtureFile,
  openPages,
  openTool,
  pdfFile,
  resultLink,
  toolPages,
} from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { controls, download, dragPage, openPdf, pageNumbers, press, tool } from './pages-ui.ts';
import { toolLocales } from './site.ts';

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
    await dragPage(page, ui, 1, 2);
    await write(page, ui, 'Second', [0.4, 0.8]);
    await expect(ui.placed).toHaveCount(2);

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

  test(`${locale}, 1280: the pages stand before the page, and nothing beside it scrolls`, async ({
    page,
  }) => {
    await page.setViewportSize(WIDE);
    const { frame, ui } = await open(page, locale);
    const [pages, stage, side] = await Promise.all(
      ['.workspace-pages', '.workspace-stage', '.workspace-side'].map((part) =>
        frame.locator(part).boundingBox(),
      ),
    );
    const places = [pages?.x ?? 0, stage?.x ?? 0, side?.x ?? 0];
    expect(places).toEqual(places.toSorted((a, b) => (locale === 'ar' ? b - a : a - b)));
    const over = () =>
      frame.locator('.workspace-side').evaluate((box) => box.scrollHeight - box.clientHeight);
    expect(await over()).toBeLessThanOrEqual(1);
    // The font is that of the computer. Some have a wide one, as Linux has on GitHub.
    await frame.locator(':root').evaluate((root) => {
      root.style.setProperty('--font-body', "Verdana, 'DejaVu Sans'");
    });
    await expect.poll(over).toBeLessThanOrEqual(1);
    await expect(frame.locator('details[data-fold]')).toHaveCount(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
    await expect(ui.current).toHaveCount(1);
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

test('where a page stood before fits its small page, however long the file is', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page, 'en', pdfFile('report.pdf', 1100));
  await ui.cell(1).focus();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Alt+ArrowUp');
  const was = frame.locator('.page-was').last();
  await expect(was).toBeInViewport();
  await frame.locator(':root').evaluate((root) => {
    root.style.setProperty('--font-body', "Verdana, 'DejaVu Sans'");
  });
  const over = await was.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const [text, cell] = [range, element.closest('.page-cell') ?? element].map((one) =>
      one.getBoundingClientRect(),
    );
    return Math.max((cell?.left ?? 0) - (text?.left ?? 0), (text?.right ?? 0) - (cell?.right ?? 0));
  });
  expect(over).toBeLessThanOrEqual(0);
  await expect(ui.cell(1100)).toContainText('was 1,100');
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
