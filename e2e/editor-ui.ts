import { expect, type Frame, type Page } from '@playwright/test';
import { createSays, toolContent, type Locale } from '@pdf-tools/i18n';
import { longPress } from './fingers.ts';
import type { pdfFile } from './frame.ts';
import { act, organise, type Organiser } from './organise-ui.ts';
import { press } from './pages-ui.ts';

/** What the window of the editor has around the pages, with whatever the device has. See docs/tools/edit-pdf.md. */

const isPhone = async (frame: Frame) => (await frame.locator('.part-bottom-bar').count()) > 0;

/** One of the things behind "More" on a phone, by its id. */
export async function fromMore(frame: Frame, id: string): Promise<void> {
  await press(frame.locator('.part-bottom-bar [data-tool=more]'));
  await press(frame.locator(`[data-more=${id}]`));
}

export async function openSearch(frame: Frame): Promise<void> {
  if (await isPhone(frame)) await fromMore(frame, 'search');
  else await press(frame.locator('[data-reader=search]'));
  await expect(frame.getByRole('searchbox')).toBeFocused();
}

/** The list of all marks: beside the pages, or on a phone over them. */
export async function openComments(frame: Frame): Promise<void> {
  if (await isPhone(frame)) await fromMore(frame, 'comments');
  else await press(frame.locator('[data-reader=comments]'));
}

/** The contents: beside the pages, or on a phone over them. */
export async function openContents(frame: Frame): Promise<void> {
  if (await isPhone(frame)) await fromMore(frame, 'contents');
  else await press(frame.locator('[data-panel=side] [data-tab=contents]'));
}

/** So many pages further on, or back: with the buttons of the bar, or on a phone with the number of the page. */
export async function movePages(frame: Frame, by: number): Promise<void> {
  if (!(await isPhone(frame))) {
    const button = frame.locator(`[data-page=${by > 0 ? 'later' : 'earlier'}]`);
    for (let at = 0; at < Math.abs(by); at++) await press(button);
    return;
  }
  await press(frame.locator('[data-page=chip]'));
  const field = frame.locator('.page-go [data-page=field]');
  await field.fill(String(Number(await field.inputValue()) + by));
  await field.press('Enter');
}

/** One line of the zoom menu: "fit-page", "fit-width", "fit-reading" or a number. */
export async function zoomTo(frame: Frame, id: string): Promise<void> {
  await press(frame.locator('[data-zoom=menu]'));
  await press(frame.locator(`[role=menu] [data-item="${id}"]`));
}

/** Opens "Organise pages", chooses these pages by their places from 1, does one thing with them, and goes back. */
export async function withPages(
  ui: Organiser,
  places: readonly number[],
  name: string,
  times = 1,
): Promise<void> {
  await organise(ui);
  const [first = 1, ...others] = places;
  await press(ui.tile(first));
  for (const place of others) await ui.tile(place).click({ modifiers: ['ControlOrMeta'] });
  for (let time = 0; time < times; time++) await act(ui, name);
  await press(ui.act('done'));
  await expect(ui.view).toHaveCount(0);
}

/** Another file in the place of this one, with the question about what is not saved if there is any. */
export async function openOther(
  page: Page,
  frame: Frame,
  file: ReturnType<typeof pdfFile>,
  {
    isUnsaved = true,
    locale = 'en',
  }: { readonly isUnsaved?: boolean; readonly locale?: Locale } = {},
): Promise<void> {
  const says = createSays(locale, toolContent['edit-pdf']?.labels[locale].says);
  await press(frame.locator('.file-name'));
  const chooser = page.waitForEvent('filechooser');
  await press(frame.locator('[data-item=other]'));
  if (isUnsaved) await press(frame.getByRole('button', { name: says('leaveGo'), exact: true }));
  await (await chooser).setFiles([file]);
  await expect(frame.locator('.file-name')).toContainText(file.name.replace(/\.pdf$/, ''));
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible({ timeout: 30_000 });
}

export { longPress };
