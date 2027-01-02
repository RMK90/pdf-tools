import { mkdirSync, writeFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import { iconOf } from '@pdf-tools/tools';
import { openChoices, openVariants, type OpenKind } from '@pdf-tools/tools/open-file';
import { photoJpeg } from '../fixtures/pictures.ts';
import { formatBytes } from '../packages/ui/src/format.ts';
import { fixtureFile, pdfFile, toolOrigin, toolPages } from './frame.ts';
import { fingersOn, spotOn } from './fingers.ts';
import { expectNoNetwork } from './no-network.ts';
import {
  cardOf,
  give,
  homes,
  openCard,
  reachFor,
  seenByShell,
  watchShell,
  wordsOf,
} from './open-file-ui.ts';
import { press } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** The card "Open a file" of the home page (docs/tools/open-file.md). */

const named = (name: string, mimeType: string, bytes: Uint8Array | string) => ({
  name,
  mimeType,
  buffer: Buffer.from(bytes),
});
const photo = (name = 'photo.jpg') => named(name, 'image/jpeg', photoJpeg({ size: [64, 48] }));
const song = named('song.mp3', 'audio/mpeg', 'not really');

const kinds: Readonly<Record<OpenKind, readonly ReturnType<typeof named>[]>> = {
  scan: [fixtureFile('scanned')],
  image: [photo()],
  images: [photo('a.jpg'), photo('b.jpg')],
  pdfs: [pdfFile('a.pdf', 1), pdfFile('b.pdf', 2)],
  archive: [named('all.zip', 'application/zip', 'PK')],
  damaged: [named('broken.pdf', 'application/pdf', '%PDF-1.7 and nothing else')],
  other: [song],
};

const choose = (frame: Frame, files: readonly ReturnType<typeof named>[]) =>
  frame
    .locator('input[type=file]')
    .first()
    .setInputFiles([...files]);

/** The name that the card gives a tool, or a page of one. */
const nameOf = (id: string, locale: Locale) => {
  if (id === 'id-photo') return wordsOf(locale).idPhoto;
  return toolContent[openVariants[id]?.tool ?? id]?.name[locale] ?? 'missing';
};
const names = (frame: Frame) => frame.locator('.open-choices li strong');
const isAt = (page: Page, id: string, locale: Locale = 'en') =>
  expect(page.locator('h1')).toHaveText(
    toolPages.find((one) => one.id === id && one.locale === locale)
      ? (toolContent[id]?.page[locale].h1 ?? '-')
      : '-',
  );

test('a PDF with text opens in the editor at once, and nothing is asked for @cross', async ({
  page,
}) => {
  await watchShell(page);
  let frame = page.mainFrame();
  await expectNoNetwork(page, {
    async load() {
      frame = await openCard(page);
      await reachFor(page, frame);
    },
    async operate() {
      await choose(frame, [pdfFile('report.pdf', 3)]);
      await isAt(page, 'edit-pdf');
      await expect(frame.locator('.save-place')).toBeVisible();
      await expect(frame.locator('.stage').first()).toBeVisible({ timeout: 15_000 });
      // One of them is always there, and empty until something has to be said.
      await expect(frame.locator('[role=alert]:not(:empty)')).toHaveCount(0);
    },
  });
  const { files, messages } = await seenByShell(page);
  expect(files).toEqual([]);
  // That the card is there, and then only which tool it is. A frame whose size has changed gives the window back, with
  // a file or without one.
  const others = messages.filter((one) => (one as { type?: string }).type !== 'release');
  expect(others.slice(0, 2)).toEqual([
    { type: 'status', status: 'idle' },
    { type: 'open', tool: 'edit-pdf' },
  ]);
  expect(JSON.stringify(messages)).not.toContain('report');
});

for (const locale of toolLocales) {
  const t = createTranslator(locale);
  const { open: words, card } = wordsOf(locale);

  test(`${locale}: every other file has its choices, the best first`, async ({ page }) => {
    await watchShell(page);
    const frame = await openCard(page, locale);
    await expect(frame.locator('h1')).toHaveText(card.title);
    const box = page.locator('[data-open-card] iframe');
    const size = await box.boundingBox();
    for (const [kind, files] of Object.entries(kinds)) {
      await choose(frame, files);
      const expected = openChoices[kind as OpenKind].map((id) => nameOf(id, locale));
      await expect(names(frame), kind).toHaveText(expected);
      await expect(frame.locator('.open-first button'), kind).toBeFocused();
      await expect(frame.locator('.open-file')).toContainText(
        files.length === 1 ? (files[0]?.name ?? '-') : new RegExp(String(files.length)),
      );
      // The page around it can read its size, so that is the same for every file.
      expect(await box.boundingBox(), kind).toEqual(size);
    }
    await expect(frame.locator('.open-sentence')).toHaveText(words.unknown as string);
    await choose(frame, [pdfFile('a.pdf', 1), song]);
    await expect(frame.locator('.open-sentence')).toHaveText(words.mixed as string);
    await expect(names(frame)).toHaveText([nameOf('zip', locale)]);
    const { files, messages } = await seenByShell(page);
    expect(files).toEqual([]);
    expect(messages.filter((one) => (one as { type?: string }).type !== 'release')).toEqual([
      { type: 'status', status: 'idle' },
    ]);
  });

  test(`${locale}: what cannot be opened says why, and takes the next file`, async ({ page }) => {
    const frame = await openCard(page, locale);
    const says = frame.locator('.open-problem');
    await choose(frame, [named('empty.pdf', 'application/pdf', '')]);
    await expect(says).toHaveText(words.empty as string);
    await give(frame, 'drop', [photo()], { isFolder: true });
    await expect(says).toHaveText(words.folder as string);
    await give(frame, 'drop', [pdfFile('huge.pdf', 1)], { size: 500_000_001 });
    const limit = formatBytes(locale, 500_000_000);
    await expect(says).toHaveText((words.tooLarge as string).replace('{limit}', limit));
    await expect(frame.getByText(t('files.hintOne'))).toBeVisible();
    await choose(frame, [photo()]);
    await expect(names(frame).first()).toHaveText(nameOf('compress-image', locale));
  });
}

test('a file goes on into the tool that was chosen, without being chosen again', async ({
  page,
}) => {
  const frame = await openCard(page);
  await choose(frame, kinds.images);
  await press(frame.locator('.open-first button'));
  await isAt(page, 'images-to-pdf');
  await expect(frame.locator('[data-file=ready] [data-name]')).toHaveText(['a.jpg', 'b.jpg']);
  // Back is the home page, whose card is empty again.
  await page.goBack();
  await expect(page.locator('[data-open-card]')).toBeVisible();
  const again = await cardOf(page);
  await expect(again.locator('.open-zone')).toBeVisible();
});

test('from the editor Back closes the file, and Back again is the home page @cross', async ({
  page,
}) => {
  const frame = await openCard(page);
  await choose(frame, [pdfFile('report.pdf', 3)]);
  await isAt(page, 'edit-pdf');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-window', '');
  await expect(frame.locator('.stage').first()).toBeVisible({ timeout: 15_000 });
  const back = () =>
    page.evaluate(() => {
      history.back();
    });
  await back();
  await expect(root).not.toHaveAttribute('data-window');
  await expect(frame.locator('.stage')).toHaveCount(0);
  await isAt(page, 'edit-pdf');
  await expect(page.locator('h1')).toBeVisible();
  await back();
  const again = await cardOf(page);
  await expect(again.locator('.open-zone')).toBeVisible();
  await expect(page).toHaveURL(/\/en\/$/);
});

test('a tool that loads a language first opens without the file, and the card says so', async ({
  page,
}) => {
  const frame = await openCard(page);
  await choose(frame, kinds.scan);
  const both = `${nameOf('ocr', 'en')} and ${nameOf('pdf-to-word', 'en')}`;
  await expect(frame.locator('.open-sentence')).toHaveText(
    (wordsOf('en').open.again as string).replace('{tools}', both),
  );
  await press(frame.locator('.open-first button'));
  await isAt(page, 'ocr');
  await expect(frame.locator('[data-file]')).toHaveCount(0);
});

test('a passport photo opens the page for ID photos', async ({ page }) => {
  const frame = await openCard(page);
  await choose(frame, kinds.image);
  const button = frame.getByRole('button', { name: nameOf('id-photo', 'en') });
  // A portrait, and not the drawing of "Crop image", whose page it is.
  await expect(button.locator('path').first()).toHaveAttribute('d', iconOf('id-photo').path);
  await press(button);
  await expect(page.locator('h1')).toHaveText(
    toolContent['crop-image']?.variants['id-photo']?.en?.h1 ?? '-',
  );
  await expect(frame.locator('input[type=file]')).toBeAttached();
});

test('a locked PDF asks for its password in the editor', async ({ page }) => {
  const frame = await openCard(page);
  await choose(frame, [fixtureFile('encrypted-aes-256')]);
  await isAt(page, 'edit-pdf');
  await expect(frame.locator('input[type=password]')).toBeVisible();
});

test('a file that is dropped anywhere lands in the card, never in the page @cross', async ({
  page,
  browserName,
}, testInfo) => {
  await watchShell(page);
  const frame = await openCard(page);
  const box = page.locator('[data-open-card]');
  const covers = () =>
    page.locator('[data-open-card] iframe').evaluate((iframe) => {
      const { x, y, width, height } = iframe.getBoundingClientRect();
      return x === 0 && y === 0 && width === innerWidth && height === innerHeight;
    });

  if (browserName === 'chromium') {
    // A real drag from outside, through the browser's own hit testing, beginning far from the card.
    const path = testInfo.outputPath('anywhere.jpg');
    writeFileSync(path, photo().buffer);
    const folder = testInfo.outputPath('folder');
    mkdirSync(folder);
    const cdp = await page.context().newCDPSession(page);
    const drag = (type: 'dragEnter' | 'dragOver' | 'drop' | 'dragCancel', file = path) =>
      cdp.send('Input.dispatchDragEvent', {
        type,
        x: 20,
        y: 200,
        data: { items: [], files: [file], dragOperationsMask: 1 },
      });
    /** A real drag enters the frame once that is drawn under the pointer. Here it has to be said again until then. */
    const overTheFrame = (file = path) =>
      expect(async () => {
        await drag('dragEnter', file);
        await drag('dragOver', file);
        await expect(frame.locator('.open-drop')).toBeVisible({ timeout: 200 });
      }).toPass({ timeout: 10_000 });
    /** So has the page, once the frame is back in its card. */
    const overThePage = (file = path) =>
      expect(async () => {
        await drag('dragEnter', file);
        await drag('dragOver', file);
        await expect.poll(covers, { timeout: 200 }).toBe(true);
      }).toPass({ timeout: 10_000 });
    await overThePage();
    await overTheFrame();
    await expect(frame.locator('.open-drop')).toHaveText(wordsOf('en').open.drop as string);
    await drag('drop');
    await expect(names(frame).first()).toHaveText(nameOf('compress-image', 'en'));
    await expect(box).not.toHaveAttribute('data-over');

    // Given up half way, the page is there again.
    await overThePage();
    await overTheFrame();
    await drag('dragCancel');
    await expect(box).not.toHaveAttribute('data-over');

    // It leaves the window before the frame has seen it.
    await overThePage();
    await expect(box).not.toHaveAttribute('data-over');

    await overThePage(folder);
    await overTheFrame(folder);
    await drag('drop', folder);
    await expect(frame.locator('.open-problem')).toHaveText(wordsOf('en').open.folder as string);
  } else {
    await page.evaluate(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(['x'], 'anywhere.jpg', { type: 'image/jpeg' }));
      const event = new DragEvent('dragenter', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'dataTransfer', { value: transfer });
      document.querySelector('#tools')?.dispatchEvent(event);
    });
    await expect.poll(covers).toBe(true);
    await give(frame, 'dragover', [photo()]);
    await expect(frame.locator('.open-drop')).toBeVisible();
    await give(frame, 'drop', [photo()]);
    await expect(names(frame).first()).toHaveText(nameOf('compress-image', 'en'));
    await expect(box).not.toHaveAttribute('data-over');
  }
  const { files, types } = await seenByShell(page);
  // The made-up drag of the other browsers holds a file where a real one does not.
  if (browserName === 'chromium') expect(files).toEqual([]);
  expect(types).not.toContain('drop');
});

