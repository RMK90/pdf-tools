import { expect, test, type Frame, type Page } from '@playwright/test';
import { locales, type Locale } from '@pdf-tools/i18n';
import { resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import {
  controls,
  download,
  open,
  openPdf,
  pageNumbers,
  press,
  rotations,
  tool,
  type Ui,
} from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** The tile at a place in the grid, from 1. */
const at = (frame: Frame, position: number) =>
  frame.locator(`[role=gridcell][data-position="${String(position - 1)}"]`);

/** Makes the file, and gives the pages of the result in order, with their turns. */
async function result(page: Page, frame: Frame, ui: Ui) {
  await press(ui.start);
  const { name, bytes } = await download(page, resultLink(frame));
  expect(name).toBe('report-reordered.pdf');
  const pdf = openPdf(bytes);
  return { pages: pageNumbers(pdf), turns: rotations(pdf) };
}

async function flow(page: Page, locale: Locale, run: (frame: Frame, ui: Ui) => Promise<void>) {
  let frame = page.mainFrame();
  let ui = controls(frame, locale, 'reorder');
  await expectNoNetwork(page, {
    async load() {
      ({ frame, ui } = await open(page, tool('reorder', locale), locale, 'reorder'));
      await expect(ui.cells.first().locator('img')).toBeVisible();
    },
    async operate() {
      await run(frame, ui);
    },
  });
}

/** Carries the tile at one place over the tile at another with the mouse, then lets go. */
async function carry(
  page: Page,
  frame: Frame,
  from: number,
  to: number,
  check?: () => Promise<void>,
) {
  // The mouse only reaches what is in view.
  await frame.locator('.page-scroller').scrollIntoViewIfNeeded();
  const start = await at(frame, from).boundingBox();
  const end = await at(frame, to).boundingBox();
  if (start === null || end === null) throw new Error('The tiles are not in view');
  // On the picture, away from the buttons of the tile.
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 8 });
  await check?.();
  await page.mouse.up();
}

const isMobile = (name: string) => name === 'mobile';

