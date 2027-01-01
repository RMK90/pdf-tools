import { expect, type Frame, type Page } from '@playwright/test';
import { createSays, createTranslator, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import { linesPdf } from '../fixtures/letters-invoices.ts';
import { chooseFiles, openTool, resultLink } from './frame.ts';
import { controls, download, openPdf, press, tool } from './pages-ui.ts';

/** Helpers for tests of lines that are in the file already, see docs/tools/edit-pdf-line.md. */

const ID = 'edit-pdf';
export const WORK = { timeout: 30_000 };
export const WIDE = { width: 1280, height: 900 };
export const PHONE = { width: 390, height: 844 };

export function editor(frame: Frame, locale: Locale) {
  const ui = controls(frame, locale, ID);
  const t = createTranslator(locale);
  const says = createSays(locale, ui.labels.says);
  return {
    ...ui,
    frame,
    says,
    /** A line by what it says now. */
    line: (text: string) =>
      frame.getByRole('group', { name: says('lines') }).getByRole('button', {
        name: text,
        exact: true,
      }),
    field: frame.getByRole('textbox', { name: says('lineField') }),
    marked: frame.locator('.line-marks > mark'),
    pictures: frame.locator('[data-line-picture]'),
    problem: frame.locator('.stage-box [role=alert]'),
    note: frame.locator('.editor-note'),
    done: frame.locator('[data-line-action=done]'),
    keep: frame.locator('[data-line-action=keep]'),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    placed: frame.locator('[data-placed]'),
    layer: frame.locator('.placed-layer'),
    stage: frame.locator('.stage-scroller'),
    strip: frame.locator('.editor-strip'),
    later: frame.locator('[data-page=later]'),
    undo: frame.getByRole('button', { name: t('pages.undo'), exact: true }),
    redo: frame.getByRole('button', { name: t('pages.redo'), exact: true }),
  };
}
export type Editor = ReturnType<typeof editor>;

export const letter = () => ({
  name: 'letter.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(linesPdf()),
});

export async function open(page: Page, locale: Locale = 'en', file = letter()) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = editor(frame, locale);
  await chooseFiles(frame, [file]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return { frame, ui };
}

export const isTouch = (frame: Frame) =>
  frame.evaluate(() => matchMedia('(pointer: coarse)').matches);
/** What stands above the page while a line can be chosen. */
export const howTo = async ({ frame, says }: Editor) =>
  says((await isTouch(frame)) ? 'lineHowTap' : 'lineHow');
/** With whatever the device has. A finger goes through the lines, so that it can select what is below. */
export async function pressLine(ui: Editor, text: string) {
  const line = ui.line(text).first();
  if (!(await isTouch(ui.frame))) {
    // One that cannot be changed is there and says why, so it only calls itself disabled.
    await line.click({ force: (await line.getAttribute('aria-disabled')) === 'true' });
    return;
  }
  await line.scrollIntoViewIfNeeded();
  const box = await line.boundingBox();
  if (box === null) throw new Error('Not visible');
  await ui.frame.page().touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
/** Opens a line and types something else in its place. */
export async function type(ui: Editor, from: string, to: string) {
  await pressLine(ui, from);
  await expect(ui.field).toBeFocused();
  await expect(ui.field).toHaveValue(from);
  await ui.field.fill(to);
}
/** The same, until the page shows it. */
export async function change(ui: Editor, from: string, to: string) {
  await type(ui, from, to);
  await ui.field.press('Enter');
  await expect(ui.field).toHaveCount(0);
  await expect(ui.line(to)).toBeVisible();
}

export async function goTo(frame: Frame, ui: Editor, page: number) {
  for (let at = 0; at < page; at++) await press(ui.later);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible();
}

export async function saved(page: Page, frame: Frame, ui: Editor) {
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  return openPdf((await download(page, resultLink(frame))).bytes);
}
export const textOf = (pdf: mupdf.PDFDocument, page: number) =>
  pdf.loadPage(page).toStructuredText('').asText();