test('a file that is let go before the card listens does nothing', async ({ page }) => {
  await watchShell(page);
  await page.route(`${toolOrigin}/**`, () => undefined);
  await page.goto('/en/', { waitUntil: 'commit' });
  await expect(page.locator('[data-cover]')).toBeVisible();
  await expect(page.getByRole('combobox')).toBeVisible();
  const isRefused = await page.evaluate(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['x'], 'early.pdf', { type: 'application/pdf' }));
    const event = new DragEvent('dragover', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: transfer });
    document.body.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(isRefused).toBe(true);
  await expect(page.locator('[data-open-card]')).not.toHaveAttribute('data-over');
});

test('a picture from the clipboard is pasted into the card, from anywhere', async ({
  page,
  browserName,
  context,
}) => {
  test.skip(browserName !== 'chromium', 'only Chromium lets a test fill the clipboard');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await watchShell(page);
  const frame = await openCard(page);
  const copy = () =>
    page.evaluate(async () => {
      const canvas = new OffscreenCanvas(8, 8);
      canvas.getContext('2d')?.fillRect(0, 0, 8, 8);
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': await canvas.convertToBlob() }),
      ]);
    });
  await copy();
  await page.keyboard.press('ControlOrMeta+v');
  await expect(names(frame).first()).toHaveText(nameOf('compress-image', 'en'));
  const { files, types } = await seenByShell(page);
  expect([files, types.filter((type) => type === 'paste')]).toEqual([[], []]);
  // The focus is where the work goes on. Without a file it comes back.
  await page.goto('/en/');
  await cardOf(page);
  await page.keyboard.down('ControlOrMeta');
  await expect(page.locator('[data-open-card] iframe')).toBeFocused();
  await page.keyboard.up('ControlOrMeta');
  await expect(page.locator('[data-open-card] iframe')).not.toBeFocused();
  // Somebody who types keeps the focus.
  const field = page.getByRole('combobox');
  await field.focus();
  await page.keyboard.down('ControlOrMeta');
  await expect(field).toBeFocused();
  await page.keyboard.up('ControlOrMeta');
});

