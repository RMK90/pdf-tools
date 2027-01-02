import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createSays, createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { photoJpeg } from '../fixtures/pictures.ts';
import { readerPdf } from '../fixtures/reader.ts';
import { dragTouch, fingersOn, pinch, slideTwo, type Spot } from './fingers.ts';
import { chooseFiles, openTool, pdfFile, press, resultLink, saveFile, useTool } from './frame.ts';
import { download, openPdf, tool } from './pages-ui.ts';
import {
  expectContrast,
  expectInsideWindow,
  expectNothingMoves,
  expectOneUndo,
  expectTargets,
  expectTextSizes,
} from './screen-measures.ts';

/**
 * Everything that can lie on a page is handled in the same way, with the mouse, with fingers and with the keyboard
 * alone: placed, moved, resized, recoloured, duplicated and removed, each in one step for undo. Then the saved file
 * has it where the screen did. See "Handling" in docs/tools/signing.md.
 */
const WORK = { timeout: 30_000 };
const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const says = createSays('en', toolContent['edit-pdf']?.labels.en.says);

const KINDS = ['signature', 'text', 'image', 'stamp', 'code'] as const;
type Kind = (typeof KINDS)[number];
/** A photo and a code have no colour of their own to change. */
const HAS_COLOUR: readonly Kind[] = ['signature', 'text', 'stamp'];
type Way = 'mouse' | 'finger' | 'keyboard';

function editor(page: Page, frame: Frame) {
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
type Ui = ReturnType<typeof editor>;

async function open(
  page: Page,
  file = pdfFile('report.pdf', 2),
  locale: Locale = 'en',
): Promise<Ui> {
  const frame = await openTool(page, tool('edit-pdf', locale));
  await chooseFiles(frame, [file]);
  const ui = editor(page, frame);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return ui;
}
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};
const middleOf = async (locator: Locator): Promise<Spot> => {
  const { x, y, width, height } = await boxOf(locator);
  return { x: x + width / 2, y: y + height / 2 };
};
/** With the keyboard alone, or as this way presses. */
const use = async (way: Way, control: Locator) => {
  if (way !== 'keyboard') {
    await press(control);
    return;
  }
  await control.focus();
  await control.press('Enter');
};

