import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, locales, toolContent, type Locale } from '@pdf-tools/i18n';
import { unzipSync } from 'fflate';
import * as mupdf from 'mupdf';
import { chooseFiles, fixtureFile, openTool, pdfFile, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';

/** The tools that show the pages of a file, each in every locale. */
const pageTools = toolPages.filter((page) => page.tool?.run.pages !== undefined);

const openPdf = (bytes: Uint8Array): mupdf.PDFDocument => {
  const pdf = mupdf.Document.openDocument(new Uint8Array(bytes), 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
};
/** The number each page had in the generated file, which writes it on the page. */
const pageNumbers = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, index) => {
    const text = pdf.loadPage(index).toStructuredText('').asText();
    return Number(/page (\d+) line/.exec(text)?.[1]);
  });
const rotations = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, index) => {
    const rotate = pdf.findPage(index).get('Rotate');
    return rotate.isNumber() ? rotate.asNumber() : 0;
  });

/** The controls of a page tool, by the names that people see or hear. */
function controls(frame: Frame, locale: Locale, id: string) {
  const t = createTranslator(locale);
  const labels = toolContent[id]?.labels[locale];
  if (labels === undefined) throw new Error(`The tool "${id}" has no texts`);
  const button = (name: string) => frame.getByRole('button', { name, exact: true });
  return {
    grid: frame.getByRole('grid'),
    cells: frame.getByRole('gridcell'),
    cell: (number: number) =>
      frame.getByRole('gridcell', { name: t('pages.page', { number }), exact: true }),
    focused: frame.locator('[role=gridcell][tabindex="0"]'),
    ranges: frame.getByRole('textbox', { name: t('pages.ranges'), exact: true }),
    button,
    start: button(labels.start),
    change: button(t('result.change')),
    status: frame.getByRole('status'),
    labels,
    t,
  };
}

async function open(
  page: Page,
  path: string,
  locale: Locale,
  id: string,
  file = pdfFile('report.pdf', 8),
) {
  const frame = await openTool(page, path);
  const ui = controls(frame, locale, id);
  await chooseFiles(frame, [file]);
  await expect(ui.cells.first()).toBeVisible();
  return { frame, ui };
}

async function download(page: Page, link: Locator) {
  const event = page.waitForEvent('download');
  await link.click();
  const done = await event;
  return { name: done.suggestedFilename(), bytes: readFileSync(await done.path()) };
}

type Ui = ReturnType<typeof controls>;

