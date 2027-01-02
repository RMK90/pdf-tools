import { expect, type Frame, type Page } from '@playwright/test';
import { homeWords, type Locale } from '@pdf-tools/i18n';
import { toolOrigin } from './frame.ts';
import { pages } from './site.ts';

/** The card "Open a file" of the home page (docs/tools/open-file.md). */

export const homes = pages.filter(({ id }) => id === 'home');
export const homePath = (locale: Locale) => `/${locale}/`;

/** Opens the home page, and waits until the card takes files and has loaded all that it needs. */
export async function openCard(page: Page, locale: Locale = 'en'): Promise<Frame> {
  await page.goto(homePath(locale));
  return cardOf(page);
}

export async function cardOf(page: Page): Promise<Frame> {
  await expect(page.locator('[data-open-card]')).toHaveAttribute('data-frame', 'ready');
  const frame = page.frames().find((candidate) => candidate.url().startsWith(toolOrigin));
  if (frame === undefined) throw new Error('The card did not load');
  await expect(frame.locator('input[type=file]')).toBeAttached();
  return frame;
}

/** Reaches for the card as people do before they choose a file. */
export async function reachFor(page: Page, frame: Frame): Promise<void> {
  await frame.locator('label.button').first().hover();
  await expect(frame.locator('#tool')).toHaveAttribute('data-warm', '', { timeout: 30_000 });
  // The page of the editor, with its styles.
  await page.waitForLoadState('networkidle');
}

export const wordsOf = (locale: Locale) => homeWords[locale];

interface Given {
  readonly name: string;
  readonly mimeType: string;
  readonly buffer: Buffer;
}

/** Files as somebody lets them go or pastes them, for browsers that cannot be driven to do it. */
export async function give(
  frame: Frame,
  type: 'drop' | 'paste' | 'dragover',
  files: readonly Given[],
  { size, isFolder = false }: { readonly size?: number; readonly isFolder?: boolean } = {},
): Promise<void> {
  const plain = files.map(({ name, mimeType, buffer }) => ({
    name,
    mimeType,
    bytes: buffer.toString('base64'),
  }));
  await frame.evaluate(
    ([kind, given, bytes, folder]) => {
      const transfer = new DataTransfer();
      for (const { name, mimeType, bytes: content } of given) {
        const array = Uint8Array.from(atob(content), (one) => one.charCodeAt(0));
        transfer.items.add(new File([array], name, { type: mimeType }));
      }
      if (bytes !== null) {
        const all = [...transfer.files];
        for (const file of all) Object.defineProperty(file, 'size', { value: bytes });
        Object.defineProperty(transfer, 'files', { value: all });
      }
      if (folder)
        Object.defineProperty(transfer, 'items', {
          value: [{ webkitGetAsEntry: () => ({ isDirectory: true }) }],
        });
      const options = { bubbles: true, cancelable: true };
      const event =
        kind === 'paste'
          ? Object.defineProperty(new ClipboardEvent(kind, options), 'clipboardData', {
              value: transfer,
            })
          : Object.defineProperty(new DragEvent(kind, options), 'dataTransfer', {
              value: transfer,
            });
      document.body.dispatchEvent(event);
    },
    [type, plain, size ?? null, isFolder] as const,
  );
}

/** What the page around the card saw: every event that can carry a file, and every message. */
export async function watchShell(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (window !== window.top) return;
    const seen = { files: [] as string[], types: [] as string[], messages: [] as unknown[] };
    Object.assign(window, { seen });
    for (const type of ['dragenter', 'dragover', 'dragleave', 'drop', 'paste', 'change', 'input'])
      addEventListener(
        type,
        (event) => {
          seen.types.push(type);
          const { target } = event;
          const transfer =
            event instanceof DragEvent
              ? event.dataTransfer
              : event instanceof ClipboardEvent
                ? event.clipboardData
                : target instanceof HTMLInputElement
                  ? target
                  : null;
          if (transfer === null) return;
          for (const { name } of transfer.files ?? []) seen.files.push(`${type}: ${name}`);
          if (!('items' in transfer)) return;
          for (const item of transfer.items)
            if (item.getAsFile() !== null) seen.files.push(`${type}: an item`);
        },
        true,
      );
    addEventListener('message', ({ data }) => seen.messages.push(data));
  });
}

export const seenByShell = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { seen: { files: string[]; types: string[]; messages: unknown[] } })
        .seen,
  );