/** Places one, as somebody does who has never been here. */
async function place(ui: Ui, kind: Kind, way: Way, locale: Locale = 'en') {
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

/** What lies on the page: places in thousandths of it, and the strongest colour of each picture. */
const readOf = (ui: Ui) => async () =>
  ui.sheet.evaluate((sheet) => {
    const page = sheet.getBoundingClientRect();
    return Array.from(sheet.querySelectorAll('[data-placed]'), (thing) => {
      const { left, top, width, height } = thing.getBoundingClientRect();
      const canvas = thing.querySelector('canvas');
      let ink = '';
      if (canvas !== null && canvas.width > 0) {
        const { data } = canvas
          .getContext('2d')
          ?.getImageData(0, 0, canvas.width, canvas.height) ?? { data: [] };
        // Thin lines cover no pixel whole, so the one that is covered most says the colour.
        let most = 0;
        for (let at = 0; at < data.length; at += 4)
          if ((data[at + 3] ?? 0) > most) {
            most = data[at + 3] ?? 0;
            ink = Array.from(data.slice(at, at + 3), (part) => Math.round(part / 32)).join();
          }
      }
      const share = (value: number, whole: number) => Math.round((value / whole) * 1000);
      return [
        share(left - page.left, page.width),
        share(top - page.top, page.height),
        share(width, page.width),
        share(height, page.height),
        ink,
      ];
    });
  });

/** Of the bar beside the thing, or behind its "More". */
async function act(ui: Ui, way: Way, name: string, locale: Locale = 'en') {
  const t = createTranslator(locale);
  const own = ui.bar.locator(`[data-action=${name}]`);
  if ((await own.count()) > 0) {
    await use(way, own);
    return;
  }
  await use(way, ui.bar.getByRole('button', { name: t('thing.more'), exact: true }));
  await use(way, ui.frame.locator(`[role=menu] [data-item=${name}]`));
}

async function choose(ui: Ui, way: Way) {
  if ((await ui.chosen.count()) > 0) return;
  const at = await middleOf(ui.placed.first());
  if (way === 'mouse') await ui.page.mouse.click(at.x, at.y);
  else if (way === 'finger') await ui.page.touchscreen.tap(at.x, at.y);
  else await ui.placed.first().focus();
  await expect(ui.chosen).toHaveCount(1);
}

async function handle(ui: Ui, kind: Kind, way: Way) {
  const { page } = ui;
  const read = readOf(ui);
  const undo = () => (way === 'keyboard' ? page.keyboard.press('ControlOrMeta+z') : press(ui.undo));
  const step = async (name: string, does: () => Promise<unknown>) => {
    await choose(ui, way);
    await expectOneUndo(`${kind}, ${way}: ${name}`, { read, act: does, undo });
  };
  const pull = async (from: Spot, by: Spot) => {
    const to = { x: from.x + by.x, y: from.y + by.y };
    if (way === 'finger') await dragTouch(page, from, to);
    else {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 8 });
      await page.mouse.up();
    }
  };
  await step('move', async () => {
    if (way === 'keyboard') await page.keyboard.press('Shift+ArrowDown');
    else await pull(await middleOf(ui.placed), { x: 24, y: 46 });
  });
  await step('resize', async () => {
    if (way === 'keyboard') await page.keyboard.press('+');
    else await pull(await middleOf(ui.corner), { x: 30, y: 22 });
  });
  if (way === 'finger') {
    await step('resize with two fingers', async () => {
      await pinch(page, { on: await middleOf(ui.placed), from: 44, to: 70, angle: 30 });
    });
  }
  if (HAS_COLOUR.includes(kind)) {
    await step('recolour', async () => {
      const blue = ui.bar.locator('input[value=blue]');
      if (way === 'keyboard') {
        await blue.focus();
        await page.keyboard.press('Space');
      } else await press(ui.bar.locator('label:has(input[value=blue])'));
    });
  } else await expect(ui.bar.locator('input[type=radio]')).toHaveCount(0);
  await step('duplicate', async () => {
    if (way === 'keyboard') await page.keyboard.press('ControlOrMeta+d');
    else await act(ui, way, 'duplicate');
    await expect(ui.placed).toHaveCount(2);
  });
  await step('remove', async () => {
    if (way === 'keyboard') await page.keyboard.press('Delete');
    else await act(ui, way, 'delete');
    await expect(ui.placed).toHaveCount(0);
  });
  // And all of it again, to stay: the last undo takes back that it was placed.
  await undo();
  await expect(ui.placed).toHaveCount(0);
  await press(ui.redo);
  await expect(ui.placed).toHaveCount(1);
  await choose(ui, way);
  if (way === 'keyboard') {
    for (const key of ['Shift+ArrowDown', 'Shift+ArrowRight', '+', '+'])
      await page.keyboard.press(key);
  } else {
    await pull(await middleOf(ui.placed), { x: 24, y: 46 });
    await pull(await middleOf(ui.corner), { x: 30, y: 22 });
  }
}

/** One page of a file, in pixels of one point. */
function drawn(bytes: Uint8Array) {
  const page = mupdf.Document.openDocument(new Uint8Array(bytes), 'application/pdf').loadPage(0);
  const picture = page.toPixmap(mupdf.Matrix.scale(2, 2), mupdf.ColorSpace.DeviceRGB, false, true);
  return {
    width: picture.getWidth(),
    height: picture.getHeight(),
    pixels: Uint8Array.from(picture.getPixels()),
    stride: picture.getStride(),
  };
}
/** Where two pages differ, in shares of the page. */
function differs(one: ReturnType<typeof drawn>, other: ReturnType<typeof drawn>) {
  let [left, top, right, bottom] = [Infinity, Infinity, -1, -1];
  for (let y = 0; y < one.height; y++)
    for (let x = 0; x < one.width; x++) {
      const at = y * one.stride + x * 3;
      const isSame = [0, 1, 2].every(
        (part) => Math.abs((one.pixels[at + part] ?? 0) - (other.pixels[at + part] ?? 0)) < 24,
      );
      if (isSame) continue;
      [left, top] = [Math.min(left, x), Math.min(top, y)];
      [right, bottom] = [Math.max(right, x + 1), Math.max(bottom, y + 1)];
    }
  return {
    left: left / one.width,
    right: right / one.width,
    top: top / one.height,
    bottom: bottom / one.height,
  };
}

