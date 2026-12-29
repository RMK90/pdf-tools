import { expect, type Frame, type Page } from '@playwright/test';
import { createSays, createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import { filePdf, scanPicture, scans, type Scan } from '../fixtures/scans.ts';
import { openTool } from './frame.ts';
import { pages } from './site.ts';

/** The tool that reads scans, for its tests, see docs/tools/ocr.md. It starts by itself. */
export const ID = 'ocr';
/** Reading takes a moment, and longer beside other tests. */
export const READ = { timeout: 90_000 };

export const scan = (name: string): Scan => {
  const found = scans.find((one) => one.name === name);
  if (found === undefined) throw new Error(`There is no scan "${name}"`);
  return found;
};

const buffer = async (file: Blob) => Buffer.from(await file.arrayBuffer());

export const scanFile = async (parts: readonly (Scan | Blob)[], name = 'scan.pdf') => ({
  name,
  mimeType: 'application/pdf',
  buffer: await buffer(await filePdf(parts)),
});

export const scanPhoto = async (name: string, of: string) => ({
  name,
  mimeType: 'image/jpeg',
  buffer: await buffer(await scanPicture(scan(of))),
});

export function controls(frame: Frame, locale: Locale) {
  const labels = toolContent[ID]?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  return {
    t: createTranslator(locale),
    says: createSays(locale, labels.says),
    file: frame.locator('input[type=file]'),
    language: frame.locator('.scan-languages'),
    second: frame.locator('[data-select=second-language]'),
    waiting: frame.locator('.scan-waiting'),
    retry: frame.locator('[data-action=retry]'),
    stop: frame.locator('[data-action=stop]'),
    text: frame.locator('.text-preview'),
    saved: frame.locator('[data-action=save-text]'),
    answer: frame.locator('[data-answer=scan]'),
    done: frame.getByRole('heading', { name: labels.done }),
    /** What is said about some of the pages. */
    pages: (name: string) => frame.locator(`[data-pages=${name}]`),
  };
}

export async function open(page: Page, locale: Locale = 'en') {
  const path = pages.find((one) => one.id === ID && one.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
}

/** Until the language of the page has come. */
export const loaded = (frame: Frame) =>
  expect(frame.locator('.scan-languages')).toHaveAttribute('data-language', 'ready', READ);
