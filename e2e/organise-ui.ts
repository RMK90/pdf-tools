import { expect, type Frame, type Locator, type Page } from '@playwright/test';
import { createSays, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import { chooseFiles, openTool, pdfFile } from './frame.ts';
import { controls, press, swipe, tool } from './pages-ui.ts';

/** "Organise pages" of the editor and the panels beside the page, see docs/tools/edit-pdf-pages.md. */
export const EDITOR = 'edit-pdf';
export const WORK = { timeout: 30_000 };

export function organiser(frame: Frame, locale: Locale) {
  const ui = controls(frame, locale, EDITOR);
  const view = frame.locator('[data-organise]');
  const tiles = view.locator('.tile');
  return {
    ...ui,
    says: createSays(locale, ui.labels.says),
    frame,
    view,
    tiles,
    /** The page that stands at a place now, from 1. */
    tile: (place: number) => view.locator(`.tile[data-position="${String(place - 1)}"]`),
    chosen: view.locator('.tile[aria-selected=true]'),
    gap: view.locator('.tile-gap'),
    act: (name: string) => frame.locator(`[data-action="${name}"]`),
    counted: view.locator('[data-action=choose]'),
    /** Of this view: the one of the editor is another. */
    picker: view.locator('input[type=file]'),
    password: view.locator('input[type=password]'),
    alert: view.locator('.add-notes [role=alert]'),
  };
}
export type Organiser = ReturnType<typeof organiser>;

/** Opens a file in the editor, and waits for its first page. */
export async function openEditor(
  page: Page,
  locale: Locale = 'en',
  file = pdfFile('report.pdf', 4),
): Promise<Organiser> {
  const frame = await openTool(page, tool(EDITOR, locale));
  await chooseFiles(frame, [file]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return organiser(frame, locale);
}

export async function organise(ui: Organiser): Promise<void> {
  await press(ui.act('organise'));
  await expect(ui.tiles.first()).toBeVisible();
}

export async function openOrganiser(...wish: Parameters<typeof openEditor>): Promise<Organiser> {
  const ui = await openEditor(...wish);
  await organise(ui);
  return ui;
}

/** One of the actions, in the bar or behind "More". */
export async function act(ui: Organiser, name: string): Promise<void> {
  const button = ui.act(name);
  if ((await button.count()) > 0) {
    await press(button);
    return;
  }
  await press(ui.act('more'));
  await press(ui.frame.locator(`[data-item="${name}"]`));
}

/** What the pages are, by their numbers in the document, in the order in which they stand. */
export const orderOf = (ui: Organiser): Promise<number[]> =>
  ui.tiles.evaluateAll((tiles) =>
    tiles
      .toSorted((one, other) => Number(one.dataset['position']) - Number(other.dataset['position']))
      .map((tile) => Number(tile.dataset['page'])),
  );

export const hasFinger = (ui: Organiser): Promise<boolean> =>
  ui.frame.evaluate(() => matchMedia('(pointer: coarse)').matches);

export const middleOf = async (of: Locator) => {
  const box = await of.boundingBox();
  if (box === null) throw new Error('Not visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, ...{ width: box.width } };
};

/** Carries the page at one place into the gap before or after another one, and looks at the gap before letting go. */
export async function carry(
  page: Page,
  ui: Organiser,
  { from, to, side }: { from: number; to: number; side: 'before' | 'after' },
  before?: () => Promise<void>,
): Promise<void> {
  const [start, target] = [await middleOf(ui.tile(from)), await middleOf(ui.tile(to))];
  const isRtl = await ui.view.evaluate((view) => getComputedStyle(view).direction === 'rtl');
  const onwards = (side === 'after' ? 1 : -1) * (isRtl ? -1 : 1);
  const end = { x: target.x + onwards * target.width * 0.4, y: target.y };
  if (await hasFinger(ui)) {
    await holdAndPull(page, start, end);
    return;
  }
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 8 });
  await expect(ui.gap).toBeVisible();
  await before?.();
  await page.mouse.up();
}

/** A finger that rests first, and then pulls. Chromium only. */
export async function holdAndPull(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
  await touch('touchStart', from.x, from.y);
  await page.waitForTimeout(600);
  for (let step = 1; step <= 8; step++) {
    await touch(
      'touchMove',
      from.x + ((to.x - from.x) * step) / 8,
      from.y + ((to.y - from.y) * step) / 8,
    );
  }
  await touch('touchEnd', to.x, to.y);
}

export const textsOf = (pdf: mupdf.PDFDocument): string[] =>
  Array.from({ length: pdf.countPages() }, (_, page) =>
    pdf.loadPage(page).toStructuredText('').asText().replaceAll(/\s+/g, ' ').trim(),
  );

export { press, swipe };
