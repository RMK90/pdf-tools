import { expect, test, type Frame, type Page } from '@playwright/test';
import { isolate, locales, type Locale } from '@pdf-tools/i18n';
import { unzipSync } from 'fflate';
import { collect, generatePdf } from '../fixtures/pdf.ts';
import { fixtureFile, pdfFile, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import {
  controls,
  download,
  open,
  openPdf,
  pageNumbers,
  tool,
  type Ui,
  press,
  tick,
} from './pages-ui.ts';

/** What split shows besides the grid: the list of files and the line about left-over pages. */
function partsOf(frame: Frame, ui: Ui) {
  return {
    rows: frame.locator('.part-row'),
    field: (number: number) =>
      frame.getByRole('textbox', { name: ui.t('parts.pagesOf', { number }), exact: true }),
    row: (number: number) => frame.locator(`.part-row[data-part-row="${String(number - 1)}"]`),
    leftOver: frame.locator('.parts-status p'),
  };
}

/** Splits, and gives the pages of each file made, by name. */
async function splitResult(page: Page, frame: Frame, ui: Ui) {
  await press(ui.start);
  await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeVisible();
  const links = frame.locator('.results a[download]');
  if ((await links.count()) === 0) {
    const { name, bytes } = await download(page, resultLink(frame));
    return { [name]: pageNumbers(openPdf(bytes)) };
  }
  const { bytes } = await download(page, resultLink(frame));
  const files = unzipSync(new Uint8Array(bytes));
  return Object.fromEntries(
    Object.entries(files).map(([name, file]) => [name, pageNumbers(openPdf(file))]),
  );
}

/** Opens split on a file and does a flow on it, with no request made after loading. */
async function flow(
  page: Page,
  locale: Locale,
  run: (frame: Frame, ui: Ui) => Promise<void>,
  file = pdfFile('report.pdf', 8),
) {
  let frame = page.mainFrame();
  let ui = controls(frame, locale, 'split');
  await expectNoNetwork(page, {
    async load() {
      ({ frame, ui } = await open(page, tool('split', locale), locale, 'split', file));
      await expect(ui.cells.first().locator('img')).toBeVisible();
    },
    async operate() {
      await run(frame, ui);
    },
  });
}

type Way = 'every' | 'pages' | 'bookmarks' | 'size';
const way = (frame: Frame, name: Way) => frame.locator(`[data-way=${name}] input[type=radio]`);

/** Makes the files in one of the automatic ways, which shows its own field and button. */
async function divide(frame: Frame, ui: Ui, name: Way) {
  await tick(way(frame, name));
  await expect(frame.locator('.way-content')).toHaveCount(1);
  await press(
    frame.locator(`[data-way=${name}]`).getByRole('button', { name: ui.t('parts.apply') }),
  );
}

/** Eight pages of 250 KB each. */
const heavyFile = () => ({
  name: 'report.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(collect(generatePdf({ kind: 'mixed', pages: 8, bytes: 2_000_000 }))),
});

const isMobile = (name: string) => name === 'mobile';

for (const locale of ['en', 'ar'] as const) {
  const forward = locales[locale].dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';

  test.describe(`split in ${locale}`, () => {
    test('Shift-click and dragging across pages add runs of pages', async ({ page }, info) => {
      test.skip(isMobile(info.project.name), 'A mouse and a keyboard');
      await flow(page, locale, async (frame, ui) => {
        const parts = partsOf(frame, ui);
        await press(ui.cell(2));
        await ui.cell(4).click({ modifiers: ['Shift'] });
        await expect(parts.field(1)).toHaveValue('2-4');
        // Drawn across pages 6 to 8 with the mouse, which only reaches what is in view.
        await frame.locator('.page-scroller').scrollIntoViewIfNeeded();
        const from = await ui.cell(6).boundingBox();
        const to = await ui.cell(8).boundingBox();
        if (from === null || to === null) throw new Error('The pages are not in view');
        await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
        await page.mouse.down();
        await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 });
        await page.mouse.up();
        await expect(parts.field(1)).toHaveValue('2-4, 6-8');
        await expect(ui.status).toHaveText(ui.t('parts.run', { count: 3, part: 1 }));
        expect(await splitResult(page, frame, ui)).toEqual({
          'report-part-1.pdf': [2, 3, 4, 6, 7, 8],
        });
      });
    });

    test('Ctrl-click or Cmd-click starts a new file with that page', async ({ page }, info) => {
      test.skip(isMobile(info.project.name), 'A mouse and a keyboard');
      await flow(page, locale, async (frame, ui) => {
        const parts = partsOf(frame, ui);
        await press(ui.cell(1));
        await press(ui.cell(2));
        await ui.cell(3).click({ modifiers: ['ControlOrMeta'] });
        await expect(ui.status).toHaveText(ui.t('parts.new', { part: 2 }));
        await press(ui.cell(4));
        await expect(parts.row(2)).toHaveAttribute('aria-current', 'true');
        expect(await splitResult(page, frame, ui)).toEqual({
          'report-part-1.pdf': [1, 2],
          'report-part-2.pdf': [3, 4],
        });
      });
    });

    test('typed pages build files, and a page typed into another file moves there', async ({
      page,
    }) => {
      await flow(page, locale, async (frame, ui) => {
        const parts = partsOf(frame, ui);
        await parts.field(1).fill(locale === 'ar' ? '١-٣' : '1-3');
        await parts.field(1).press('Enter');
        await expect(ui.status).toHaveText(ui.t('parts.run', { count: 3, part: 1 }));
        await press(ui.button(ui.t('parts.add')));
        await parts.field(2).fill('3-4, 8');
        await parts.field(2).press('Enter');
        await expect(ui.status).toHaveText(
          `${ui.t('parts.run', { count: 3, part: 2 })} ${ui.t('parts.fromOthers', { count: 1 })}`,
        );
        await expect(parts.field(1)).toHaveValue('1-2');
        // Pages that cannot be read are explained, and change nothing.
        await parts.field(1).fill('3-1');
        await parts.field(1).press('Enter');
        await expect(parts.field(1)).toHaveAttribute('aria-invalid', 'true');
        await expect(parts.row(1)).toContainText(
          ui.t('pages.rangeError.reversed', { part: '3-1' }),
        );
        expect(await splitResult(page, frame, ui)).toEqual({
          'report-part-1.pdf': [1, 2],
          'report-part-2.pdf': [3, 4, 8],
        });
      });
    });

    test('a quick start makes files that can then be changed by hand', async ({ page }) => {
      await flow(page, locale, async (frame, ui) => {
        const parts = partsOf(frame, ui);
        await frame.getByLabel(ui.t('parts.everyCount'), { exact: true }).fill('3');
        await frame.getByLabel(ui.t('parts.everyCount'), { exact: true }).blur();
        await divide(frame, ui, 'every');
        await expect(ui.status).toHaveText(ui.t('parts.made', { count: 3 }));
        await expect(parts.rows).toHaveCount(3);
        // The first file is the active one: page 4 moves into it from the second.
        await press(ui.cell(4));
        await expect(parts.field(1)).toHaveValue('1-4');
        await expect(parts.field(2)).toHaveValue('5-6');
        expect(await splitResult(page, frame, ui)).toEqual({
          'report-part-1.pdf': [1, 2, 3, 4],
          'report-part-2.pdf': [5, 6],
          'report-part-3.pdf': [7, 8],
        });
      });
    });

    test('files of at most a size can be started from, then changed by hand', async ({ page }) => {
      await flow(
        page,
        locale,
        async (frame, ui) => {
          const parts = partsOf(frame, ui);
          await tick(way(frame, 'size'));
          const limit = frame.getByLabel(ui.t('parts.sizeLimit'), { exact: true });
          await limit.fill('0.8');
          await limit.blur();
          await divide(frame, ui, 'size');
          await expect(ui.status).toHaveText(ui.t('parts.made', { count: 3 }));
          await expect(parts.field(1)).toHaveValue('1-3');
          await expect(parts.field(3)).toHaveValue('7-8');
          await press(ui.start);
          await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeVisible();
          const { bytes } = await download(page, resultLink(frame));
          const files = Object.values(unzipSync(new Uint8Array(bytes)));
          expect(files.map((file) => pageNumbers(openPdf(file)))).toEqual([
            [1, 2, 3],
            [4, 5, 6],
            [7, 8],
          ]);
          for (const file of files) expect(file.length).toBeLessThanOrEqual(800_000);
          await press(ui.change);
          await press(ui.cell(4));
          await expect(parts.field(1)).toHaveValue('1-4');
        },
        heavyFile(),
      );
    });

    test('a page over the size gets a file of its own, and the tool says so', async ({ page }) => {
      await flow(
        page,
        locale,
        async (frame, ui) => {
          await tick(way(frame, 'size'));
          const limit = frame.getByLabel(ui.t('parts.sizeLimit'), { exact: true });
          await limit.fill('0.2');
          await limit.press('Enter');
          await ui.button(ui.t('parts.apply')).focus();
          await page.keyboard.press('Enter');
          await expect(partsOf(frame, ui).rows).toHaveCount(8);
          const note = ui.t('parts.tooLarge', { count: 8, pages: '1-8', size: '#' });
          await expect(frame.locator('.parts-note')).toContainText(note.split('#')[1] ?? '-');
          await expect(frame.locator('.parts-note')).toContainText('1-8');
          await divide(frame, ui, 'every');
          await expect(frame.locator('.parts-note')).toHaveText('');
        },
        heavyFile(),
      );
    });

    test('splitting at bookmarks says so when there are none', async ({ page }) => {
      await flow(page, locale, async (frame, ui) => {
        await divide(frame, ui, 'bookmarks');
        await expect(
          frame.locator('.problem', { hasText: ui.t('pages.noBookmarks') }),
        ).toBeVisible();
        await expect(partsOf(frame, ui).rows).toHaveCount(1);
      });
    });

    test('splitting at bookmarks starts a file at each one', async ({ page }) => {
      await flow(
        page,
        locale,
        async (frame, ui) => {
          await divide(frame, ui, 'bookmarks');
          await expect(partsOf(frame, ui).rows).toHaveCount(2);
        },
        fixtureFile('structure'),
      );
    });

    test('pages left over are named, and can go into one more file', async ({ page }) => {
      await flow(page, locale, async (frame, ui) => {
        const parts = partsOf(frame, ui);
        await expect(parts.leftOver).toHaveText(ui.t('parts.start'));
        await expect(ui.start).toBeDisabled();
        await press(ui.cell(1));
        await press(ui.cell(2));
        await expect(parts.leftOver).toHaveText(
          ui.t('parts.unassigned', { count: 6, pages: isolate('3-8') }),
        );
        await press(ui.button(ui.t('parts.rest')));
        await expect(parts.leftOver).toHaveText(ui.t('parts.allAssigned'));
        expect(await splitResult(page, frame, ui)).toEqual({
          'report-part-1.pdf': [1, 2],
          'report-part-2.pdf': [3, 4, 5, 6, 7, 8],
        });
      });
    });

    test('undo and redo go back and forth, and clearing starts again', async ({ page }) => {
      await flow(page, locale, async (frame, ui) => {
        const parts = partsOf(frame, ui);
        await press(ui.cell(1));
        await press(ui.cell(2));
        await press(ui.button(ui.t('pages.undo')));
        await expect(ui.status).toHaveText(ui.t('pages.undone'));
        await expect(parts.field(1)).toHaveValue('1');
        await press(ui.button(ui.t('pages.redo')));
        await expect(parts.field(1)).toHaveValue('1-2');
        // By keyboard too, from the grid.
        await ui.focused.focus();
        await page.keyboard.press('ControlOrMeta+z');
        await expect(parts.field(1)).toHaveValue('1');
        await page.keyboard.press('ControlOrMeta+Shift+z');
        await expect(parts.field(1)).toHaveValue('1-2');
        await press(ui.button(ui.t('parts.clear')));
        await expect(parts.field(1)).toHaveValue('');
        await expect(ui.start).toBeDisabled();
      });
    });

    test('works by keyboard alone, from the pages to the list of files', async ({ page }) => {
      await flow(page, locale, async (frame, ui) => {
        const parts = partsOf(frame, ui);
        await ui.focused.focus();
        await page.keyboard.press('Space');
        await page.keyboard.press(forward);
        await page.keyboard.press('Space');
        await page.keyboard.press(forward);
        // N starts a new file at the page with the focus.
        await page.keyboard.press('n');
        await expect(ui.status).toHaveText(ui.t('parts.new', { part: 2 }));
        await page.keyboard.press(`Shift+${forward}`);
        await expect(parts.field(2)).toHaveValue('3-4');
        await page.keyboard.press(forward);
        await page.keyboard.press(forward);
        await page.keyboard.press('n');
        await expect(parts.rows).toHaveCount(3);
        // Delete removes the file whose row has the focus.
        await parts.row(3).focus();
        await page.keyboard.press('Delete');
        await expect(ui.status).toHaveText(ui.t('parts.deleted', { part: 3 }));
        await parts.row(2).focus();
        await page.keyboard.press('Alt+ArrowUp');
        await expect(ui.status).toHaveText(ui.t('parts.placed', { part: 2, position: 1 }));
        await ui.start.focus();
        await page.keyboard.press('Enter');
        await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeFocused();
        const { bytes } = await download(page, resultLink(frame));
        const files = unzipSync(new Uint8Array(bytes));
        expect(
          Object.fromEntries(
            Object.entries(files).map(([name, file]) => [name, pageNumbers(openPdf(file))]),
          ),
        ).toEqual({ 'report-part-1.pdf': [3, 4], 'report-part-2.pdf': [1, 2] });
      });
    });

    test('works by touch alone, with the button for another file', async ({ page }, info) => {
      test.skip(!isMobile(info.project.name), 'A touch screen');
      await flow(page, locale, async (frame, ui) => {
        const parts = partsOf(frame, ui);
        await ui.cell(1).tap();
        await ui.cell(2).tap();
        await ui.button(ui.t('parts.add')).tap();
        await ui.cell(3).tap();
        await ui.cell(4).tap();
        // Tapping the row of a file makes it the one that pages go to.
        await parts.row(1).locator('.part-title').tap();
        await expect(parts.row(1)).toHaveAttribute('aria-current', 'true');
        await ui.cell(4).tap();
        await expect(ui.status).toHaveText(
          `${ui.t('parts.added', { page: 4, part: 1 })} ${ui.t('parts.fromOthers', { count: 1 })}`,
        );
        expect(await splitResult(page, frame, ui)).toEqual({
          'report-part-1.pdf': [1, 2, 4],
          'report-part-2.pdf': [3],
        });
      });
    });
  });
}