test('the card works with the keyboard alone @cross', async ({ page, browserName }) => {
  test.skip(
    browserName === 'webkit' && process.platform === 'win32',
    'The Windows build of WebKit does not move the focus into a frame.',
  );
  const frame = await openCard(page);
  await frame.locator('input[type=file]').focus();
  const chooser = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  await (await chooser).setFiles([...kinds.pdfs]);
  await expect(frame.locator('.open-first button')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(frame.getByRole('button', { name: nameOf('zip', 'en') })).toBeFocused();
  await page.keyboard.press('Enter');
  await isAt(page, 'zip');
  await expect(frame.locator('[data-file=ready]')).toHaveCount(2);
});

test.describe('with a finger', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('the card takes a file and leads on @cross', async ({ page, browserName }) => {
    const frame = await openCard(page);
    const fingers = await fingersOn(page);
    const tap = async (what: Locator) => {
      // The touches that are made in the page press nothing there.
      if (browserName !== 'chromium') return what.tap();
      await what.scrollIntoViewIfNeeded();
      await fingers.put(1, await spotOn(what));
      await fingers.lift(1);
    };
    await expect(frame.locator('label.button')).toBeInViewport({ ratio: 1 });
    await choose(frame, kinds.image);
    const last = frame.locator('.open-choices li button').last();
    await tap(last);
    await isAt(page, 'images-to-pdf');
    await expect(frame.locator('[data-file=ready]')).toHaveCount(1);
  });
});