/** What each tool does by mouse or finger, and what the result must be. */
const byPointer: Record<string, (page: Page, frame: Frame, ui: Ui) => Promise<void>> = {
  split: async (page, frame, ui) => {
    await ui.ranges.fill('1-3, 6-');
    await expect(ui.cell(2)).toHaveAttribute('aria-selected', 'true');
    await expect(ui.cell(4)).toHaveAttribute('aria-selected', 'false');
    await ui.start.click();
    const parts = frame.locator('.results a[download]');
    await expect(parts).toHaveCount(2);
    const first = await download(page, parts.first());
    expect(first.name).toBe('report-pages-1-3.pdf');
    expect(pageNumbers(openPdf(first.bytes))).toEqual([1, 2, 3]);
    const all = await download(page, resultLink(frame));
    expect(all.name).toBe('report-split.zip');
    const unpacked = unzipSync(new Uint8Array(all.bytes));
    expect(Object.keys(unpacked)).toEqual(['report-pages-1-3.pdf', 'report-pages-6-8.pdf']);
    expect(pageNumbers(openPdf(unpacked['report-pages-6-8.pdf'] ?? new Uint8Array()))).toEqual([
      6, 7, 8,
    ]);
  },
  'extract-pages': async (page, frame, ui) => {
    await ui.cell(2).click();
    await ui.cell(5).click();
    await expect(ui.ranges).toHaveValue('2, 5');
    await ui.start.click();
    const result = await download(page, resultLink(frame));
    expect(result.name).toBe('report-extracted.pdf');
    expect(pageNumbers(openPdf(result.bytes))).toEqual([2, 5]);
  },
  'delete-pages': async (page, frame, ui) => {
    await ui.cell(1).click();
    await ui.cell(2).click();
    await expect(ui.cell(2).locator('.page-mark')).toBeVisible();
    // Said after its name, for people who cannot see the mark.
    await expect(ui.cell(2)).toHaveAccessibleDescription(ui.t('pages.willGo'));
    await expect(ui.status).toHaveText(ui.t('pages.marked', { page: 2 }));
    await ui.start.click();
    const result = await download(page, resultLink(frame));
    expect(result.name).toBe('report-pages-deleted.pdf');
    expect(pageNumbers(openPdf(result.bytes))).toEqual([3, 4, 5, 6, 7, 8]);
  },
  reorder: async (page, frame, ui) => {
    await dragPage(page, ui, 1, 3);
    await expect(ui.status).toHaveText(ui.t('pages.moved', { page: 1, position: 3, total: 8 }));
    await ui.start.click();
    const result = await download(page, resultLink(frame));
    expect(result.name).toBe('report-reordered.pdf');
    expect(pageNumbers(openPdf(result.bytes))).toEqual([2, 3, 1, 4, 5, 6, 7, 8]);
  },
  rotate: async (page, frame, ui) => {
    await ui.button(ui.t('pages.rotatePage', { number: 2 })).click();
    await expect(ui.status).toHaveText(ui.t('pages.rotated', { page: 2, degrees: 90 }));
    // With no page chosen, the buttons above the grid turn them all.
    await ui.button(ui.t('pages.rotateLeft')).click();
    await expect(ui.status).toHaveText(ui.t('pages.rotatedMany', { count: 8 }));
    await ui.start.click();
    const result = await download(page, resultLink(frame));
    expect(result.name).toBe('report-rotated.pdf');
    expect(rotations(openPdf(result.bytes))).toEqual([270, 0, 270, 270, 270, 270, 270, 270]);
  },
};

/** Drags a page by mouse, or by its handle with a finger on a touch screen. */
async function dragPage(page: Page, ui: Ui, from: number, to: number) {
  // The mouse only reaches what is in view.
  await ui.cell(to).scrollIntoViewIfNeeded();
  const target = await ui.cell(to).boundingBox();
  if (target === null) throw new Error('The target is not visible');
  const isTouch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  const source = isTouch ? ui.cell(from).locator('[data-handle]') : ui.cell(from);
  const start = await source.boundingBox();
  if (start === null) throw new Error('The page is not visible');
  // Past the middle of the target, so that the page lands in its place.
  const end = { x: target.x + target.width * 0.6, y: target.y + target.height / 2 };
  if (!isTouch) {
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 8 });
    await page.mouse.up();
    return;
  }
  // A real finger, through the browser's own touch input. Only the handle drags; the rest scrolls.
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
  await touch('touchStart', start.x + start.width / 2, start.y + start.height / 2);
  for (let step = 1; step <= 8; step++) {
    const x = start.x + start.width / 2 + ((end.x - start.x - start.width / 2) * step) / 8;
    const y = start.y + start.height / 2 + ((end.y - start.y - start.height / 2) * step) / 8;
    await touch('touchMove', x, y);
  }
  await touch('touchEnd', end.x, end.y);
}