async function expectSavedWhereSeen(ui: Ui, before: Uint8Array, kind: Kind) {
  const [sheet, thing] = [await boxOf(ui.sheet), await boxOf(ui.placed)];
  const seen = {
    left: (thing.x - sheet.x) / sheet.width,
    right: (thing.x + thing.width - sheet.x) / sheet.width,
    top: (thing.y - sheet.y) / sheet.height,
    bottom: (thing.y + thing.height - sheet.y) / sheet.height,
  };
  await saveFile(ui.frame);
  const { bytes } = await download(ui.page, resultLink(ui.frame));
  const saved = differs(drawn(before), drawn(bytes));
  const SLACK = 0.008;
  const told = JSON.stringify({ seen, saved });
  expect(saved.left, told).toBeGreaterThan(seen.left - SLACK);
  expect(saved.right, told).toBeLessThan(seen.right + SLACK);
  expect(saved.top, told).toBeGreaterThan(seen.top - SLACK);
  expect(saved.bottom, told).toBeLessThan(seen.bottom + SLACK);
  // All of it is there, and not only a part: ink leaves little of its box free, and a code a white edge around it.
  const least = kind === 'code' ? 0.7 : 0.8;
  expect((saved.right - saved.left) / (seen.right - seen.left), told).toBeGreaterThan(least);
}

/** The first colour stands at the right edge of the bar, or the first button where there are no colours. */
async function expectBeginsAtRight(ui: Ui) {
  await expect(ui.bar).toBeVisible();
  const first = ui.bar.locator('.part-dot, [data-action]').first();
  const ends = async () => {
    const [bar, begin] = [await boxOf(ui.bar), await boxOf(first)];
    return { right: bar.x + bar.width - begin.x - begin.width, left: begin.x - bar.x };
  };
  await expect.poll(async () => (await ends()).right).toBeLessThan(20);
  expect((await ends()).left).toBeGreaterThan(40);
}

const plain = pdfFile('report.pdf', 2);
for (const way of ['mouse', 'keyboard'] as const) {
  test.describe(`with the ${way}`, () => {
    test.use({ viewport: WIDE });
    for (const kind of KINDS) {
      test(`${kind}: every step is one undo, and it is saved where it was seen @cross`, async ({
        page,
      }) => {
        const ui = await open(page);
        await place(ui, kind, way);
        await handle(ui, kind, way);
        await expectSavedWhereSeen(ui, plain.buffer, kind);
      });
    }
  });
}
test.describe('with fingers', () => {
  test.use({ viewport: PHONE, hasTouch: true });
  for (const kind of KINDS) {
    test(`${kind}: every step is one undo, and it is saved where it was seen @cross`, async ({
      page,
    }) => {
      const ui = await open(page);
      await place(ui, kind, 'finger');
      await handle(ui, kind, 'finger');
      await expectSavedWhereSeen(ui, plain.buffer, kind);
    });
  }
});

