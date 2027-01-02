import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createSays, createTranslator, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import { chooseFiles, openTab, openTool, pdfFile, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import {
  controls,
  download,
  openPdf,
  pageNumbers,
  press,
  pull,
  rotations,
  tick,
  tool,
} from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Signing, and turning and deleting pages, in the editor. See docs/tools/edit-pdf.md. */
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
    frame,
    pad: frame.locator('.sign-pad'),
    addDrawing: frame.locator('[data-action=add-drawing]'),
    name: frame.getByLabel(t('sign.name'), { exact: true }),
    made: frame.locator('.sign-again'),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    placed: frame.locator('[data-placed]'),
    layer: frame.locator('.placed-layer'),
    stage: frame.locator('.stage-scroller'),
    at: frame.locator('.stage-pages [aria-live]'),
    strip: frame.locator('.editor-strip'),
    tab: (name: string) => frame.locator(`[data-tab="${name}"]`),
    current: frame.locator('.page-cell[aria-current]'),
    rotate: ui.button(t('pages.rotateRight')),
    remove: ui.button(t('pages.delete')),
    undo: ui.button(t('pages.undo')),
    redo: ui.button(t('pages.redo')),
  };
}
type Editor = ReturnType<typeof editor>;

async function open(page: Page, locale: Locale = 'en', pages = 4) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = editor(frame, locale);
  await chooseFiles(frame, [pdfFile('report.pdf', pages)]);
  await isDrawn(ui);
  return ui;
}
const isDrawn = (ui: Editor) =>
  expect(ui.frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};

async function draw(page: Page, ui: Editor) {
  await openTab(ui.frame, 'sign');
  await ui.pad.hover();
  const { x, y, width, height } = await boxOf(ui.pad);
  const at = (across: number, down: number) => ({ x: x + width * across, y: y + height * down });
  await pull(page, at(0.2, 0.7), at(0.5, 0.2));
  await pull(page, at(0.5, 0.2), at(0.8, 0.8));
}
async function sign(page: Page, ui: Editor) {
  await draw(page, ui);
  const before = await ui.placed.count();
  await press(ui.addDrawing);
  await expect(ui.placed).toHaveCount(before + 1);
}
/** On a phone the options lie over the page until they are closed. */
async function putAway(ui: Editor) {
  const close = ui.strip.locator('[data-close]');
  if ((await close.count()) > 0) await press(close);
}
async function write(page: Page, ui: Editor, text: string, [x, y]: readonly [number, number]) {
  await openTab(ui.frame, 'text');
  await putAway(ui);
  const before = await ui.placed.count();
  await ui.layer.scrollIntoViewIfNeeded();
  const box = await boxOf(ui.layer);
  await ui.layer.click({ position: { x: box.width * x, y: box.height * y } });
  await expect(ui.typing).toBeFocused();
  await page.keyboard.insertText(text);
  await page.keyboard.press('Escape');
  await expect(ui.typing).toHaveCount(0);
  await expect(ui.placed).toHaveCount(before + 1);
}
async function turnPage(ui: Editor, times = 1) {
  await openTab(ui.frame, 'pages');
  for (let time = 0; time < times; time++) await press(ui.rotate);
}
async function save(page: Page, ui: Editor) {
  await press(ui.start);
  await expect(resultLink(ui.frame)).toBeVisible(WORK);
  return download(page, resultLink(ui.frame));
}

/** Which way the line with these words goes on the page as it is seen: [1, 0] is upright. */
function wayOf(pdf: mupdf.PDFDocument, page: number, words: string) {
  let way: readonly number[] | undefined;
  let [line, direction]: [string, readonly number[]] = ['', []];
  pdf
    .loadPage(page)
    .toStructuredText('')
    .walk({
      beginLine(_box, _mode, dir) {
        [line, direction] = ['', dir];
      },
      onChar(char) {
        line += char;
      },
      endLine() {
        if (line.includes(words)) way = direction.map(Math.round);
      },
    });
  return way?.map((part) => part + 0);
}
const drawings = (pdf: mupdf.PDFDocument, page: number) => {
  let count = 0;
  pdf
    .findPage(page)
    .get('Resources', 'XObject')
    .forEach((one) => {
      if (one.get('Subtype').asName() === 'Form') count++;
    });
  return count;
};

