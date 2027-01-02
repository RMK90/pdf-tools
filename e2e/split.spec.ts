import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, isolate, locales, type Locale } from '@pdf-tools/i18n';
import { unzipSync } from 'fflate';
import { collect, generatePdf } from '../fixtures/pdf.ts';
import { fixtureFile, pdfFile, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import {
  chooseWay,
  controls,
  cutAfter,
  download,
  inFiles,
  open,
  openPdf,
  pageNumbers,
  tool,
  type Ui,
  press,
  type SplitWay,
} from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** The files that pages are picked for, and the line about left-over pages. */
function partsOf(frame: Frame, ui: Ui) {
  return {
    rows: frame.locator('.part-row'),
    /** The pages typed for a file, as its field shows them. */
    has: (number: number, pages: string) =>
      inFiles(frame, () =>
        expect(
          frame.getByRole('textbox', { name: ui.t('parts.pagesOf', { number }), exact: true }),
        ).toHaveValue(pages),
      ),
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

type Input = ReturnType<typeof pdfFile>;

/** Opens split on a file and does a flow on it, with no request made after loading. */
async function flow(
  page: Page,
  locale: Locale,
  run: (frame: Frame, ui: Ui) => Promise<void>,
  { file = pdfFile('report.pdf', 8), way }: { file?: Input; way?: SplitWay } = {},
) {
  let frame = page.mainFrame();
  let ui = controls(frame, locale, 'split');
  await expectNoNetwork(page, {
    async load() {
      ({ frame, ui } = await open(page, tool('split', locale), locale, 'split', file));
      await expect(ui.cells.first().locator('img')).toBeVisible();
      if (way !== undefined) await chooseWay(frame, way);
    },
    async operate() {
      await run(frame, ui);
    },
  });
}

const pick = { way: 'pick' } as const;

/** The files between the cuts, as their list names them, and those that are left out. */
const listed = (frame: Frame) =>
  frame
    .locator('.cut-file')
    .evaluateAll((rows) =>
      rows.map((row) =>
        [
          row.querySelector('bdi, strong')?.textContent.replace(/\D*(?=\d)/, ''),
          row.getAttribute('data-out') === 'true' ? 'out' : '',
        ]
          .join(' ')
          .trim(),
      ),
    );
const lists = (frame: Frame, files: readonly string[]) =>
  inFiles(frame, () => expect.poll(() => listed(frame)).toEqual(files));

/** Eight pages of 250 KB each. */
const heavyFile = () => ({
  name: 'report.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(collect(generatePdf({ kind: 'mixed', pages: 8, bytes: 2_000_000 }))),
});

const isMobile = (name: string) => name === 'mobile';

for (const locale of toolLocales) {
  const forward = locales[locale].dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';

  test.describe(`split in ${locale}`, () => {
    test('Shift-click and dragging across pages add runs of pages @cross', async ({
      page,
    }, info) => {
      test.skip(isMobile(info.project.name), 'A mouse and a keyboard');
      await flow(
        page,
        locale,
        async (frame, ui) => {
          const parts = partsOf(frame, ui);
          await press(ui.cell(2));
          await ui.cell(4).click({ modifiers: ['Shift'] });
          await parts.has(1, '2-4');
          // Drawn across pages 6 to 8 with the mouse, which only reaches what is in view.
          await frame.locator('.page-scroller').scrollIntoViewIfNeeded();
          const from = await ui.cell(6).boundingBox();
          const to = await ui.cell(8).boundingBox();
          if (from === null || to === null) throw new Error('The pages are not in view');
          await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
          await page.mouse.down();
          await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 });
          await page.mouse.up();
          await parts.has(1, '2-4, 6-8');
          await expect(ui.status).toHaveText(ui.t('parts.run', { count: 3, part: 1 }));
          expect(await splitResult(page, frame, ui)).toEqual({
            'report-part-1.pdf': [2, 3, 4, 6, 7, 8],
          });
        },
        pick,
      );
    });

    test('Ctrl-click or Cmd-click starts a new file with that page', async ({ page }, info) => {
      test.skip(isMobile(info.project.name), 'A mouse and a keyboard');
      await flow(
        page,
        locale,
        async (frame, ui) => {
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
        },
        pick,
      );
    });

    test('typed pages build files, and a page typed into another file moves there', async ({
      page,
    }) => {
      await flow(
        page,
        locale,
        async (frame, ui) => {
          const parts = partsOf(frame, ui);
          const add = frame.locator('.parts').getByRole('button', { name: ui.t('parts.add') });
          await inFiles(frame, async () => {
            await parts.field(1).fill(locale === 'ar' ? '١-٣' : '1-3');
            await parts.field(1).press('Enter');
            await expect(parts.field(1)).toHaveValue('1-3');
            await press(add);
            await parts.field(2).fill('3-4, 8');
            await parts.field(2).press('Enter');
            await expect(frame.locator('[role=status]')).toHaveText(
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
          });
          expect(await splitResult(page, frame, ui)).toEqual({
            'report-part-1.pdf': [1, 2],
            'report-part-2.pdf': [3, 4, 8],
          });
        },
        pick,
      );
    });

    test('cuts are placed and taken away, and a file can be left out', async ({ page }) => {
      await flow(page, locale, async (frame, ui) => {
        await press(cutAfter(ui, 2));
        await expect(ui.status).toHaveText(ui.t('parts.made', { count: 2 }));
        await press(cutAfter(ui, 5));
        await press(cutAfter(ui, 6));
        await lists(frame, ['1-2', '3-5', '6', '7-8']);
        await press(cutAfter(ui, 6));
        await expect(cutAfter(ui, 6)).toHaveAttribute('aria-pressed', 'false');
        await inFiles(frame, async () => {
          const second = frame.locator('.cut-file').nth(1);
          const leaveOut = second.getByRole('button', { name: ui.t('parts.leaveOut') });
          await press(leaveOut);
          await expect(leaveOut).toHaveAttribute('aria-pressed', 'true');
          await expect(second).toContainText(ui.t('parts.leftOut'));
        });
        await expect(ui.cells.nth(3)).toHaveAttribute('data-out', 'true');
        await expect(ui.cells.nth(6)).toHaveAttribute('data-part', '1');
        await lists(frame, ['1-2', '3-5 out', '6-8']);
        expect(await splitResult(page, frame, ui)).toEqual({
          'report-part-1.pdf': [1, 2],
          'report-part-2.pdf': [6, 7, 8],
        });
      });
    });

    test('a cut at the end of a row is as easy to hit as one inside it', async ({ page }) => {
      const { frame, ui } = await open(page, tool('split', locale), locale, 'split');
      const columns = Number(await frame.locator('.page-grid').getAttribute('data-columns'));
      const isTouch = await frame.evaluate(() => matchMedia('(pointer: coarse)').matches);
      const [inside, atEnd] = [cutAfter(ui, 1), cutAfter(ui, columns)];
      const boxes = await Promise.all([inside.boundingBox(), atEnd.boundingBox()]);
      const [one, other] = boxes;
      expect(other?.width).toBeCloseTo(one?.width ?? 0, 0);
      expect(other?.height).toBeCloseTo(one?.height ?? 0, 0);
      expect(one?.width).toBeGreaterThanOrEqual(isTouch ? 44 : 24);
      // All of it can be hit: nothing covers its corners, and nothing cuts them off.
      const reached = await atEnd.evaluate((gap) => {
        const { left, right, top, bottom } = gap.getBoundingClientRect();
        const middle = (top + bottom) / 2;
        return [left + 1, right - 1].every((x) =>
          gap.contains(document.elementFromPoint(x, middle)),
        );
      });
      expect(reached).toBe(true);
      await press(atEnd);
      await expect(atEnd).toHaveAttribute('aria-pressed', 'true');
      // Its scissors stay within the box, which would otherwise move sideways with the focus.
      await atEnd.focus();
      const sideways = await frame
        .locator('.page-scroller')
        .evaluate((box) => [box.scrollWidth - box.clientWidth, box.scrollLeft]);
      expect(sideways).toEqual([0, 0]);
      // And those inside a row stand on the line between the pages.
      const [line, scissors] = await Promise.all([
        inside.boundingBox(),
        inside.locator('span').boundingBox(),
      ]);
      const middle = (box: typeof line) => (box?.x ?? 0) + (box?.width ?? 0) / 2;
      expect(Math.abs(middle(line) - middle(scissors))).toBeLessThanOrEqual(0.5);
    });

    test('a way applies at once, and again as its number is typed', async ({ page }) => {
      await flow(page, locale, async (frame, ui) => {
        await chooseWay(frame, 'every');
        await expect(ui.status).toHaveText(ui.t('parts.made', { count: 4 }));
        await frame.getByLabel(ui.t('parts.everyCount'), { exact: true }).fill('3');
        await expect(ui.status).toHaveText(ui.t('parts.made', { count: 3 }));
        await lists(frame, ['1-3', '4-6', '7-8']);
        // Then by hand: one cut goes, and another comes.
        await press(cutAfter(ui, 3));
        await press(cutAfter(ui, 4));
        await lists(frame, ['1-4', '5-6', '7-8']);
        expect(await splitResult(page, frame, ui)).toEqual({
          'report-part-1.pdf': [1, 2, 3, 4],
          'report-part-2.pdf': [5, 6],
          'report-part-3.pdf': [7, 8],
        });
      });
    });

    test('files of at most a size are worked out as the size is typed', async ({ page }) => {
      await flow(
        page,
        locale,
        async (frame, ui) => {
          await chooseWay(frame, 'size');
          // All of it fits in the first size, and the tool says so.
          await expect(frame.locator('.parts-note')).toContainText(/\S/);
          await expect(ui.start).toBeDisabled();
          const limit = frame.getByLabel(ui.t('parts.sizeLimit'), { exact: true });
          await limit.fill('0.8');
          await expect(ui.status).toHaveText(ui.t('parts.made', { count: 3 }));
          await lists(frame, ['1-3', '4-6', '7-8']);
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
          await press(cutAfter(ui, 7));
          await lists(frame, ['1-3', '4-6', '7', '8']);
        },
        { file: heavyFile() },
      );
    });

    test('a page over the size gets a file of its own, and the tool says so', async ({ page }) => {
      await flow(
        page,
        locale,
        async (frame, ui) => {
          await chooseWay(frame, 'size');
          await frame.getByLabel(ui.t('parts.sizeLimit'), { exact: true }).fill('0.2');
          await expect(ui.status).toHaveText(ui.t('parts.made', { count: 8 }));
          const note = ui.t('parts.tooLarge', { count: 8, pages: '1-8', size: '#' });
          await expect(frame.locator('.parts-note')).toContainText(note.split('#')[1] ?? '-');
          await expect(frame.locator('.parts-note')).toContainText('1-8');
          await chooseWay(frame, 'every');
          await expect(frame.locator('.parts-note')).toHaveText('');
        },
        { file: heavyFile() },
      );
    });

    test('bookmarks are offered only when the file has any', async ({ page }) => {
      await flow(page, locale, async (frame) => {
        await expect(frame.locator('[data-way=bookmarks], option[value=bookmarks]')).toHaveCount(0);
      });
      await flow(
        page,
        locale,
        async (frame, ui) => {
          await chooseWay(frame, 'bookmarks');
          await expect(ui.status).toHaveText(ui.t('parts.made', { count: 2 }));
        },
        { file: fixtureFile('structure') },
      );
    });

    test('picked files stay when they can be cuts, and are asked about otherwise', async ({
      page,
    }) => {
      await flow(page, locale, async (frame, ui) => {
        await press(cutAfter(ui, 3));
        await chooseWay(frame, 'pick');
        const parts = partsOf(frame, ui);
        await parts.has(2, '4-8');
        await chooseWay(frame, 'cuts');
        await lists(frame, ['1-3', '4-8']);

        await chooseWay(frame, 'pick');
        await press(ui.cell(8));
        const ask = frame.getByRole('alertdialog');
        const keepsPicking = async () => {
          const picked = frame
            .locator('select[data-ways]')
            .or(frame.locator('[data-way=pick] input'));
          if ((await frame.locator('select[data-ways]').count()) > 0) {
            await expect(picked).toHaveValue('pick');
          } else await expect(picked).toBeChecked();
        };
        const other = frame.locator('[data-way=every] input');
        const ways = frame.locator('select[data-ways]');
        const askFor = async () => {
          if ((await ways.count()) > 0) await ways.selectOption('every');
          else await other.click();
          await expect(ask).toBeVisible();
        };
        await askFor();
        await expect(ask.locator('[data-discard=false]')).toBeFocused();
        await keepsPicking();
        await press(ask.locator('[data-discard=false]'));
        await parts.has(1, '1-3, 8');
        await askFor();
        await press(ask.locator('[data-discard=true]'));
        await lists(frame, ['1-2', '3-4', '5-6', '7-8']);
        // Nothing is gone for good.
        await press(ui.button(ui.t('pages.undo')));
        await keepsPicking();
        await parts.has(1, '1-3, 8');
      });
    });

    test('the places to cut are gone through with the arrows, and Space cuts', async ({ page }) => {
      const { frame, ui } = await open(page, tool('split', locale), locale, 'split');
      const focused = frame.locator('[data-gap][tabindex="0"]');
      await focused.focus();
      await expect(focused).toHaveAccessibleName(ui.t('parts.cut', { page: 1 }));
      await page.keyboard.press(forward);
      await page.keyboard.press('Space');
      await expect(cutAfter(ui, 2)).toBeFocused();
      await expect(cutAfter(ui, 2)).toHaveAttribute('aria-pressed', 'true');
      // There is no cut after the last page.
      await page.keyboard.press('Control+End');
      await expect(cutAfter(ui, 7)).toBeFocused();
      await expect(frame.locator('[data-gap]')).toHaveCount(7);
      await page.keyboard.press('Enter');
      await page.keyboard.press('ControlOrMeta+z');
      await expect(cutAfter(ui, 7)).toHaveAttribute('aria-pressed', 'false');
      // In the order of reading, each after its page.
      const names = await frame
        .locator('.page-grid [role=listitem]')
        .evaluateAll((pages) =>
          pages.map((one) => one.querySelector('[data-gap]')?.getAttribute('aria-label')),
        );
      expect(names.slice(0, 7)).toEqual(
        [1, 2, 3, 4, 5, 6, 7].map((number) => ui.t('parts.cut', { page: number })),
      );
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    });

    test('pages left over are named, and can go into one more file', async ({ page }) => {
      await flow(
        page,
        locale,
        async (frame, ui) => {
          const parts = partsOf(frame, ui);
          await expect(ui.start).toBeDisabled();
          await press(ui.cell(1));
          await press(ui.cell(2));
          await inFiles(frame, async () => {
            await expect(parts.leftOver).toHaveText(
              ui.t('parts.unassigned', { count: 6, pages: isolate('3-8') }),
            );
            await press(ui.button(ui.t('parts.rest')));
            await expect(parts.leftOver).toHaveText(ui.t('parts.allAssigned'));
          });
          expect(await splitResult(page, frame, ui)).toEqual({
            'report-part-1.pdf': [1, 2],
            'report-part-2.pdf': [3, 4, 5, 6, 7, 8],
          });
        },
        pick,
      );
    });

    test('undo and redo go back and forth, and clearing starts again', async ({ page }) => {
      await flow(
        page,
        locale,
        async (frame, ui) => {
          const parts = partsOf(frame, ui);
          await press(ui.cell(1));
          await press(ui.cell(2));
          await press(ui.button(ui.t('pages.undo')));
          await expect(ui.status).toHaveText(ui.t('pages.undone'));
          await parts.has(1, '1');
          await press(ui.button(ui.t('pages.redo')));
          await parts.has(1, '1-2');
          // By keyboard too, from the grid.
          await ui.focused.focus();
          await page.keyboard.press('ControlOrMeta+z');
          await parts.has(1, '1');
          await page.keyboard.press('ControlOrMeta+Shift+z');
          await parts.has(1, '1-2');
          await press(ui.button(ui.t('parts.clear')));
          await parts.has(1, '');
          await expect(ui.start).toBeDisabled();
        },
        pick,
      );
    });

    test('works by keyboard alone, from the pages to the list of files @cross', async ({
      page,
    }, info) => {
      test.skip(isMobile(info.project.name), 'A keyboard');
      await flow(
        page,
        locale,
        async (frame, ui) => {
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
          await parts.has(2, '3-4');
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
        },
        pick,
      );
    });

    test('works by touch alone, with the button for another file', async ({ page }, info) => {
      test.skip(!isMobile(info.project.name), 'A touch screen');
      await flow(page, locale, async (frame, ui) => {
        const parts = partsOf(frame, ui);
        await chooseWay(frame, 'pick');
        await ui.cell(1).tap();
        await ui.cell(2).tap();
        await ui.button(ui.t('parts.add')).tap();
        await ui.cell(3).tap();
        await ui.cell(4).tap();
        // Tapping the row of a file makes it the one that pages go to.
        await inFiles(frame, async () => {
          await parts.row(1).locator('.part-title').tap();
          await expect(parts.row(1)).toHaveAttribute('aria-current', 'true');
        });
        await expect(frame.locator('.split-hint')).toHaveText(
          createTranslator(locale, { isTouch: true })('parts.pickHint', { number: 1 }),
        );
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

test('4,000 pages: only the rows in view are drawn, and the last place to cut is there', async ({
  page,
}) => {
  test.slow();
  await flow(
    page,
    'en',
    async (frame, ui) => {
      await chooseWay(frame, 'pages');
      await expect(ui.status).toHaveText(ui.t('parts.made', { count: 4000 }));
      expect(await frame.locator('[data-gap]').count()).toBeLessThan(120);
      await frame.locator('[data-gap][tabindex="0"]').focus();
      await page.keyboard.press('Control+End');
      const last = cutAfter(ui, 3999);
      await expect(last).toBeFocused();
      await expect(last).toBeInViewport({ ratio: 1 });
      await page.keyboard.press('Space');
      await expect(ui.status).toHaveText(ui.t('parts.made', { count: 3999 }));
      await inFiles(frame, async () => {
        const rows = frame.locator('.cut-file');
        expect(await rows.count()).toBeLessThan(40);
        for (const box of ['.part-scroller', '.files-sheet .part-body']) {
          for (const found of await frame.locator(box).all()) {
            await found.evaluate((element) => {
              element.scrollTop = element.scrollHeight;
            });
          }
        }
        await expect(frame.locator('[data-cut-file="3998"]')).toContainText('3999-4000');
      });
      await expect(ui.start).toBeEnabled();
    },
    { file: pdfFile('long.pdf', 4000) },
  );
});

test('the number of pages in each file survives whatever is drawn while it is typed', async ({
  page,
}) => {
  const { frame, ui } = await open(page, tool('split'), 'en', 'split');
  await chooseWay(frame, 'every');
  const every = frame.getByLabel(ui.t('parts.everyCount'), { exact: true });
  await every.fill('');
  await frame.evaluate(() => {
    const dropped = new DataTransfer();
    dropped.items.add(new File(['x'], 'notes.txt', { type: 'text/plain' }));
    document.dispatchEvent(new DragEvent('drop', { dataTransfer: dropped, bubbles: true }));
  });
  await expect(ui.status).toContainText(ui.t('files.wrongType', { count: 1 }));
  await expect(every).toHaveValue('');
});