for (const locale of ['en', 'ar'] as const)
  for (const [name, viewport] of Object.entries({ wide: WIDE, phone: PHONE }))
    test.describe(`${locale}, ${name}`, () => {
      test.use({ viewport, hasTouch: name === 'phone' });
      test('the page stays where it is, and the bar beside each thing is large, in view and not over it @cross', async ({
        page,
      }) => {
        const ui = await open(page, plain, locale);
        const way = name === 'phone' ? 'finger' : 'mouse';
        for (const kind of KINDS) {
          await expectNothingMoves(
            ui.sheet,
            () => place(ui, kind, way, locale),
            `The page, ${kind}`,
          );
          await expect(ui.bar).toBeVisible();
          await expectTargets(ui.bar);
          await expectTextSizes(ui.bar);
          await expectContrast(ui.bar);
          await expectInsideWindow(ui.bar, `The bar of ${kind}`);
          const [bar, thing] = [await boxOf(ui.bar), await boxOf(ui.chosen)];
          const isApart = bar.y + bar.height <= thing.y || bar.y >= thing.y + thing.height;
          expect(isApart, `The bar lies over ${kind}`).toBe(true);
          await act(ui, way, 'delete', locale);
          await expect(ui.placed).toHaveCount(0);
        }
      });
    });

test('a pen draws, and the hand that holds it does not', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium takes a pen from a test.');
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await useTool(ui.frame, 'draw');
  const sheet = await boxOf(ui.sheet);
  const cdp = await page.context().newCDPSession(page);
  const pen = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', { x, y }: Spot) =>
    cdp.send('Input.dispatchMouseEvent', {
      ...{ type, x, y, pointerType: 'pen', button: 'left', clickCount: 1 },
      buttons: type === 'mouseReleased' ? 0 : 1,
    });
  const at = (x: number, y: number) => ({
    x: sheet.x + sheet.width * x,
    y: sheet.y + sheet.height * y,
  });
  const hand = await fingersOn(page);
  // The palm is there before the tip of the pen, as on paper, and moves with it.
  await hand.put(0, at(0.7, 0.6));
  await hand.put(0, at(0.72, 0.62));
  await pen('mousePressed', at(0.3, 0.3));
  for (const share of [0.35, 0.4, 0.45, 0.5]) {
    await pen('mouseMoved', at(share, 0.3));
    await hand.put(0, at(0.4 + share, 0.62));
  }
  await pen('mouseReleased', at(0.5, 0.3));
  await hand.liftAll();
  await expect(ui.placed).toHaveCount(1);
  const drawing = await boxOf(ui.placed);
  expect(Math.abs(drawing.x - at(0.3, 0).x)).toBeLessThan(12);
  expect(Math.abs(drawing.x + drawing.width - at(0.5, 0).x)).toBeLessThan(12);
  expect(drawing.y + drawing.height).toBeLessThan(at(0, 0.4).y);
});

/** Two pages in English and two in Arabic. */
const book = {
  name: 'book.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(readerPdf()),
};
const wordsOn = (ui: Ui) => ui.frame.locator('.stage-page[data-number="0"] [data-word]');
const marks = (ui: Ui) => ui.frame.locator('.stage [data-placed]');
const wordBar = (ui: Ui) => ui.frame.locator('.word-bar-room .part-floating-bar');