// Whether it fits depends on the words, so this is for every language.
for (const { locale } of homes) {
  test(`${locale}: every choice is in view on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const frame = await openCard(page, locale);
    for (const kind of ['scan', 'image', 'pdfs', 'other'] as const) {
      // A long name takes a second line.
      const named = kinds[kind].map((file) => ({
        ...file,
        name: `Lease agreement 2024 ${file.name}`,
      }));
      await choose(frame, named);
      await expect(names(frame)).toHaveCount(openChoices[kind].length);
      const hidden = await frame
        .locator('.open-choices')
        .evaluate((list) => list.scrollHeight - list.clientHeight);
      expect(hidden, `${locale}, ${kind}`).toBeLessThanOrEqual(0);
    }
  });
}

for (const locale of toolLocales) {
  test(`${locale}: the card has no accessibility problems, and fits a narrow phone in every state`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const frame = await openCard(page, locale);
    const check = async (state: string) => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      const found = violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)]);
      expect(found, `${locale}, ${state}`).toEqual([]);
      const wide = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(wide, `${locale}, ${state}`).toBe(0);
    };
    await check('empty');
    for (const kind of ['scan', 'image', 'other'] as const) {
      await choose(frame, kinds[kind]);
      await expect(names(frame).first()).toBeVisible();
      await check(kind);
    }
    await choose(frame, [named('empty.pdf', 'application/pdf', '')]);
    await expect(frame.locator('.open-problem')).toBeVisible();
    await check('problem');
  });
}