for (const locale of own) {
  test(`${locale}: a page is signed, turned and written on, and another deleted, without any network activity @cross`, async ({
    page,
  }) => {
    let ui = editor(page.mainFrame(), locale);
    await expectNoNetwork(page, {
      async load() {
        ui = await open(page, locale);
        await openTab(ui.frame, 'pages');
        await expect(ui.cells.first().locator('img')).toBeVisible();
      },
      async operate() {
        await sign(page, ui);
        await write(page, ui, 'Before', [0.6, 0.4]);
        await turnPage(ui);
        // Beside the lines of the page, since a click on one opens it.
        await write(page, ui, 'After', [0.2, 0.8]);
        // The second page goes, and the third is open in its place.
        await openTab(ui.frame, 'pages');
        await press(ui.cell(2));
        await press(ui.remove);
        await expect(ui.cells).toHaveCount(3);
        await press(ui.start);
        await expect(resultLink(ui.frame)).toBeVisible(WORK);
      },
    });
    const { name, bytes } = await download(page, resultLink(ui.frame));
    expect(name).toBe('report-edited.pdf');
    const pdf = openPdf(bytes);
    expect(pageNumbers(pdf)).toEqual([1, 3, 4]);
    expect(rotations(pdf)).toEqual([90, 0, 0]);
    expect(drawings(pdf, 0)).toBeGreaterThanOrEqual(3);
    // What was there before the page was turned went round with it.
    expect(wayOf(pdf, 0, 'Before')).toEqual([0, 1]);
    expect(wayOf(pdf, 0, 'After')).toEqual([1, 0]);
  });

  test(`${locale}: one undo goes back through a signature, a turn and a deleted page @cross`, async ({
    page,
  }) => {
    const ui = await open(page, locale);
    await sign(page, ui);
    await turnPage(ui);
    await press(ui.remove);
    await expect(ui.cells).toHaveCount(3);
    await expect(ui.placed).toHaveCount(0);
    // The page that came next is open now.
    await expect(ui.at).toHaveText(ui.t('stage.page', { page: 1, total: 3 }));
    await expect(ui.current).toHaveAccessibleName(ui.t('pages.pageAt', { page: 2, position: 1 }));

    await press(ui.undo);
    await expect(ui.cells).toHaveCount(4);
    await expect(ui.placed).toHaveCount(1);
    const [across, down] = [await boxOf(ui.placed), await boxOf(ui.layer)];
    expect(down.width).toBeGreaterThan(down.height);
    expect(across.height).toBeGreaterThan(across.width);
    await press(ui.undo);
    await expect
      .poll(async () => (await boxOf(ui.layer)).width / (await boxOf(ui.layer)).height)
      .toBeLessThan(1);
    await expect(ui.placed).toHaveCount(1);
    await press(ui.undo);
    await expect(ui.placed).toHaveCount(0);
    await expect(ui.undo).toHaveAttribute('aria-disabled', 'true');
    await expect(ui.start).toBeDisabled();
    for (let step = 0; step < 3; step++) await press(ui.redo);
    await expect(ui.cells).toHaveCount(3);
    await expect(ui.redo).toHaveAttribute('aria-disabled', 'true');
    const pdf = openPdf((await save(page, ui)).bytes);
    expect(pageNumbers(pdf)).toEqual([2, 3, 4]);
    expect(rotations(pdf)).toEqual([0, 0, 0]);
  });

  for (const size of [WIDE, PHONE]) {
    const isWide = size === WIDE;
    test(`${locale}, ${String(size.width)}: a first visit takes a tab, a signature and one button`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const ui = await open(page, locale);
      await openTab(ui.frame, 'sign');
      await expect(ui.start).toBeDisabled();
      // Everything it takes is in view, without scrolling the options or the page.
      for (const part of [ui.pad, ui.addDrawing, ui.start]) {
        await expect(part).toBeInViewport({ ratio: 1 });
      }
      const pad = await boxOf(ui.pad);
      expect(pad.height).toBeGreaterThanOrEqual(90);
      if (!isWide) expect(pad.width).toBeGreaterThanOrEqual(320);
      if (isWide) expect((await boxOf(ui.stage)).height).toBeGreaterThanOrEqual(480);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);

      await draw(page, ui);
      // Drawing neither scrolls the options nor closes them.
      await expect(ui.strip).toBeVisible();
      expect(await ui.strip.evaluate(({ scrollTop }) => scrollTop)).toBe(0);
      expect((await boxOf(ui.pad)).y).toBeCloseTo(pad.y, 0);
      await press(ui.addDrawing);
      await expect(ui.placed).toHaveCount(1);
      // On a phone the options make room for it.
      if (!isWide) await expect(ui.strip).toHaveCount(0);
      await expect(ui.placed).toBeInViewport({ ratio: 0.9 });
      const pdf = openPdf((await save(page, ui)).bytes);
      expect(pageNumbers(pdf)).toEqual([1, 2, 3, 4]);
      expect(drawings(pdf, 0) - drawings(openPdf(pdfFile('report.pdf', 4).buffer), 0)).toBe(1);
    });

    test(`${locale}, ${String(size.width)}: a page can be turned alone`, async ({ page }) => {
      await page.setViewportSize(size);
      const ui = await open(page, locale);
      await turnPage(ui, 4);
      // All the way round, there is nothing to save.
      await expect(ui.start).toBeDisabled();
      await turnPage(ui);
      await expect(ui.start).toBeEnabled();
      const pdf = openPdf((await save(page, ui)).bytes);
      expect(rotations(pdf)).toEqual([90, 0, 0, 0]);
    });
  }
}