test('one file per page for 2,000 pages stays quick, and only the rows in view are drawn', async ({
  page,
}) => {
  test.slow();
  await flow(
    page,
    'en',
    async (frame, ui) => {
      const parts = partsOf(frame, ui);
      await divide(frame, ui, 'pages');
      await expect(ui.status).toHaveText(ui.t('parts.made', { count: 2000 }));
      expect(await parts.rows.count()).toBeLessThan(40);
      // In a window this low the panel scrolls with the list in it. On a phone the list does.
      for (const box of ['.part-scroller', '.workspace-side']) {
        await frame.locator(box).evaluate((element) => {
          element.scrollTop = element.scrollHeight;
        });
      }
      await expect(parts.row(2000)).toContainText(ui.t('parts.file', { number: 2000 }));
      await expect(parts.field(2000)).toHaveValue('2000');
      await expect(ui.start).toBeEnabled();
    },
    pdfFile('long.pdf', 2000),
  );
});

test('the number of pages in each file survives whatever is drawn while it is typed', async ({
  page,
}) => {
  const { frame, ui } = await open(page, tool('split'), 'en', 'split');
  const every = frame.getByLabel(ui.t('parts.everyCount'), { exact: true });
  await every.fill('3');
  await frame.evaluate(() => {
    const dropped = new DataTransfer();
    dropped.items.add(new File(['x'], 'notes.txt', { type: 'text/plain' }));
    document.dispatchEvent(new DragEvent('drop', { dataTransfer: dropped, bubbles: true }));
  });
  await expect(ui.status).toContainText(ui.t('files.wrongType', { count: 1 }));
  await expect(every).toHaveValue('3');
});
