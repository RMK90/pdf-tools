import { readFileSync } from 'node:fs';
import { expect, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, locales, toolContent, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { FIELDS, photoJpeg } from '../fixtures/pictures.ts';
import { openTool } from './frame.ts';
import { press } from './pages-ui.ts';
import { pages } from './site.ts';

/** Helpers for the tests of tools that take pictures (docs/tools/images.md). */
export const pathOf = (id: string, locale: Locale = 'en') => {
  const found = pages.find((page) => page.id === id && page.locale === locale);
  if (found === undefined) throw new Error(`No page for ${id}`);
  return found.path;
};
export const both = Object.keys(locales) as Locale[];
/** Encoding a photograph many times takes a while on a slow computer. */
export const WORK = { timeout: 30_000 };

export const picture = (name: string, bytes: Uint8Array, mimeType = '') => ({
  name,
  mimeType,
  buffer: Buffer.from(bytes),
});
export const photo = () =>
  picture('photo.jpg', photoJpeg({ orientation: 6, place: 'SECRET-PLACE' }), 'image/jpeg');

export function controls(frame: Frame, locale: Locale, id: string) {
  const labels = toolContent[id]?.labels[locale];
  if (labels === undefined) throw new Error(`The tool "${id}" has no texts`);
  const label = (option: string) => labels.options[option]?.label ?? '';
  return {
    t: createTranslator(locale),
    start: frame.locator('[data-action=start]'),
    choice: (option: string, value: string) =>
      frame
        .getByRole('group', { name: label(option), exact: true })
        .getByRole('radio', { name: labels.options[option]?.choices?.[value] ?? '', exact: true }),
    number: (option: string) => frame.getByRole('spinbutton', { name: label(option) }),
    report: frame.locator('.size-text'),
    rows: frame.locator('[data-file]'),
  };
}

export async function open(page: Page, id: string, locale: Locale = 'en') {
  const frame = await openTool(page, pathOf(id, locale));
  return { frame, ui: controls(frame, locale, id.split('/')[0] ?? id) };
}

/** Stands in until the page is opened, which "expectNoNetwork" has to see. */
export const notOpenYet = (page: Page, locale: Locale, id: string) => ({
  frame: page.mainFrame(),
  ui: controls(page.mainFrame(), locale, id.split('/')[0] ?? id),
});

export async function result(page: Page, link: Locator) {
  await expect(link).toBeVisible(WORK);
  const event = page.waitForEvent('download');
  await press(link);
  const done = await event;
  return { name: done.suggestedFilename(), bytes: readFileSync(await done.path()) };
}

type Pixels = Pick<mupdf.Pixmap, 'getWidth' | 'getHeight' | 'getStride' | 'getPixels'>;

/** Red, green, blue at a place of a picture, from 0 to 1. */
export function colourAt(pixmap: Pixels, x: number, y: number): number[] {
  const samples = pixmap.getStride() / pixmap.getWidth();
  const column = Math.floor(x * pixmap.getWidth()) * samples;
  const from = Math.floor(y * pixmap.getHeight()) * pixmap.getStride() + column;
  return [...pixmap.getPixels().slice(from, from + 3)];
}

export function expectNear(
  found: readonly number[],
  wanted: readonly number[],
  what: string,
  tolerance = 16,
) {
  const isNear = found.every((value, at) => Math.abs(value - (wanted[at] ?? 0)) <= tolerance);
  expect(isNear, `${what}: ${found.join()} instead of ${wanted.join()}`).toBe(true);
}

export function expectUpright(pixmap: Pixels, what: string, tolerance?: number) {
  expectNear(colourAt(pixmap, 0.2, 0.2), FIELDS.topLeft, `${what}, top left`, tolerance);
  expectNear(colourAt(pixmap, 0.8, 0.2), FIELDS.topRight, `${what}, top right`, tolerance);
  expectNear(colourAt(pixmap, 0.2, 0.8), FIELDS.bottomLeft, `${what}, bottom left`, tolerance);
  expectNear(colourAt(pixmap, 0.8, 0.8), FIELDS.bottomRight, `${what}, bottom right`, tolerance);
}

export const drawn = (pdf: mupdf.PDFDocument, index: number) =>
  pdf.loadPage(index).toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB, false);
export const decoded = (bytes: Uint8Array) => new mupdf.Image(new Uint8Array(bytes)).toPixmap();
export const sizeOf = (bytes: Uint8Array) => {
  const image = new mupdf.Image(new Uint8Array(bytes));
  return [image.getWidth(), image.getHeight()];
};