test('the last page stays, and it says why', async ({ page }) => {
  const ui = await open(page, 'en', 2);
  await openTab(ui.frame, 'pages');
  // The last page goes, and the one before it is open.
  await press(ui.cell(2));
  await press(ui.remove);
  await expect(ui.cells).toHaveCount(1);
  await expect(ui.at).toHaveText('Page 1 of 1');
  await press(ui.remove);
  await expect(ui.cells).toHaveCount(1);
  await expect(
    ui.frame.getByRole('alert').filter({ hasText: ui.t('pages.keepOne') }),
  ).toBeVisible();
  await press(ui.undo);
  await expect(ui.cells).toHaveCount(2);
  await expect(ui.frame.getByText(ui.t('pages.keepOne'))).toHaveCount(0);
});

test('a press on text opens its options, and the page stays under the pointer @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await write(page, ui, 'Hello', [0.5, 0.3]);
  // Its options take less room than those of text, how much depends on the letters of the device.
  await openTab(ui.frame, 'pages');
  await isDrawn(ui);
  const before = await boxOf(ui.placed);
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  await expect(ui.frame.locator('[data-item=duplicate]')).toBeVisible();
  await expect(ui.tab('text')).toHaveAttribute('aria-selected', 'true');
  const after = await boxOf(ui.placed);
  await page.mouse.up();
  expect(Math.abs(after.x - before.x)).toBeLessThan(1);
  expect(Math.abs(after.y - before.y)).toBeLessThan(1);
});