test.describe('the marker', () => {
  test.describe('with the mouse', () => {
    test.use({ viewport: WIDE });
    test('marks at once what is pulled over, in the colour that was used last @cross', async ({
      page,
    }) => {
      const ui = await open(page, book);
      await useTool(ui.frame, 'highlight');
      await expect(wordsOn(ui)).toHaveCount(13);
      const over = async (from: number, to: number) => {
        const [start, end] = [await boxOf(wordsOn(ui).nth(from)), await boxOf(wordsOn(ui).nth(to))];
        await page.mouse.move(start.x + 2, start.y + start.height / 2);
        await page.mouse.down();
        await page.mouse.move(end.x + end.width * 0.85, end.y + end.height / 2, { steps: 6 });
        await page.mouse.up();
      };
      await over(0, 1);
      await expect(marks(ui)).toHaveCount(1);
      await expect(wordBar(ui)).toHaveCount(0);
      // Nothing is chosen, so that the next words can follow.
      const settings = ui.frame.locator('.tool-settings');
      await press(settings.locator('label:has(input[value=green])'));
      await over(3, 4);
      await expect(marks(ui)).toHaveCount(2);
      await press(settings.locator('label:has(input[value=underline])'));
      await over(7, 8);
      await expect(marks(ui)).toHaveCount(3);
      await expect(wordBar(ui)).toHaveCount(0);
      await press(ui.undo);
      await expect(marks(ui)).toHaveCount(2);
      await press(ui.redo);
      await expect(marks(ui)).toHaveCount(3);
      await saveFile(ui.frame);
      const { bytes } = await download(page, resultLink(ui.frame));
      const saved = openPdf(bytes).loadPage(0).getAnnotations();
      expect(saved.map((one) => one.getType())).toEqual(['Highlight', 'Highlight', 'Underline']);
      const colour = saved[1]?.getColor().map((part) => Math.round(part * 100));
      expect(colour).toEqual([69, 96, 65]);
    });
  });

  test.describe('with a finger', () => {
    test.use({ viewport: PHONE, hasTouch: true });
    test('one marks, and two go through the pages @cross', async ({ page }) => {
      const ui = await open(page, book);
      await useTool(ui.frame, 'highlight');
      const words = wordsOn(ui);
      await expect(words).toHaveCount(13);
      const [from, to] = [await boxOf(words.nth(0)), await boxOf(words.nth(2))];
      const top = () => ui.view.evaluate((view) => view.scrollTop);
      const before = await top();
      await dragTouch(
        page,
        { x: from.x + 1, y: from.y + from.height / 2 },
        { x: to.x + to.width * 0.8, y: to.y + to.height / 2 },
      );
      await expect(marks(ui)).toHaveCount(1);
      await expect(marks(ui)).toHaveAccessibleName(
        says('markNamed', { kind: says('commentHighlight'), text: 'Reading this page' }),
      );
      await expect(wordBar(ui)).toHaveCount(0);
      expect(await top()).toBe(before);
      // Two fingers that begin on words carry the page, and mark nothing.
      const at = (x: number, y: number) => ({ x: from.x + x, y: from.y + y });
      await slideTwo(page, [at(10, 130), at(70, 140)], [at(10, 30), at(70, 40)]);
      await expect.poll(async () => Math.round((await top()) - before)).toBe(100);
      await expect(marks(ui)).toHaveCount(1);
      await press(ui.undo);
      await expect(marks(ui)).toHaveCount(0);
    });
  });
});

test('a text stays where it is while it gets another colour', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await place(ui, 'text', 'mouse');
  await choose(ui, 'mouse');
  await ui.sheet.evaluate((sheet) => {
    new MutationObserver((changes) => {
      const gone = changes.flatMap(({ removedNodes }) => Array.from(removedNodes));
      const isThing = (node: Node) =>
        node instanceof Element &&
        (node.matches('[data-placed]') || node.querySelector('[data-placed]') !== null);
      if (gone.some(isThing)) document.documentElement.dataset.vanished = '';
    }).observe(sheet, { childList: true, subtree: true });
  });
  const ink = async () => (await readOf(ui)())[0]?.at(-1);
  const before = await ink();
  await press(ui.bar.locator('label:has(input[value=red])'));
  await expect.poll(ink).not.toBe(before);
  await expect(ui.frame.locator('html')).not.toHaveAttribute('data-vanished');
  await expect(ui.chosen).toBeVisible();
});

