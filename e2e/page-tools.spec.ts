import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, locales } from '@pdf-tools/i18n';
import { unzipSync } from 'fflate';
import { chooseFiles, openTab, openTool, pdfFile, resultLink, saveFile } from './frame.ts';
import { carry, organise, organiser, orderOf } from './organise-ui.ts';
import { expectNoNetwork } from './no-network.ts';
import {
  chooseWay,
  controls,
  download,
  dragPage,
  open,
  openPdf,
  pageName,
  pageNumbers,
  pageTools,
  rotations,
  tool,
  type Ui,
  press,
  putOnPage,
} from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** What each tool does by mouse or finger, and what the result must be. */
const byPointer: Record<string, (page: Page, frame: Frame, ui: Ui) => Promise<void>> = {
  // Two groups of neighbouring pages, chosen by clicking, give two files.
  split: async (page, frame, ui) => {
    await chooseWay(frame, 'pick');
    for (const number of [1, 2, 3]) await press(ui.cell(number));
    await press(ui.button(ui.t('parts.add')));
    for (const number of [4, 5]) await press(ui.cell(number));
    await expect(ui.status).toHaveText(ui.t('parts.added', { page: 5, part: 2 }));
    await expect(ui.cell(3)).toHaveAttribute('data-part', '0');
    await expect(ui.cell(4)).toHaveAttribute('data-part', '1');
    await press(ui.start);
    const parts = frame.locator('.results a[download]');
    await expect(parts).toHaveCount(2);
    const first = await download(page, parts.first());
    expect(first.name).toBe('report-part-1.pdf');
    expect(pageNumbers(openPdf(first.bytes))).toEqual([1, 2, 3]);
    const all = await download(page, resultLink(frame));
    expect(all.name).toBe('report-split.zip');
    const unpacked = unzipSync(new Uint8Array(all.bytes));
    expect(Object.keys(unpacked)).toEqual(['report-part-1.pdf', 'report-part-2.pdf']);
    expect(pageNumbers(openPdf(unpacked['report-part-2.pdf'] ?? new Uint8Array()))).toEqual([4, 5]);
  },
  'extract-pages': async (page, frame, ui) => {
    await press(ui.cell(2));
    await press(ui.cell(5));
    await expect(ui.ranges).toHaveValue('2, 5');
    await press(ui.start);
    const result = await download(page, resultLink(frame));
    expect(result.name).toBe('report-extracted.pdf');
    expect(pageNumbers(openPdf(result.bytes))).toEqual([2, 5]);
  },
  'delete-pages': async (page, frame, ui) => {
    await press(ui.cell(1));
    await press(ui.cell(2));
    await expect(ui.cell(2).locator('.page-mark')).toBeVisible();
    // Said after its name, for people who cannot see the mark.
    await expect(ui.cell(2)).toHaveAccessibleDescription(ui.t('pages.willGo'));
    await expect(ui.status).toHaveText(ui.t('pages.marked', { page: 2 }));
    await press(ui.start);
    const result = await download(page, resultLink(frame));
    expect(result.name).toBe('report-pages-deleted.pdf');
    expect(pageNumbers(openPdf(result.bytes))).toEqual([3, 4, 5, 6, 7, 8]);
  },
  reorder: async (page, frame, ui) => {
    await dragPage(page, ui, 1, 3);
    await expect(ui.status).toHaveText(ui.t('pages.moved', { page: 1, position: 3, total: 8 }));
    await press(ui.start);
    const result = await download(page, resultLink(frame));
    expect(result.name).toBe('report-reordered.pdf');
    expect(pageNumbers(openPdf(result.bytes))).toEqual([2, 3, 1, 4, 5, 6, 7, 8]);
  },
  // A text goes with its page, see "edit-pdf.spec.ts" for the rest.
  'edit-pdf': async (page, frame) => {
    await openTab(frame, 'text');
    await frame.locator('label:has(input[value=tick])').click();
    await putOnPage(frame);
    const pages = organiser(frame, 'en');
    await organise(pages);
    await carry(page, pages, { from: 1, to: 2, side: 'after' });
    await expect.poll(() => orderOf(pages)).toEqual([1, 0, 2, 3, 4, 5, 6, 7]);
    await press(pages.act('done'));
    await saveFile(frame);
    const result = await download(page, resultLink(frame));
    expect(result.name).toBe('report-edited.pdf');
    expect(pageNumbers(openPdf(result.bytes))).toEqual([2, 1, 3, 4, 5, 6, 7, 8]);
  },
  rotate: async (page, frame, ui) => {
    await press(ui.button(ui.t('pages.rotatePage', { number: 2 })));
    await expect(ui.status).toHaveText(ui.t('pages.rotated', { page: 2, degrees: 90 }));
    // With no page chosen, the buttons above the grid turn them all.
    await press(ui.button(ui.t('pages.rotateLeft')));
    await expect(ui.status).toHaveText(ui.t('pages.rotatedMany', { count: 8 }));
    await press(ui.start);
    const result = await download(page, resultLink(frame));
    expect(result.name).toBe('report-rotated.pdf');
    expect(rotations(openPdf(result.bytes))).toEqual([270, 0, 270, 270, 270, 270, 270, 270]);
  },
  'pdf-to-images': async (page, frame, ui) => {
    await press(ui.cell(2));
    await press(ui.cell(5));
    await press(ui.start);
    const all = await download(page, resultLink(frame));
    expect(all.name).toBe('report-images.zip');
    const names = Object.keys(unzipSync(new Uint8Array(all.bytes)));
    expect(names).toEqual(['report-page-2.jpg', 'report-page-5.jpg']);
  },
  watermark: async (page, frame, ui) => {
    await press(ui.cell(2));
    await frame.getByLabel(ui.labels.options.text?.label ?? '', { exact: true }).fill('Secret');
    await press(ui.start);
    const result = await download(page, resultLink(frame));
    expect(result.name).toBe('report-watermarked.pdf');
    const pdf = openPdf(result.bytes);
    const has = [0, 1, 2].map((at) =>
      pdf.loadPage(at).toStructuredText('').asText().includes('Secret'),
    );
    expect(has).toEqual([false, true, false]);
  },
  crop: async (page, frame, ui) => {
    await press(ui.cell(2));
    await ui.option('left').fill('30');
    await ui.option('left').blur();
    await press(ui.start);
    const result = await download(page, resultLink(frame));
    expect(result.name).toBe('report-cropped.pdf');
    const pdf = openPdf(result.bytes);
    const widths = [0, 1, 2].map((at) => {
      const [left, , right] = pdf.loadPage(at).getBounds();
      return right - left;
    });
    expect(widths[1]).toBeLessThan((widths[0] ?? 0) - 80);
    expect(widths[2]).toBe(widths[0]);
  },
};