/** What each tool does by keyboard alone, from the first page of the grid. */
const byKeyboard: Record<string, (page: Page, ui: Ui, forward: string) => Promise<void>> = {
  split: async (page, ui, forward) => {
    await page.keyboard.press(forward);
    await page.keyboard.press('Space');
    await page.keyboard.press(`Shift+${forward}`);
    await page.keyboard.press(`Shift+${forward}`);
    await expect(ui.ranges).toHaveValue('2-4');
    await expect(ui.status).toHaveText(ui.t('pages.chosenCount', { count: 3 }));
  },
  'extract-pages': async (page, ui) => {
    await page.keyboard.press('Space');
    await page.keyboard.press('Control+End');
    await page.keyboard.press('Enter');
    await expect(ui.status).toContainText(ui.t('pages.chosenCount', { count: 2 }));
  },
  'delete-pages': async (page, ui, forward) => {
    await page.keyboard.press('Delete');
    await page.keyboard.press(forward);
    await page.keyboard.press('Delete');
    await expect(ui.status).toHaveText(ui.t('pages.marked', { page: 2 }));
  },
  reorder: async (page, ui, forward) => {
    await page.keyboard.press(`Alt+${forward}`);
    await expect(ui.status).toHaveText(ui.t('pages.moved', { page: 1, position: 2, total: 8 }));
    // The focus stays on the page that moved, so that it can be moved on.
    await expect(ui.focused).toHaveAccessibleName(ui.t('pages.page', { number: 1 }));
  },
  rotate: async (page, ui, forward) => {
    await page.keyboard.press('r');
    await page.keyboard.press(forward);
    await page.keyboard.press('Shift+R');
    await expect(ui.status).toHaveText(ui.t('pages.rotated', { page: 2, degrees: 270 }));
  },
};

/** The pages of the result of the walk through by keyboard above, from report.pdf. */
const keyboardResult: Record<string, readonly number[]> = {
  split: [2, 3, 4],
  'extract-pages': [1, 8],
  'delete-pages': [3, 4, 5, 6, 7, 8],
  reorder: [2, 1, 3, 4, 5, 6, 7, 8],
  rotate: [1, 2, 3, 4, 5, 6, 7, 8],
};

for (const { path, locale, id } of pageTools) {
  test.describe(path, () => {
    test('works by mouse or finger, without any network activity', async ({ page }) => {
      let frame = page.mainFrame();
      let ui = controls(frame, locale, id);
      await expectNoNetwork(page, {
        async load() {
          ({ frame, ui } = await open(page, path, locale, id));
          await expect(ui.cells.first().locator('img')).toBeVisible();
        },
        async operate() {
          await byPointer[id]?.(page, frame, ui);
        },
      });
      await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    });

    test('works with the keyboard alone', async ({ page }) => {
      const { frame, ui } = await open(page, path, locale, id);
      await ui.focused.focus();
      await expect(ui.focused).toHaveAccessibleName(ui.t('pages.page', { number: 1 }));
      const forward = locales[locale].dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      await byKeyboard[id]?.(page, ui, forward);
      await ui.start.focus();
      await page.keyboard.press('Enter');
      await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeFocused();
      const links = frame.locator('.results a[download]');
      const link = (await links.count()) > 0 ? links.first() : resultLink(frame);
      const pdf = openPdf((await download(page, link)).bytes);
      expect(pageNumbers(pdf)).toEqual(keyboardResult[id]);
      if (id === 'rotate') expect(rotations(pdf)).toEqual([90, 270, 0, 0, 0, 0, 0, 0]);
    });

    test('has no accessibility problems, and fits the narrowest phone', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const { frame, ui } = await open(page, path, locale, id);
      await ui.cell(2).click();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
      // Large enough for a finger.
      const box = await ui.cell(1).boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
    });
  });
}

const tool = (id: string, locale: Locale = 'en') => {
  const page = pageTools.find((candidate) => candidate.id === id && candidate.locale === locale);
  if (page === undefined) throw new Error(`No page for ${id}`);
  return page.path;
};

test('the grid flows from the start of the line, in Arabic from the right', async ({ page }) => {
  const { ui } = await open(page, tool('extract-pages', 'ar'), 'ar', 'extract-pages');
  const [first, second] = await Promise.all([ui.cell(1).boundingBox(), ui.cell(2).boundingBox()]);
  expect(first?.x).toBeGreaterThan(second?.x ?? Infinity);
});