test('two clicks on the gap between two words choose one of them', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page, book);
  const word = await boxOf(wordsOn(ui).first());
  // Whichever half of the gap it is, never the blank alone.
  for (const fromEnd of [5, 4, 3, 2, 1]) {
    await page.mouse.dblclick(word.x + word.width - fromEnd, word.y + word.height / 2);
    await expect(wordBar(ui)).toBeVisible();
    const chosen = await ui.frame.evaluate(() => getSelection()?.toString().trim());
    expect(['Reading', 'this']).toContain(chosen);
    await page.mouse.click(word.x + 20, word.y + 250);
    await expect(wordBar(ui)).toHaveCount(0);
  }
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE, hasTouch: true });

  test('what is just placed says once how it is handled, and no tool looks pressed', async ({
    page,
  }) => {
    const ui = await open(page);
    await place(ui, 'signature', 'finger');
    await expect(ui.chosen).toBeVisible();
    const hint = ui.frame.locator('.part-hint');
    await expect(hint).toHaveText(createTranslator('en', { isTouch: true })('thing.move'));
    // The button that placed it stood over the bar with the tools. A phone leaves ":hover" where the finger was.
    const grounds = () =>
      ui.frame
        .locator('.part-tool')
        .evaluateAll((all) => all.map((one) => getComputedStyle(one).backgroundColor));
    await expect.poll(async () => new Set(await grounds()).size).toBe(1);
    // It goes by itself, and does not come again.
    await expect(hint).toHaveCount(0, { timeout: 8000 });
    await press(ui.bar.locator('[data-action=duplicate]'));
    await expect(ui.placed).toHaveCount(2);
    await expect(hint).toHaveCount(0);
  });

  for (const kind of KINDS)
    test(`in Arabic the bar beside a thing begins at the right, and what it shows is sharp: ${kind}`, async ({
      page,
    }) => {
      const ui = await open(page, undefined, 'ar');
      await place(ui, kind, 'finger', 'ar');
      await expectBeginsAtRight(ui);
      // As many pixels as the screen has there. With many more the browser leaves some out, and letters get jagged.
      const pixels = () =>
        ui.placed.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
          return canvas.width / (canvas.clientWidth * devicePixelRatio);
        });
      await expect.poll(pixels).toBeLessThan(1.55);
      expect(await pixels()).toBeGreaterThan(0.95);
    });

  for (const kind of ['box', 'note'] as const)
    test(`in Arabic the bar beside a thing begins at the right: ${kind}`, async ({ page }) => {
      const ui = await open(page, undefined, 'ar');
      await useTool(ui.frame, kind === 'note' ? 'note' : 'shape');
      const sheet = await boxOf(ui.sheet);
      const [x, y] = [sheet.x + sheet.width * 0.3, sheet.y + sheet.height * 0.4];
      if (kind === 'note') await page.touchscreen.tap(x, y);
      else {
        await press(ui.frame.locator('.tool-settings label:has(input[value=box])'));
        await dragTouch(page, { x, y }, { x: x + 90, y: y + 60 });
      }
      await expectBeginsAtRight(ui);
    });

  test('in Arabic the bar beside a mark begins at the right', async ({ page }) => {
    const ui = await open(page, book, 'ar');
    await useTool(ui.frame, 'highlight');
    await expect(wordsOn(ui)).toHaveCount(13);
    const [from, to] = [await middleOf(wordsOn(ui).nth(0)), await middleOf(wordsOn(ui).nth(2))];
    await dragTouch(page, from, to);
    await expect(marks(ui)).toHaveCount(1);
    await useTool(ui.frame, 'select');
    const word = await middleOf(wordsOn(ui).nth(1));
    await page.touchscreen.tap(word.x, word.y);
    await expectBeginsAtRight(ui);
  });

  test('the frame keeps its thickness while two fingers resize', async ({ page }) => {
    const ui = await open(page);
    await place(ui, 'signature', 'finger');
    await expect(ui.chosen).toBeVisible();
    const { x, y } = await middleOf(ui.placed);
    const apart = (by: number) => ({ 0: { x: x - by, y }, 1: { x: x + by, y } });
    const fingers = await fingersOn(page);
    await fingers.putAll(apart(20));
    for (const by of [25, 32, 40]) await fingers.putAll(apart(by));
    await expect(ui.chosen).toHaveAttribute('data-held', 'true');
    const seen = await ui.chosen.evaluate((frame) => {
      const scale = frame.getBoundingClientRect().width / (frame as HTMLElement).offsetWidth;
      const knob = frame.querySelector('.placed-knob')?.getBoundingClientRect();
      return [
        scale * parseFloat(getComputedStyle(frame, '::before').outlineWidth),
        knob?.width ?? 0,
      ];
    });
    await fingers.liftAll();
    // A line has whole pixels of the screen before it is stretched.
    expect(Math.abs((seen[0] ?? 0) - 2)).toBeLessThanOrEqual(1);
    expect(Math.abs((seen[1] ?? 0) - 22)).toBeLessThanOrEqual(1);
  });
});