/** What each tool does by keyboard alone, from the first page of the grid. */
const byKeyboard: Record<string, (page: Page, ui: Ui, forward: string) => Promise<void>> = {
  split: async (page, ui, forward) => {
    await page.keyboard.press(forward);
    await page.keyboard.press('Space');
    await page.keyboard.press(`Shift+${forward}`);
    await page.keyboard.press(`Shift+${forward}`);
    await expect(ui.status).toHaveText(ui.t('parts.run', { count: 3, part: 1 }));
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
    await expect(ui.focused).toHaveAccessibleName(ui.t('pages.pageAt', { page: 1, position: 2 }));
  },
  'edit-pdf': async (page, ui, forward) => {
    await page.keyboard.press(`Alt+${forward}`);
    await expect(ui.focused).toHaveAccessibleName(ui.t('pages.pageAt', { page: 1, position: 2 }));
    // The next page, opened with a key.
    await page.keyboard.press(forward);
    await page.keyboard.press('Enter');
    await expect(ui.focused).toHaveAttribute('aria-current', 'page');
  },
  rotate: async (page, ui, forward) => {
    await page.keyboard.press('r');
    await page.keyboard.press(forward);
    await page.keyboard.press('Shift+R');
    await expect(ui.status).toHaveText(ui.t('pages.rotated', { page: 2, degrees: 270 }));
  },
  'pdf-to-images': async (page, ui, forward) => {
    await page.keyboard.press(forward);
    await page.keyboard.press('Space');
    await expect(ui.status).toContainText(ui.t('pages.chosenCount', { count: 1 }));
  },
  watermark: async (page, ui, forward) => {
    await page.keyboard.press(forward);
    await page.keyboard.press('Space');
    await expect(ui.status).toContainText(ui.t('pages.chosenCount', { count: 1 }));
    await ui.option('text').focus();
    await page.keyboard.type('Secret');
  },
  crop: async (page, ui, forward) => {
    await page.keyboard.press(forward);
    await page.keyboard.press('Space');
    await expect(ui.status).toContainText(ui.t('pages.chosenCount', { count: 1 }));
    await ui.option('bottom').focus();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('10');
    await page.keyboard.press('Tab');
  },
};