test('a file that needs a password works once it is given, and the result has none', async ({
  page,
}) => {
  const frame = await openTool(page, tool('rotate'));
  const ui = controls(frame, 'en', 'rotate');
  await chooseFiles(frame, [fixtureFile('encrypted-aes-256', 'locked.pdf')]);
  await expect(ui.cells).toHaveCount(0);
  await frame.getByLabel(ui.t('password.label', { name: 'locked.pdf' })).fill('secret');
  await ui.button(ui.t('password.submit')).click();
  await ui.button(ui.t('pages.rotateRight')).click();
  await ui.start.click();
  const result = openPdf((await download(page, resultLink(frame))).bytes);
  expect(result.needsPassword()).toBe(false);
  expect(new Set(rotations(result))).toEqual(new Set([90]));
});

test('a file of 2,000 pages can be gone through to its end, and its last page taken', async ({
  page,
}) => {
  test.slow();
  const { frame, ui } = await open(
    page,
    tool('extract-pages'),
    'en',
    'extract-pages',
    pdfFile('long.pdf', 2000),
  );
  await ui.focused.focus();
  await page.keyboard.press('Control+End');
  await expect(ui.focused).toHaveAccessibleName(ui.t('pages.page', { number: 2000 }));
  // In view in the box of the grid, which scrolled to it.
  const inGrid = await ui.focused.evaluate((cell) => {
    const box = cell.closest('.page-scroller')?.getBoundingClientRect();
    const { top, bottom } = cell.getBoundingClientRect();
    return box !== undefined && top >= box.top && bottom <= box.bottom;
  });
  expect(inGrid).toBe(true);
  await expect(ui.focused.locator('img')).toBeVisible();
  // Only the rows in view are drawn.
  expect(await ui.cells.count()).toBeLessThan(100);
  await ui.ranges.fill('last');
  await expect(ui.focused).toHaveAttribute('aria-selected', 'true');
  await ui.start.click();
  const result = await download(page, resultLink(frame));
  expect(result.name).toBe('long-page-2000.pdf');
  expect(pageNumbers(openPdf(result.bytes))).toEqual([2000]);
});

test('the height of the tool says nothing about the number of pages', async ({ page }) => {
  const heightWith = async (pages: number) => {
    const { frame } = await open(page, tool('rotate'), 'en', 'rotate', pdfFile('a.pdf', pages));
    await expect(frame.locator('.page-scroller')).toBeVisible();
    // The shell sizes the frame from what the frame reports.
    await page.waitForTimeout(300);
    return page.locator('#tool-frame iframe').evaluate((element) => element.clientHeight);
  };
  expect(await heightWith(2)).toBe(await heightWith(300));
});

test('typed ranges are explained when they cannot be read', async ({ page }) => {
  const { ui } = await open(page, tool('split'), 'en', 'split');
  await ui.ranges.fill('3-1');
  await expect(ui.ranges).toHaveAttribute('aria-invalid', 'true');
  await expect(ui.grid.locator('xpath=../..')).toContainText(
    ui.t('pages.rangeError.reversed', { part: '3-1' }),
  );
  await expect(ui.start).toBeDisabled();
  await ui.ranges.fill('١-٣، الأخيرة');
  await expect(ui.cell(8)).toHaveAttribute('aria-selected', 'true');
  await expect(ui.start).toBeEnabled();
});

test('splitting every few pages or at bookmarks needs no choice of pages', async ({ page }) => {
  const { frame, ui } = await open(page, tool('split'), 'en', 'split', fixtureFile('structure'));
  const option = (choice: string) =>
    frame.getByLabel(ui.labels.options['mode']?.choices?.[choice] ?? '', { exact: true });
  await option('bookmarks').check();
  await expect(ui.ranges).toHaveCount(0);
  await ui.start.click();
  await expect(frame.locator('.results a[download]')).toHaveCount(2);
  await ui.change.click();
  await option('every').check();
  await frame.getByLabel(ui.labels.options['every']?.label ?? '', { exact: true }).fill('1');
  await frame.getByLabel(ui.labels.options['every']?.label ?? '', { exact: true }).blur();
  await ui.start.click();
  await expect(frame.locator('.results a[download]')).toHaveCount(
    openPdf(fixtureFile('structure').buffer).countPages(),
  );
});

