import { expect, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@pdf-tools/i18n';
import { photoJpeg } from '../fixtures/pictures.ts';
import { readerPdf } from '../fixtures/reader.ts';
import type { Spot } from './fingers.ts';
import { chooseFiles, openTool, pdfFile, press, useTool } from './frame.ts';
import { pages } from './site.ts';

/** For the tests of everything that can lie on a page of the editor. */
export const WORK = { timeout: 30_000 };
export const WIDE = { width: 1440, height: 900 };
export const PHONE = { width: 390, height: 844 };

export const KINDS = ['signature', 'text', 'image', 'stamp', 'code'] as const;
export type Kind = (typeof KINDS)[number];
/** A photo and a code have no colour of their own to change. */
export const HAS_COLOUR: readonly Kind[] = ['signature', 'text', 'stamp'];
export type Way = 'mouse' | 'finger' | 'keyboard';

export function editor(page: Page, frame: Frame) {
  const bar = frame.locator('.part-floating-bar');
  return {
    page,
    frame,
    bar,
    view: frame.locator('.stage-scroller'),
    sheet: frame.locator('.stage'),
    placed: frame.locator('.stage [data-placed]'),
    chosen: frame.locator('.stage .placed-frame'),
    corner: frame.locator('.placed-handle[data-handle=bottom-right]'),
    undo: frame.locator('[data-history=undo]').first(),
    redo: frame.locator('[data-history=redo]').first(),
  };
}
export type Ui = ReturnType<typeof editor>;

export async function open(
  page: Page,
  file = pdfFile('report.pdf', 2),
  locale: Locale = 'en',
): Promise<Ui> {
  // In every language of the site, also in those that the other tests leave out.
  const path = pages.find((one) => one.id === 'edit-pdf' && one.locale === locale)?.path;
  const frame = await openTool(page, path);
  await chooseFiles(frame, [file]);
  const ui = editor(page, frame);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return ui;
}
export const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};
export const middleOf = async (locator: Locator): Promise<Spot> => {
  const { x, y, width, height } = await boxOf(locator);
  return { x: x + width / 2, y: y + height / 2 };
};
/** With the keyboard alone, or as this way presses. */
export const use = async (way: Way, control: Locator) => {
  if (way !== 'keyboard') {
    await press(control);
    return;
  }
  await control.focus();
  await control.press('Enter');
};

/** Places one, as somebody does who has never been here. */
export async function place(ui: Ui, kind: Kind, way: Way, locale: Locale = 'en') {
  const t = createTranslator(locale);
  const { frame, page } = ui;
  const own = {
    signature: 'sign',
    text: 'text',
    image: 'image',
    stamp: 'stamp',
    code: 'qr',
  } as const;
  if (way === 'keyboard') {
    await frame.locator(`[data-tool=${own[kind]}]`).focus();
    await page.keyboard.press('Enter');
  } else await useTool(frame, own[kind]);
  if (kind === 'signature') {
    const typed = frame.getByRole('radio', { name: t('sign.type'), exact: true });
    await typed.focus();
    await page.keyboard.press('Space');
    await frame.getByLabel(t('sign.name'), { exact: true }).fill('Ann Example');
    await use(way, frame.locator('[data-action=add-name]'));
  } else if (kind === 'text') {
    if (way === 'keyboard') await ui.view.press('Enter');
    else {
      const sheet = await boxOf(ui.sheet);
      const at = { x: sheet.x + sheet.width * 0.3, y: sheet.y + sheet.height * 0.4 };
      if (way === 'mouse') await page.mouse.click(at.x, at.y);
      else await page.touchscreen.tap(at.x, at.y);
    }
    await expect(frame.locator('.stage textarea')).toBeFocused();
    await page.keyboard.type('Ann Example');
    await page.keyboard.press('Escape');
  } else if (kind === 'image') {
    const buffer = Buffer.from(photoJpeg({ size: [600, 400] }));
    await frame
      .locator('[data-sheet] input[type=file]')
      .first()
      .setInputFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer });
  } else if (kind === 'stamp') await use(way, frame.locator('[data-stamp=Approved]'));
  else {
    await frame.locator('[data-sheet=code] input').fill('example.com');
    await use(way, frame.locator('[data-action=add-code]'));
  }
  await expect(ui.placed).toHaveCount(1, WORK);
  await expect(ui.chosen).toHaveCount(1);
  await expect(frame.locator('[data-sheet]')).toHaveCount(0);
}

/** Of the bar beside the thing, or behind its "More". */
export async function act(ui: Ui, way: Way, name: string, locale: Locale = 'en') {
  const t = createTranslator(locale);
  const own = ui.bar.locator(`[data-action=${name}]`);
  if ((await own.count()) > 0) {
    await use(way, own);
    return;
  }
  await use(way, ui.bar.getByRole('button', { name: t('thing.more'), exact: true }));
  await use(way, ui.frame.locator(`[role=menu] [data-item=${name}]`));
}

export async function choose(ui: Ui, way: Way) {
  if ((await ui.chosen.count()) > 0) return;
  const at = await middleOf(ui.placed.first());
  if (way === 'mouse') await ui.page.mouse.click(at.x, at.y);
  else if (way === 'finger') await ui.page.touchscreen.tap(at.x, at.y);
  else await ui.placed.first().focus();
  await expect(ui.chosen).toHaveCount(1);
}

/** Two pages in English and two in Arabic. */
export const book = {
  name: 'book.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(readerPdf()),
};
export const wordsOn = (ui: Ui) => ui.frame.locator('.stage-page[data-number="0"] [data-word]');
export const wordBar = (ui: Ui) => ui.frame.locator('.word-bar-room .part-floating-bar');
