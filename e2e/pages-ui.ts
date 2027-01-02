import { readFileSync } from 'node:fs';
import { expect, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { chooseFiles, openPages, openTool, pdfFile, press, toolPages, unfold } from './frame.ts';

export { press };
export { putOnPage } from './put-on-page.ts';

/** The tools that show the pages of a file, each in every locale. */
export const pageTools = toolPages.filter((page) => page.tool?.run.pages !== undefined);

export const openPdf = (bytes: Uint8Array): mupdf.PDFDocument => {
  const pdf = mupdf.Document.openDocument(new Uint8Array(bytes), 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
};
/** The number each page had in the generated file, which writes it on the page. */
export const pageNumbers = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, index) => {
    const text = pdf.loadPage(index).toStructuredText('').asText();
    return Number(/page (\d+) line/.exec(text)?.[1]);
  });
export const rotations = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, index) => {
    const rotate = pdf.findPage(index).get('Rotate');
    return rotate.isNumber() ? rotate.asNumber() : 0;
  });

/** A name that starts with this one, alone or followed by a comma. */
export const pageName = (name: string): RegExp =>
  new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:[,،]|$)`);

/** The controls of a page tool, by the names that people see or hear. */
export function controls(frame: Frame, locale: Locale, id: string) {
  const t = createTranslator(locale);
  const labels = toolContent[id]?.labels[locale];
  if (labels === undefined) throw new Error(`The tool "${id}" has no texts`);
  const button = (name: string) => frame.getByRole('button', { name, exact: true });
  return {
    grid: frame.getByRole('grid'),
    cells: frame.locator('.page-cell'),
    // Named "Page 3", or with more after a comma: "Page 3, in file 2" or "Page 3, at position 1".
    cell: (number: number) =>
      frame.getByRole('gridcell', { name: pageName(t('pages.page', { number })) }),
    focused: frame.locator('[role=gridcell][tabindex="0"]'),
    ranges: frame.getByRole('textbox', { name: t('pages.ranges'), exact: true }),
    button,
    option: (name: string) => frame.getByLabel(labels.options[name]?.label ?? '', { exact: true }),
    start: button(labels.start),
    change: button(t('result.change')),
    status: frame.getByRole('status'),
    labels,
    t,
  };
}

export async function open(
  page: Page,
  path: string,
  locale: Locale,
  id: string,
  file = pdfFile('report.pdf', 8),
) {
  const frame = await openTool(page, path);
  const ui = controls(frame, locale, id);
  await chooseFiles(frame, [file]);
  // Beside a page that is worked on, the grid is folded away.
  if (toolPages.some((one) => one.id === id && one.tool?.run.stage !== undefined))
    await unfold(frame);
  await openPages(frame);
  await expect(ui.cells.first()).toBeVisible();
  return { frame, ui };
}

export type SplitWay = 'cuts' | 'every' | 'pages' | 'size' | 'bookmarks' | 'pick';

/** How to split: buttons beside one another, and one list of them on a phone. */
export async function chooseWay(frame: Frame, way: SplitWay): Promise<void> {
  const list = frame.locator('select[data-ways]');
  const radio = frame.locator(`[data-way=${way}] input`);
  await expect(list.or(radio)).toBeVisible();
  if ((await list.count()) > 0) {
    await list.selectOption(way);
    await expect(list).toHaveValue(way);
  } else {
    await radio.check();
  }
}

/** On a phone the list of files opens over the page. Beside the pages it is there already. */
export async function showFiles(frame: Frame): Promise<void> {
  const line = frame.locator('[data-files]');
  if ((await line.count()) > 0) await press(line);
  await expect(frame.locator('.parts')).toBeVisible();
}
export async function hideFiles(frame: Frame): Promise<void> {
  const close = frame.locator('.files-sheet [data-close]');
  if ((await close.count()) > 0) await press(close);
  await expect(frame.locator('.files-sheet')).toHaveCount(0);
}

/** Does something in the list of files, wherever it stands. */
export async function inFiles(frame: Frame, act: () => Promise<void>): Promise<void> {
  await showFiles(frame);
  await act();
  await hideFiles(frame);
}

/** The place to cut after a page, by the name that people see or hear. */
export const cutAfter = (ui: Ui, page: number): Locator => ui.button(ui.t('parts.cut', { page }));

/** The same for a checkbox or radio button, which has to be marked afterwards. */
export async function tick(control: Locator): Promise<void> {
  await press(control);
  await expect(control).toBeChecked();
}

export async function download(page: Page, link: Locator) {
  const event = page.waitForEvent('download');
  // The results have just made the frame grow, see "press".
  await press(link);
  const done = await event;
  return { name: done.suggestedFilename(), bytes: readFileSync(await done.path()) };
}

export type Ui = ReturnType<typeof controls>;

/** Drags a page by mouse, or by its handle with a finger on a touch screen. */
export async function dragPage(page: Page, ui: Ui, from: number, to: number) {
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
  // Only the handle drags; the rest scrolls.
  await swipe(page, { x: start.x + start.width / 2, y: start.y + start.height / 2 }, end);
}

interface Spot {
  readonly x: number;
  readonly y: number;
}

/** A real finger, through the browser's own touch input. Chromium only. */
export async function swipe(page: Page, from: Spot, to: Spot) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', { x, y }: Spot) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
  await touch('touchStart', from);
  for (let step = 1; step <= 8; step++) {
    const part = step / 8;
    await touch('touchMove', {
      x: from.x + (to.x - from.x) * part,
      y: from.y + (to.y - from.y) * part,
    });
  }
  await touch('touchEnd', to);
}

/** Moves a finger or the mouse from one place to another, whichever this device has. */
export async function pull(page: Page, from: Spot, to: Spot) {
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) {
    await swipe(page, from, to);
    return;
  }
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

/** What can be done with the chosen one. On a phone most of it is behind the last button of the bar. */
export async function act(frame: Frame, name: string): Promise<void> {
  const bar = frame.locator('.part-floating-bar');
  await expect(bar).toBeVisible();
  const own = bar.locator(`[data-action=${name}]`);
  if ((await own.count()) > 0) {
    await press(own);
    return;
  }
  await press(bar.locator('[data-fold-more] button'));
  await press(frame.locator(`[role=menu] [data-item=${name}]`));
}

export const tool = (id: string, locale: Locale = 'en') => {
  const page = pageTools.find((candidate) => candidate.id === id && candidate.locale === locale);
  if (page === undefined) throw new Error(`No page for ${id}`);
  return page.path;
};