for (const locale of ['en', 'ar'] as const) {
  test(`the grid marks where each part begins when splitting every few pages, in ${locale}`, async ({
    page,
  }) => {
    const { frame, ui } = await open(page, tool('split', locale), locale, 'split');
    const option = (choice: string) =>
      frame.getByLabel(ui.labels.options['mode']?.choices?.[choice] ?? '', { exact: true });
    await option('every').check();
    const every = frame.getByLabel(ui.labels.options['every']?.label ?? '', { exact: true });
    await every.fill('3');
    await every.blur();
    // 8 pages, so parts begin at pages 1, 4 and 7.
    for (const [part, number] of [1, 4, 7].entries()) {
      await expect(ui.cell(number)).toHaveAccessibleDescription(
        ui.t('pages.partStart', { number: part + 1 }),
      );
      await expect(ui.cell(number).locator('.page-part')).toHaveAttribute(
        'data-text',
        ui.t('pages.part', { number: part + 1 }),
      );
    }
    await expect(ui.cell(2).locator('.page-part')).toHaveCount(0);
    await expect(frame.locator('.page-parts')).toHaveText(ui.t('pages.parts', { count: 3 }));
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
    await option('ranges').check();
    await expect(frame.locator('.page-part')).toHaveCount(0);
    await expect(frame.locator('.page-parts')).toHaveCount(0);
  });
}

test('a second file takes the place of the first, and files above the limit are refused', async ({
  page,
}) => {
  const { frame, ui } = await open(page, tool('delete-pages'), 'en', 'delete-pages');
  await ui.cell(1).click();
  await frame.locator('input[type=file]').setInputFiles([pdfFile('other.pdf', 3)]);
  await expect(frame.locator('[data-file] [data-name]')).toHaveText(['other.pdf']);
  await expect(ui.cells).toHaveCount(3);
  await expect(ui.cell(1)).toHaveAttribute('aria-selected', 'false');

  await frame.evaluate(() => {
    const file = new File(['x'], 'huge.pdf', { type: 'application/pdf' });
    Object.defineProperty(file, 'size', { value: 500_000_001 });
    const transfer = new DataTransfer();
    Object.defineProperty(transfer, 'files', { value: [file] });
    document.body.dispatchEvent(
      Object.defineProperty(new DragEvent('drop', { bubbles: true }), 'dataTransfer', {
        value: transfer,
      }),
    );
  });
  await expect(ui.status).toContainText('500');
  await expect(frame.locator('[data-file] [data-name]')).toHaveText(['other.pdf']);
});

for (const locale of ['en', 'ar'] as const) {
  test(`a tool for one file asks for one file, in ${locale}`, async ({ page }) => {
    const t = createTranslator(locale);
    const frame = await openTool(page, tool('split', locale));
    const picker = frame.locator('.picker');
    await expect(picker.locator('label')).toHaveText(t('files.chooseOne'));
    await expect(picker.locator('.hint')).toHaveText(t('files.hintOne'));
    await chooseFiles(frame, [pdfFile('report.pdf', 3)]);
    await expect(picker.locator('label')).toHaveText(t('files.chooseOther'));
    await frame.evaluate(() => {
      const file = new File(['x'], 'huge.pdf', { type: 'application/pdf' });
      Object.defineProperty(file, 'size', { value: 500_000_001 });
      const transfer = new DataTransfer();
      Object.defineProperty(transfer, 'files', { value: [file] });
      document.body.dispatchEvent(
        Object.defineProperty(new DragEvent('drop', { bubbles: true }), 'dataTransfer', {
          value: transfer,
        }),
      );
    });
    // The words before the limit, which is formatted for the locale.
    const [before = ''] = t('files.tooLargeOne', { limit: '\u0000' }).split('\u0000');
    await expect(frame.getByRole('status')).toContainText(before);
  });
}

test('turning pages is not animated for people who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { ui } = await open(page, tool('rotate'), 'en', 'rotate');
  const duration = await ui
    .cell(1)
    .locator('.page-sheet')
    .evaluate((sheet) => getComputedStyle(sheet).transitionDuration);
  expect(duration).toBe('0s');
});