/** A tool without its steps here fails, so that a new one cannot pass unseen. */
function stepsOf<Steps>(steps: Record<string, Steps>, id: string): Steps {
  const found = steps[id];
  if (found === undefined) throw new Error(`Say in this file how the tool "${id}" is used`);
  return found;
}

/** The pages of the result of the walk through by keyboard above, from report.pdf. */
const keyboardResult: Record<string, readonly number[]> = {
  split: [2, 3, 4],
  'extract-pages': [1, 8],
  'delete-pages': [3, 4, 5, 6, 7, 8],
  reorder: [2, 1, 3, 4, 5, 6, 7, 8],
  'edit-pdf': [2, 1, 3, 4, 5, 6, 7, 8],
  rotate: [1, 2, 3, 4, 5, 6, 7, 8],
  watermark: [1, 2, 3, 4, 5, 6, 7, 8],
  crop: [1, 2, 3, 4, 5, 6, 7, 8],
};

for (const { path, locale, id } of pageTools) {
  test.describe(path, () => {
    test('works by mouse or finger, without any network activity @cross', async ({ page }) => {
      let frame = page.mainFrame();
      let ui = controls(frame, locale, id);
      await expectNoNetwork(page, {
        async load() {
          ({ frame, ui } = await open(page, path, locale, id));
          await expect(ui.cells.first().locator('img')).toBeVisible();
        },
        async operate() {
          await stepsOf(byPointer, id)(page, frame, ui);
        },
      });
      await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    });

    test('works with the keyboard alone @cross', async ({ page }) => {
      const { frame, ui } = await open(page, path, locale, id);
      if (id === 'split') await chooseWay(frame, 'pick');
      await ui.focused.focus();
      await expect(ui.focused).toHaveAccessibleName(pageName(ui.t('pages.page', { number: 1 })));
      const forward = locales[locale].dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      await stepsOf(byKeyboard, id)(page, ui, forward);
      await ui.start.focus();
      await page.keyboard.press('Enter');
      await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeFocused();
      const links = frame.locator('.results a[download]');
      const link = (await links.count()) > 0 ? links.first() : resultLink(frame);
      const { name, bytes } = await download(page, link);
      if (id === 'pdf-to-images') {
        expect(name).toBe('report-page-2.jpg');
        return;
      }
      const pdf = openPdf(bytes);
      expect(pageNumbers(pdf)).toEqual(keyboardResult[id]);
      if (id === 'rotate') expect(rotations(pdf)).toEqual([90, 270, 0, 0, 0, 0, 0, 0]);
    });

    test('has no accessibility problems, and fits the narrowest phone', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const { frame, ui } = await open(page, path, locale, id);
      if (id === 'split') await chooseWay(frame, 'pick');
      await press(ui.cell(2));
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

test('the grid flows from the start of the line, in Arabic from the right @cross', async ({
  page,
}) => {
  const { ui } = await open(page, tool('extract-pages', 'ar'), 'ar', 'extract-pages');
  const [first, second] = await Promise.all([ui.cell(1).boundingBox(), ui.cell(2).boundingBox()]);
  expect(first?.x).toBeGreaterThan(second?.x ?? Infinity);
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
  await press(ui.start);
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

test('a second file takes the place of the first, and files above the limit are refused', async ({
  page,
}) => {
  const { frame, ui } = await open(page, tool('delete-pages'), 'en', 'delete-pages');
  await press(ui.cell(1));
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

for (const locale of toolLocales) {
  test(`a tool for one file asks for one file, in ${locale}`, async ({ page }) => {
    const t = createTranslator(locale);
    const frame = await openTool(page, tool('split', locale));
    const picker = frame.locator('.picker');
    await expect(picker.locator('label')).toHaveText(t('files.chooseOne'));
    await expect(picker.locator('.hint')).toHaveText(t('files.hintOne'));
    await chooseFiles(frame, [pdfFile('report.pdf', 3)]);
    await expect(picker.locator('label')).toHaveText(t('files.change'));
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