for (const locale of toolLocales) {
  const forward = locales[locale].dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';

  test.describe(`reorder in ${locale}`, () => {
    test('a page is dragged from anywhere on its tile, and shows where it lands @cross', async ({
      page,
    }, info) => {
      test.skip(isMobile(info.project.name), 'A mouse');
      await flow(page, locale, async (frame, ui) => {
        await carry(page, frame, 1, 4, async () => {
          // The pages between move aside, and the gap is where page 1 will be.
          await expect(at(frame, 4)).toHaveAttribute('data-carried', 'true');
          await expect(at(frame, 1)).toHaveAccessibleName(
            ui.t('pages.pageAt', { page: 2, position: 1 }),
          );
        });
        await expect(ui.status).toHaveText(ui.t('pages.moved', { page: 1, position: 4, total: 8 }));
        // The new place first, and the page it was second.
        await expect(at(frame, 4).locator('.page-number')).toContainText(
          ui.t('pages.was', { page: 1 }),
        );
        expect((await result(page, frame, ui)).pages).toEqual([2, 3, 4, 1, 5, 6, 7, 8]);
      });
    });

    test('several chosen pages move together, in their order', async ({ page }, info) => {
      test.skip(isMobile(info.project.name), 'A mouse and a keyboard');
      await flow(page, locale, async (frame, ui) => {
        await press(ui.cell(2));
        await ui.cell(4).click({ modifiers: ['ControlOrMeta'] });
        await carry(page, frame, 4, 7, async () => {
          await expect(frame.locator('.page-carried .page-count')).toHaveText('2');
        });
        await expect(ui.status).toHaveText(ui.t('pages.movedMany', { count: 2, position: 7 }));
        expect((await result(page, frame, ui)).pages).toEqual([1, 3, 5, 6, 7, 8, 2, 4]);
      });
    });

    test('Escape puts a carried page back', async ({ page }, info) => {
      test.skip(isMobile(info.project.name), 'A mouse and a keyboard');
      await flow(page, locale, async (frame, ui) => {
        await carry(page, frame, 1, 3, async () => {
          await page.keyboard.press('Escape');
        });
        await expect(at(frame, 1)).toHaveAccessibleName(
          ui.t('pages.pageAt', { page: 1, position: 1 }),
        );
        await expect(frame.locator('.page-carried')).toHaveCount(0);
      });
    });

    test('the buttons move, turn and delete the page, and keep one page', async ({ page }) => {
      await flow(page, locale, async (frame, ui) => {
        await press(ui.cell(3));
        await press(ui.button(ui.t('pages.earlier')));
        await expect(ui.status).toHaveText(ui.t('pages.moved', { page: 3, position: 2, total: 8 }));
        await press(ui.button(ui.t('pages.later')));
        await press(ui.button(ui.t('pages.later')));
        await expect(ui.status).toHaveText(ui.t('pages.moved', { page: 3, position: 4, total: 8 }));
        await press(ui.button(ui.t('pages.rotateRight')));
        await press(ui.cell(8));
        await press(ui.button(ui.t('pages.delete')));
        await expect(ui.status).toHaveText(ui.t('pages.marked', { page: 8 }));
        await expect(ui.cell(8)).toHaveAccessibleDescription(ui.t('pages.willGo'));
        expect(await result(page, frame, ui)).toEqual({
          pages: [1, 2, 4, 3, 5, 6, 7],
          turns: [0, 0, 0, 90, 0, 0, 0],
        });
      });
    });

    test('undo, redo and going back to the order of the file', async ({ page }) => {
      await flow(page, locale, async (frame, ui) => {
        await press(ui.cell(1));
        await press(ui.button(ui.t('pages.later')));
        await press(ui.button(ui.t('pages.rotateRight')));
        await press(ui.button(ui.t('pages.undo')));
        await expect(ui.status).toHaveText(ui.t('pages.undone'));
        await press(ui.button(ui.t('pages.undo')));
        await expect(at(frame, 1)).toHaveAccessibleName(
          ui.t('pages.pageAt', { page: 1, position: 1 }),
        );
        await press(ui.button(ui.t('pages.redo')));
        await expect(ui.status).toHaveText(ui.t('pages.redone'));
        await press(ui.button(ui.t('pages.reset')));
        await expect(ui.status).toHaveText(ui.t('pages.wasReset'));
        await press(ui.button(ui.t('pages.undo')));
        expect((await result(page, frame, ui)).pages).toEqual([2, 1, 3, 4, 5, 6, 7, 8]);
      });
    });

    test('works by keyboard alone @cross', async ({ page }) => {
      await flow(page, locale, async (frame, ui) => {
        await ui.focused.focus();
        await page.keyboard.press(`Alt+${forward}`);
        await page.keyboard.press(`Alt+${forward}`);
        await expect(ui.status).toHaveText(ui.t('pages.moved', { page: 1, position: 3, total: 8 }));
        await page.keyboard.press('r');
        await page.keyboard.press(forward);
        await page.keyboard.press('Delete');
        await expect(ui.status).toHaveText(ui.t('pages.marked', { page: 4 }));
        await page.keyboard.press('ControlOrMeta+z');
        await expect(ui.status).toHaveText(ui.t('pages.undone'));
        await page.keyboard.press('ControlOrMeta+Shift+z');
        // The larger picture opens and closes, and the focus comes back to the page.
        await page.keyboard.press('p');
        await expect(frame.getByRole('dialog')).toBeVisible();
        await expect(frame.getByRole('dialog').locator('canvas')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(frame.getByRole('dialog')).toHaveCount(0);
        await expect(ui.focused).toBeFocused();
        await ui.start.focus();
        await page.keyboard.press('Enter');
        const { bytes } = await download(page, resultLink(frame));
        const pdf = openPdf(bytes);
        expect(pageNumbers(pdf)).toEqual([2, 3, 1, 5, 6, 7, 8]);
        expect(rotations(pdf)).toEqual([0, 0, 90, 0, 0, 0, 0]);
      });
    });

    test('the keys act on the page with the focus, whichever was chosen before @cross', async ({
      page,
    }) => {
      await flow(page, locale, async (frame, ui) => {
        const goes = (number: number) =>
          expect(ui.cell(number)).toHaveAccessibleDescription(ui.t('pages.willGo'));
        const stays = (number: number) =>
          expect(ui.cell(number)).not.toHaveAccessibleDescription(ui.t('pages.willGo'));
        await press(ui.cell(2));
        // A screen reader puts the focus on a page without an arrow key or a click.
        await ui.cell(5).focus();
        await page.keyboard.press('Delete');
        await expect(ui.status).toHaveText(ui.t('pages.marked', { page: 5 }));
        await goes(5);
        await stays(2);
        await expect(ui.cell(5)).toBeFocused();
        await page.keyboard.press('ControlOrMeta+z');
        await expect(ui.status).toHaveText(ui.t('pages.undone'));
        await stays(5);
        await expect(ui.cell(5)).toBeFocused();
        // The arrow keys go on from there, and so do the buttons beside the pages.
        await page.keyboard.press(forward);
        await expect(ui.cell(6)).toBeFocused();
        await ui.cell(7).focus();
        await expect(
          frame.getByRole('group', { name: ui.t('pages.actionsFor', { page: 7 }) }),
        ).toBeVisible();
        // Several are chosen: all of them go from one of them, and from another page only that one.
        await ui.cell(3).focus();
        await page.keyboard.press('Space');
        await ui.cell(8).focus();
        await page.keyboard.press('Delete');
        await expect(ui.status).toHaveText(ui.t('pages.marked', { page: 8 }));
        await ui.cell(3).focus();
        await page.keyboard.press('Delete');
        await expect(ui.status).toHaveText(ui.t('pages.removed', { count: 2 }));
        await ui.start.focus();
        await page.keyboard.press('Enter');
        const { bytes } = await download(page, resultLink(frame));
        expect(pageNumbers(openPdf(bytes))).toEqual([1, 4, 5, 6, 7]);
      });
    });

    test('the focus goes with its page when a move is undone @cross', async ({ page }) => {
      await flow(page, locale, async (frame, ui) => {
        const columns = Number(await ui.grid.getAttribute('data-columns'));
        await ui.cell(1).focus();
        // To the next row, and back again.
        await page.keyboard.press('Alt+ArrowDown');
        await expect(ui.status).toHaveText(
          ui.t('pages.moved', { page: 1, position: columns + 1, total: 8 }),
        );
        await page.keyboard.press('ControlOrMeta+z');
        await expect(ui.status).toHaveText(ui.t('pages.undone'));
        await expect(ui.cell(1)).toBeFocused();
        await expect(at(frame, 1)).toBeFocused();
        await page.keyboard.press(forward);
        await expect(ui.cell(2)).toBeFocused();
      });
    });

    test('closing the larger view leaves the focus with whoever has moved on', async ({ page }) => {
      const { frame, ui } = await open(page, tool('reorder', locale), locale, 'reorder');
      await ui.focused.focus();
      await page.keyboard.press('p');
      const dialog = frame.getByRole('dialog');
      await expect(dialog).toBeVisible();
      // At once, before the tool hears that the view has closed.
      const file = frame.locator('input[type=file]');
      await file.evaluate((input: HTMLElement) => {
        document.querySelector('dialog')?.close();
        input.focus();
      });
      await expect(frame.locator('dialog')).toHaveCount(0);
      await expect(file).toBeFocused();
    });

    test('a finger held on a page picks it up, and taps choose pages @cross', async ({
      page,
    }, info) => {
      test.skip(!isMobile(info.project.name), 'A touch screen');
      await flow(page, locale, async (frame, ui) => {
        await frame.locator('.page-scroller').scrollIntoViewIfNeeded();
        const start = await at(frame, 1).boundingBox();
        const end = await at(frame, 3).boundingBox();
        if (start === null || end === null) throw new Error('The tiles are not in view');
        const cdp = await page.context().newCDPSession(page);
        const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
          cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
          });
        const x = start.x + start.width / 2;
        const y = start.y + start.height / 2;
        await touch('touchStart', x, y);
        // Held still until the page is picked up.
        await expect(frame.locator('.page-carried')).toBeVisible();
        const toX = end.x + end.width / 2;
        const toY = end.y + end.height / 2;
        for (let step = 1; step <= 8; step++) {
          await touch('touchMove', x + ((toX - x) * step) / 8, y + ((toY - y) * step) / 8);
        }
        await touch('touchEnd', toX, toY);
        await expect(ui.status).toHaveText(ui.t('pages.moved', { page: 1, position: 3, total: 8 }));
        await ui.cell(5).tap();
        await ui.cell(6).tap();
        await ui.button(ui.t('pages.earlier')).tap();
        await expect(ui.status).toHaveText(ui.t('pages.movedMany', { count: 2, position: 4 }));
        expect((await result(page, frame, ui)).pages).toEqual([2, 3, 1, 5, 6, 4, 7, 8]);
      });
    });
  });
}

test('the larger picture goes from page to page, and the size of the pages can change', async ({
  page,
}) => {
  await flow(page, 'en', async (frame, ui) => {
    const width = async () => (await ui.cell(1).boundingBox())?.width ?? 0;
    const before = await width();
    await press(ui.button(ui.t('pages.larger')));
    await expect.poll(width).toBeGreaterThan(before);
    await press(ui.button(ui.t('pages.enlarge', { number: 2 })));
    const dialog = frame.getByRole('dialog', {
      name: ui.t('pages.preview', { number: 2, count: 8 }),
    });
    await expect(dialog).toBeVisible();
    await press(dialog.getByRole('button', { name: ui.t('viewer.next') }));
    await expect(
      frame.getByRole('dialog', { name: ui.t('pages.preview', { number: 3, count: 8 }) }),
    ).toBeVisible();
    await press(frame.getByRole('button', { name: ui.t('viewer.close') }));
    await expect(frame.getByRole('dialog')).toHaveCount(0);
  });
});