for (const quarters of [1, 2, 3]) {
  test(`on a page turned by ${String(quarters * 90)}, things are moved, sized and typed in as they are seen @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(WIDE);
    const ui = await open(page);
    await write(page, ui, 'Hello', [0.5, 0.3]);
    await turnPage(ui, quarters);
    await isDrawn(ui);
    await ui.placed.click();
    const start = await boxOf(ui.placed);
    expect(start.width > start.height).toBe(quarters === 2);

    // By the mouse.
    const middle = { x: start.x + start.width / 2, y: start.y + start.height / 2 };
    await pull(page, middle, { x: middle.x + 60, y: middle.y + 40 });
    const moved = await boxOf(ui.placed);
    expect(Math.abs(moved.x - start.x - 60)).toBeLessThan(3);
    expect(Math.abs(moved.y - start.y - 40)).toBeLessThan(3);
    // By the arrow keys.
    await ui.placed.focus();
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(async () => (await boxOf(ui.placed)).x).toBeGreaterThan(moved.x + 2);
    expect(Math.abs((await boxOf(ui.placed)).y - moved.y)).toBeLessThan(1);
    await page.keyboard.press('Shift+ArrowLeft');
    // Larger, as it lies.
    await ui.placed.focus();
    for (let step = 0; step < 2; step++) await page.keyboard.press('+');
    await expect
      .poll(async () => (await boxOf(ui.placed)).width / moved.width)
      .toBeGreaterThan(1.1);

    // The box to type in lies where the text lay, and turned as it was.
    await ui.placed.focus();
    // Only now, since the browser brings what gets the focus into view.
    const large = await boxOf(ui.placed);
    await page.keyboard.press('Enter');
    await expect(ui.typing).toBeFocused();
    const typed = await boxOf(ui.typing);
    expect(typed.width > typed.height).toBe(quarters === 2);
    for (const side of ['x', 'y'] as const) {
      const length = side === 'x' ? 'width' : 'height';
      const [before, now] = [large, typed].map((box) => box[side] + box[length] / 2);
      expect(Math.abs((before ?? 0) - (now ?? 0))).toBeLessThan(12);
    }
    await page.keyboard.press('End');
    await page.keyboard.insertText(' there');
    await page.keyboard.press('Escape');
    await expect(ui.placed).toHaveCount(1);
    const pdf = openPdf((await save(page, ui)).bytes);
    const ways = { 1: [0, 1], 2: [-1, 0], 3: [0, -1] } as Record<number, number[]>;
    expect(wayOf(pdf, 0, 'Hello there')).toEqual(ways[quarters]);
  });
}

test('the keys sign, turn and delete, without a mouse @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await ui.tab('text').focus();
  await page.keyboard.press('ArrowRight');
  await expect(ui.tab('sign')).toBeFocused();
  const type = ui.frame.getByRole('radio', { name: ui.t('sign.type'), exact: true });
  await ui.frame.getByRole('radio', { name: ui.t('sign.draw'), exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(type).toBeChecked();
  await ui.name.focus();
  await page.keyboard.insertText('Ann Example');
  await page.keyboard.press('Enter');
  // It has the focus, and the arrows move it.
  await expect(ui.placed).toBeFocused(WORK);
  const before = await boxOf(ui.placed);
  await page.keyboard.press('Shift+ArrowUp');
  await expect.poll(async () => (await boxOf(ui.placed)).y).toBeLessThan(before.y);

  await ui.current.focus();
  await page.keyboard.press('r');
  await expect.poll(async () => (await boxOf(ui.placed)).height).toBeGreaterThan(before.height * 2);
  await page.keyboard.press('Shift+R');
  await page.keyboard.press('Shift+R');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Delete');
  await expect(ui.cells).toHaveCount(3);
  await expect(ui.cell(3)).toBeFocused();
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(resultLink(ui.frame)).toBeVisible(WORK);
  const pdf = openPdf((await download(page, resultLink(ui.frame))).bytes);
  expect(pageNumbers(pdf)).toEqual([1, 3, 4]);
  expect(rotations(pdf)).toEqual([270, 0, 0]);
  expect(wayOf(pdf, 0, 'Ann Example')).toEqual([0, -1]);
});

test('a signature is gone with the file, and was never kept anywhere', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await sign(page, ui);
  await expect(ui.made).toHaveCount(1);
  await ui.frame.locator('input[type=file]').setInputFiles([pdfFile('other.pdf', 2)]);
  await expect(ui.frame.locator('[data-file] [data-name]')).toHaveText(['other.pdf']);
  await isDrawn(ui);
  await openTab(ui.frame, 'sign');
  for (const nothing of [ui.placed, ui.made]) await expect(nothing).toHaveCount(0);
  // The pad is empty too, so there is nothing to add.
  await expect(ui.addDrawing).toBeDisabled();
  await expect(ui.undo).toHaveAttribute('aria-disabled', 'true');
  const kept = await ui.frame.evaluate(async () => [
    localStorage.length,
    sessionStorage.length,
    (await indexedDB.databases()).length,
    document.cookie,
  ]);
  expect(kept).toEqual([0, 0, 0, '']);
});

test('the tab that is opened next stays open, while a text is still being drawn', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await openTab(ui.frame, 'text');
  // Beside the lines of the page, since a click on one opens it.
  await ui.layer.click({ position: { x: 600, y: 300 } });
  await expect(ui.typing).toBeFocused();
  await page.keyboard.insertText('Hello');
  // Both at once, before the engine has drawn the text.
  await ui.typing.evaluate((field) => {
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const tab = document.querySelector<HTMLElement>('[data-tab=pages]');
    tab?.focus();
    tab?.click();
  });
  await expect(ui.placed).toHaveCount(1);
  await expect(ui.placed.locator('canvas')).toBeVisible();
  await expect(ui.tab('pages')).toHaveAttribute('aria-selected', 'true');
  await expect(ui.tab('pages')).toBeFocused();
});

test('a signature is put in the same place on every page that is left, as each is seen', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await openTab(ui.frame, 'pages');
  await press(ui.cell(4));
  await press(ui.remove);
  await press(ui.cell(1));
  await press(ui.rotate);
  await openTab(ui.frame, 'sign');
  await tick(ui.frame.getByRole('radio', { name: ui.t('sign.type'), exact: true }));
  await ui.name.fill('Ann Example');
  await page.keyboard.press('Enter');
  await expect(ui.placed).toHaveCount(1);
  await press(ui.frame.locator('[data-item=everyPage]'));
  const pdf = openPdf((await save(page, ui)).bytes);
  expect(pageNumbers(pdf)).toEqual([1, 2, 3]);
  for (const at of [0, 1, 2]) expect(wayOf(pdf, at, 'Ann Example')).toEqual([1, 0]);
});
