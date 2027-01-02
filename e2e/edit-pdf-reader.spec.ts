import { readFileSync } from 'node:fs';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@pdf-tools/i18n';
import { fixture } from '../fixtures/index.ts';
import { readerPdf, readerText } from '../fixtures/reader.ts';
import {
  chooseFiles,
  expectTool,
  fixtureFile,
  openTool,
  pdfFile,
  resultLink,
  saveFile,
  toolPages,
  useTool,
} from './frame.ts';
import { movePages, openContents, openSearch, withPages, zoomTo } from './editor-ui.ts';
import { organise, organiser, orderOf } from './organise-ui.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, pull, swipe, tool } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** The editor as a reader: the pages one under the other. See docs/tools/edit-pdf-reader.md. */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };

function reader(frame: Frame, locale: Locale) {
  const t = createTranslator(locale);
  return {
    ...organiser(frame, locale),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    placed: frame.locator('[data-placed]'),
    layer: frame.locator('.placed-layer'),
    view: frame.locator('.stage-scroller'),
    at: frame.locator('.stage-at'),
    /** In the column beside the pages. */
    current: frame.locator('[data-panel=side] [aria-current=page]'),
    /** The pages that are in the view or near it, by their number in the file from 1. */
    sheets: frame.locator('.stage-page'),
    sheet: (number: number) => frame.locator(`.stage-page[data-number="${String(number - 1)}"]`),
    open: frame.locator('.stage'),
    field: (name: string) => frame.locator(`.stage [data-field="${name}"]`),
  };
}
type Reader = ReturnType<typeof reader>;

async function open(page: Page, locale: Locale = 'en', file = pdfFile('report.pdf', 4)) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = reader(frame, locale);
  await chooseFiles(frame, [file]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return ui;
}
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};
/** Scrolls so that a page begins this far below the top of the view, in pixels. */
async function scrollTo(ui: Reader, number: number, below = 20) {
  // Only pages near the view are there, so it takes a few steps to one that is further away.
  await expect(async () => {
    const [first] = await ui.sheets.evaluateAll((all) =>
      all.map((one) => Number(one.getAttribute('data-number'))),
    );
    if ((await ui.sheet(number).count()) > 0) return;
    await ui.view.evaluate(
      (view, by) => {
        view.scrollTop += by * view.clientHeight * 0.7;
      },
      number - 1 > (first ?? 0) ? 1 : -1,
    );
    expect(await ui.sheet(number).count()).toBe(1);
  }).toPass();
  await ui.view.evaluate(
    (view, [at, room]) => {
      const sheet = view.querySelector(`.stage-page[data-number="${String(at)}"]`);
      if (sheet === null) throw new Error('The page is not near the view');
      view.scrollTop +=
        sheet.getBoundingClientRect().top - view.getBoundingClientRect().top - (room ?? 0);
    },
    [number - 1, below],
  );
}
for (const locale of own) {
  for (const size of [WIDE, PHONE]) {
    test(`${locale}, ${String(size.width)}: the pages follow one another, and the one in view is open @cross`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const ui = await open(page, locale);
      await expect(ui.at).toHaveText(ui.t('stage.page', { page: 1, total: 4 }));
      await scrollTo(ui, 2, 100);
      const [first, second] = [await boxOf(ui.sheet(1)), await boxOf(ui.sheet(2))];
      expect(second.y).toBeGreaterThan(first.y + first.height);
      expect(second.y).toBeLessThan(first.y + first.height + 30);

      await scrollTo(ui, 2);
      await expect(ui.at).toHaveText(ui.t('stage.page', { page: 2, total: 4 }));
      await expect(ui.sheet(2)).toHaveClass(/\bstage\b/);
      await expect(ui.sheet(2)).toHaveAttribute('data-drawn', 'true', WORK);
      await expect(ui.open).toHaveCount(1);
      if (size === WIDE) {
        await expect(ui.current).toHaveAttribute('data-position', '1');
      }
      // The buttons go on from there, and back to the top of a page.
      if (size === WIDE) await press(ui.frame.locator('[data-page=later]'));
      else {
        await press(ui.frame.locator('[data-page=chip]'));
        await ui.frame.locator('[data-page=field]').fill('3');
        await page.keyboard.press('Enter');
      }
      await expect(ui.at).toHaveText(ui.t('stage.page', { page: 3, total: 4 }));
      await expect(ui.sheet(3)).toHaveClass(/\bstage\b/);
      const [view, third] = [await boxOf(ui.view), await boxOf(ui.sheet(3))];
      expect(third.y).toBeGreaterThanOrEqual(view.y);
      expect(third.y).toBeLessThan(view.y + 60);
    });
  }
}

test('of a long file, only the pages near the view are there @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page, 'en', pdfFile('long.pdf', 2000));
  expect(await ui.sheets.count()).toBeLessThan(6);
  await ui.view.evaluate((view) => {
    view.scrollTop = view.scrollHeight;
  });
  await expect(ui.at).toHaveText('Page 2,000 of 2,000');
  await expect(ui.sheet(2000)).toHaveClass(/\bstage\b/);
  await expect(ui.sheet(2000)).toHaveAttribute('data-drawn', 'true', WORK);
  expect(await ui.sheets.count()).toBeLessThan(6);
  await expect(ui.sheet(1)).toHaveCount(0);
  // The pictures of pages that are out of view are let go, so all of them together take no more memory
  // than the one large page did before.
  const pixels = await ui.frame
    .locator('.page-picture canvas')
    .evaluateAll((all) =>
      all.reduce(
        (sum, one) => sum + (one as HTMLCanvasElement).width * (one as HTMLCanvasElement).height,
        0,
      ),
    );
  expect(pixels).toBeGreaterThan(100_000);
  expect(pixels).toBeLessThan(8_300_000);
});

test('what lies on other pages is seen there, and can be used with the first press @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  const { width, height } = await boxOf(ui.layer);
  await scrollTo(ui, 1, -height / 2);
  await useTool(ui.frame, 'text');
  await ui.layer.click({ position: { x: width * 0.4, y: height * 0.8 } });
  await page.keyboard.insertText('Hello');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toBeFocused();
  const live = await boxOf(ui.placed);
  // Both pages are in view, and the second has more of it.
  await scrollTo(ui, 2, 330);
  await ui.sheet(2).click({ position: { x: 20, y: 60 } });
  await expect(ui.sheet(2)).toHaveClass(/\bstage\b/);
  await expect(ui.placed).toHaveCount(0);
  const still = ui.sheet(1).locator('.still-item');
  await expect(still.locator('canvas')).toBeVisible();
  const seen = await boxOf(still);
  expect(seen.width).toBeCloseTo(live.width, 0);
  expect(seen.x).toBeCloseTo(live.x, 0);
  await expect(ui.sheet(1).locator('button, input')).toHaveCount(0);

  // Taken hold of and dragged at once, although its page was not the open one.
  const middle = { x: seen.x + seen.width / 2, y: seen.y + seen.height / 2 };
  // A finger on another page may be about to scroll, so its tap opens the page and chooses the thing.
  if (await hasFinger(ui)) {
    await page.touchscreen.tap(middle.x, middle.y);
    await expect(ui.placed).toBeFocused();
  }
  await pull(page, middle, { x: middle.x + 60, y: middle.y - 40 });
  await expect(ui.sheet(1)).toHaveClass(/\bstage\b/);
  await expectTool(ui.frame, 'select');
  const moved = await boxOf(ui.placed);
  expect(Math.abs(moved.x - seen.x - 60)).toBeLessThan(3);
  expect(Math.abs(moved.y - seen.y + 40)).toBeLessThan(3);
});

for (const isTouch of [false, true]) {
  test.describe(isTouch ? 'by a finger' : 'by the mouse', () => {
    test.use({ hasTouch: isTouch, viewport: isTouch ? PHONE : WIDE });

    test('a press on the next page writes there, and nothing moves under it @cross', async ({
      page,
    }) => {
      const ui = await open(page);
      await scrollTo(ui, 2, 330);
      await expect(ui.sheet(1)).toBeVisible();
      await useTool(ui.frame, 'text');
      // Whichever of the two is open, the other one is pressed.
      const other = (await ui.sheet(1).getAttribute('class'))?.includes('stage ') ? 2 : 1;
      const [view, box] = [await boxOf(ui.view), await boxOf(ui.sheet(other))];
      const y = other === 2 ? view.y + view.height - 40 : view.y + 60;
      // Beside the lines that are in the file.
      const x = box.x + box.width * 0.8;
      if (isTouch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await expect(ui.sheet(other)).toHaveClass(/\bstage\b/);
      await expect(ui.typing).toBeFocused();
      const typed = await boxOf(ui.typing);
      expect(Math.abs(typed.y + typed.height / 2 - y)).toBeLessThan(20);
      await page.keyboard.insertText('There');
      await page.keyboard.press('Escape');
      await expect(ui.placed).toHaveCount(1);
      await saveFile(ui.frame);
      const pdf = openPdf((await download(page, resultLink(ui.frame))).bytes);
      expect(
        pdf
          .loadPage(other - 1)
          .toStructuredText('')
          .asText(),
      ).toContain('There');
    });

    test('a press on a field of the next page fills it in @cross', async ({ page }) => {
      const ui = await open(page, 'en', fixtureFile('form-pages', 'form.pdf'));
      // The field is in view, and so much of the first page that the second does not open by itself.
      await scrollTo(ui, 2, 320);
      const field = ui.sheet(2).locator('.form-control').first();
      await expect(field).toBeVisible();
      await expect(ui.sheet(1)).toHaveClass(/\bstage\b/);
      const box = await boxOf(field);
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      if (isTouch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await expect(ui.sheet(2)).toHaveClass(/\bstage\b/);
      await expectTool(ui.frame, 'select');
      await expect(ui.sheet(2).locator('.form-control:focus')).toHaveCount(1);
    });
  });
}

test('a page stays open while something on it is worked on and in view', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  const { width, height } = await boxOf(ui.layer);
  await scrollTo(ui, 1, -height / 2);
  await useTool(ui.frame, 'text');
  await ui.layer.click({ position: { x: width * 0.4, y: height * 0.9 } });
  await page.keyboard.insertText('Hello');
  // The next page fills most of the view, and the box that is typed in is still there.
  await scrollTo(ui, 2, 200);
  await expect(ui.at).toHaveText('Page 2 of 4');
  await page.keyboard.insertText(' there');
  await expect(ui.typing).toHaveValue('Hello there');
  await expect(ui.sheet(1)).toHaveClass(/\bstage\b/);
  // Out of view, it is left as with a click elsewhere, and nothing of it is lost.
  await scrollTo(ui, 3);
  await expect(ui.sheet(3)).toHaveClass(/\bstage\b/);
  await expect(ui.typing).toHaveCount(0);
  await movePages(ui.frame, -1);
  await movePages(ui.frame, -1);
  await expect(ui.placed).toHaveAccessibleName(ui.t('text.item', { text: 'Hello there' }));
});

test('moved, turned and deleted pages stand where they are now, and the view stays', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await withPages(organiser(ui.frame, 'en'), [1], 'rotate');
  await expect
    .poll(async () => (await boxOf(ui.sheet(1))).width / (await boxOf(ui.sheet(1))).height)
    .toBeGreaterThan(1);
  await organise(ui);
  await press(ui.tile(1));
  await page.keyboard.press('Alt+ArrowRight');
  await expect.poll(() => orderOf(ui)).toEqual([1, 0, 2, 3]);
  await press(ui.act('done'));
  // The page that was open still is, in its new place.
  await expect(ui.at).toHaveText('Page 2 of 4');
  await expect(ui.sheet(1)).toBeInViewport();
  await withPages(organiser(ui.frame, 'en'), [2], 'delete');
  await expect(ui.sheet(1)).toHaveCount(0);
  await expect(ui.at).toHaveText('Page 2 of 3');
  await expect(ui.sheet(3)).toHaveClass(/\bstage\b/);
  await expect(ui.sheet(3)).toBeInViewport();
});

test.describe('390, by a finger', () => {
  test.use({ hasTouch: true, viewport: PHONE });

  test('scrolling goes from page to page, and begins no text', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can be told to touch.');
    const ui = await open(page);
    const { x, y, width, height } = await boxOf(ui.view);
    for (let time = 0; time < 3; time++) {
      await swipe(page, { x: x + width / 2, y: y + height - 40 }, { x: x + width / 2, y: y + 30 });
    }
    await expect(ui.at).not.toHaveText('Page 1 of 4');
    await expect(ui.typing).toHaveCount(0);
  });
});

/** Pages to read, with links and an outline: fixtures/reader.ts. */
const book = {
  name: 'book.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(readerPdf()),
};
const arabicLines = readerText.arabic.map((lines) => lines.map(({ source }) => source));
/** Smaller, so that two pages are in view. */
async function makeSmall(ui: Reader) {
  await fitTo(ui, 'fit-page');
  for (let step = 0; step < 2; step++) await press(ui.frame.locator('[data-zoom=minus]'));
}
const fitTo = (ui: Reader, name: string) => zoomTo(ui.frame, name);
/** A place on the page around the tool, as the tool counts it. */
async function inFrame(ui: Reader, { x, y }: { readonly x: number; readonly y: number }) {
  const frame = await boxOf(ui.frame.page().locator('iframe'));
  return { x: x - frame.x, y: y - frame.y };
}
/** The words of a fixture and their places, as the engine has them, which a golden file holds. */
function goldenWords(name: string) {
  const file = new URL(`../packages/golden/golden/reader-${name}.json`, import.meta.url);
  const { reader: lines } = JSON.parse(readFileSync(file, 'utf8')) as { reader: string[] };
  return lines.flatMap((line) => {
    const [kind, at, , box] = line.split(' | ');
    if (kind !== 'word' || at === undefined || box === undefined) return [];
    const [left = 0, top = 0, right = 0, bottom = 0] = box.split(' ').map(Number);
    return [{ page: Number.parseInt(at), box: [left, top, right, bottom] as const }];
  });
}
/** Width and height of its pages, as they show. */
const pageSizes = (name: Parameters<typeof fixture>[0]) => {
  const pdf = openPdf(fixture(name).make());
  return Array.from({ length: pdf.countPages() }, (_, at) => {
    const [left, top, right, bottom] = pdf.loadPage(at).getBounds();
    return [right - left, bottom - top] as const;
  });
};
const wordsOn = (ui: Reader, number: number) => ui.sheet(number).locator('[data-word]');
/** The middle of a word, or a share of its width further from the left. */
async function spotIn(word: Locator, share = 0.5) {
  const { x, y, width, height } = await boxOf(word);
  return { x: x + width * share, y: y + height / 2 };
}
/** What a person gets who copies now. */
async function copied(ui: Reader): Promise<string> {
  // Somebody listens before the keys are pressed, which go another way than this.
  const text = await ui.frame.evaluateHandle(() => ({
    now: new Promise<string>((resolve) => {
      addEventListener(
        'copy',
        (event) => {
          resolve(event.clipboardData?.getData('text/plain') ?? '');
        },
        { once: true },
      );
    }),
  }));
  await ui.frame.page().keyboard.press('ControlOrMeta+c');
  return text.evaluate(({ now }) => now);
}
const hasFinger = (ui: Reader) => ui.frame.evaluate(() => matchMedia('(pointer: coarse)').matches);
/** A place between two letters of a word: where the mouse goes, and which one that is. */
interface LetterAt {
  readonly word: Locator;
  /** Of the width of the word, from the left. */
  readonly share: number;
  readonly letter: number;
}
/** What a finger meets there has to be the word itself, or its device selects nothing. */
async function meetsFinger(word: Locator) {
  const isMet = word.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    const met = document.elementFromPoint(x + width / 2, y + height / 2);
    const style = getComputedStyle(element);
    // Safari has only the older name.
    const names = ['user-select', '-webkit-user-select'];
    return met === element && names.some((name) => style.getPropertyValue(name) === 'text');
  });
  expect(await isMet).toBe(true);
}
/**
 * Selects with what this device has: by pulling the mouse, or by a held finger and the two handles after it.
 * No browser on a computer has those, so what they do to the selection is done here.
 */
async function select(ui: Reader, from: LetterAt, to: LetterAt) {
  if (!(await hasFinger(ui))) {
    const [start, end] = [await spotIn(from.word, from.share), await spotIn(to.word, to.share)];
    await pull(ui.frame.page(), start, end);
    return;
  }
  await from.word.scrollIntoViewIfNeeded();
  await meetsFinger(from.word);
  await ui.view.focus();
  await from.word.evaluate((word, at) => {
    getSelection()?.collapse(word.firstChild, at);
  }, from.letter);
  await extend(to);
}
/** Moves the end of the selection, as the handle on a phone does. */
const extend = ({ word, letter }: LetterAt) =>
  word.evaluate((element, at) => {
    if (element.firstChild !== null) getSelection()?.extend(element.firstChild, at);
  }, letter);

test.describe('text', () => {
  test('is selected and copied, from one letter to another @cross', async ({ page }) => {
    await page.setViewportSize(WIDE);
    const ui = await open(page, 'en', book);
    await expect(wordsOn(ui, 1)).toHaveCount(13);
    // From the middle of "this" into the next line.
    const start = { word: wordsOn(ui, 1).nth(1), share: 0.4, letter: 2 };
    await select(ui, start, { word: wordsOn(ui, 1).nth(7), share: 0.95, letter: 4 });
    expect(await copied(ui)).toBe('is page takes a minute.\nEvery word');
    await expect(ui.typing).toHaveCount(0);
    // On a phone the device decides where its handles go.
    if (await hasFinger(ui)) return;
    const from = await spotIn(start.word, start.share);
    // Beside all words, it goes to the nearest one.
    const last = await boxOf(wordsOn(ui, 1).nth(12));
    await pull(page, from, { x: last.x + 200, y: last.y + 150 });
    expect(await copied(ui)).toBe('is page takes a minute.\nEvery word of it can be found.');
    // Pulling begins no text, although a click in this tab does.
    await expect(ui.typing).toHaveCount(0);
  });

  test('is selected also by who pulls before the engine has read it @cross', async ({ page }) => {
    await page.setViewportSize(WIDE);
    const frame = await openTool(page, tool(ID));
    const ui = reader(frame, 'en');
    test.skip(await hasFinger(ui), 'With a finger the device selects.');
    await chooseFiles(frame, [book]);
    // The page is there before its words are.
    await expect(ui.sheet(1)).toBeVisible(WORK);
    const sheet = await boxOf(ui.sheet(1));
    const [left, right] = [sheet.x + 4, sheet.x + sheet.width - 4];
    // Below all its words, and still in the view: beyond its edge the pages would go on.
    await pull(page, { x: left, y: sheet.y + 4 }, { x: right, y: sheet.y + 400 });
    await expect
      .poll(() => ui.frame.evaluate(() => getSelection()?.toString() ?? ''), WORK)
      .toContain('Reading');
    expect(await copied(ui)).toBe(readerText.english.join('\n'));
  });

  test('in Arabic is copied in the order in which it is read, over lines and pages @cross', async ({
    page,
  }) => {
    await page.setViewportSize(WIDE);
    const ui = await open(page, 'ar', book);
    await scrollTo(ui, 3, 10);
    await expect(wordsOn(ui, 3)).toHaveCount(13);
    const start = { word: wordsOn(ui, 3).first(), share: 0.98, letter: 0 };
    await select(ui, start, { word: wordsOn(ui, 3).nth(4), share: 0.02, letter: 2 });
    expect(await copied(ui)).toBe(
      `${arabicLines[0]?.[0] ?? ''}\n${arabicLines[0]?.[1]?.split(' ').slice(0, 2).join(' ') ?? ''}`,
    );
    await makeSmall(ui);
    await scrollTo(ui, 3, -20);
    await expect(wordsOn(ui, 4)).toHaveCount(16);
    // Letters are two pixels wide now, so the ends are beside the words, where nothing else is.
    const end = { word: wordsOn(ui, 4).last(), share: -0.2, letter: 4 };
    await select(ui, { ...start, share: 1.2 }, end);
    expect(await copied(ui)).toBe(arabicLines.flat().join('\n'));
  });

  test('stays selected while its page is out of view, with the pages between', async ({ page }) => {
    await page.setViewportSize(WIDE);
    const ui = await open(page, 'en', book);
    await expect(wordsOn(ui, 1)).toHaveCount(13);
    await select(
      ui,
      { word: wordsOn(ui, 1).nth(6), share: 0.02, letter: 0 },
      { word: wordsOn(ui, 1).nth(8), share: 0.9, letter: 2 },
    );
    await scrollTo(ui, 4, 10);
    await expect(wordsOn(ui, 4)).toHaveCount(16);
    const end = { word: wordsOn(ui, 4).nth(5), share: 0.02, letter: 5 };
    if (await hasFinger(ui)) await extend(end);
    else {
      await page.keyboard.down('Shift');
      const { x, y } = await spotIn(end.word, end.share);
      await page.mouse.click(x, y);
      await page.keyboard.up('Shift');
    }
    await expect
      .poll(() => copied(ui))
      .toBe(
        [
          readerText.english[1],
          'A wide page between the others.',
          ...(arabicLines[0] ?? []),
          arabicLines[1]?.[0],
        ].join('\n'),
      );
  });

  test('a click that ends a selection does nothing else, and the next one is for the tool', async ({
    page,
  }) => {
    await page.setViewportSize(WIDE);
    const ui = await open(page, 'en', book);
    await expect(wordsOn(ui, 1)).toHaveCount(13);
    await useTool(ui.frame, 'text');
    const [from, to] = [
      await spotIn(wordsOn(ui, 1).first(), 0.1),
      await spotIn(wordsOn(ui, 1).nth(3), 0.9),
    ];
    await select(
      ui,
      { word: wordsOn(ui, 1).first(), share: 0.1, letter: 1 },
      { word: wordsOn(ui, 1).nth(3), share: 0.9, letter: 5 },
    );
    const isTouch = await hasFinger(ui);
    const click = (x: number, y: number) =>
      isTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    await click(to.x, to.y + 200);
    await expect(ui.typing).toHaveCount(0);
    expect(await ui.frame.evaluate(() => getSelection()?.isCollapsed ?? true)).toBe(true);
    await click(to.x, to.y + 200);
    await expect(ui.typing).toBeFocused();
    // On words that are there already, a line is opened by the tool for that.
    await page.keyboard.press('Escape');
    await useTool(ui.frame, 'line');
    await click(from.x, from.y);
    await expect(ui.typing).toHaveCount(0);
    await expect(ui.frame.locator('.line-field input')).toBeFocused();
  });

  test('lies over its picture, on turned pages too @cross', async ({ page }) => {
    await page.setViewportSize(WIDE);
    const ui = await open(page, 'en', fixtureFile('geometry'));
    const lines = goldenWords('geometry');
    const check = async (number: number, turned = false) => {
      const words = lines.filter((word) => word.page === number - 1);
      await expect(wordsOn(ui, number)).toHaveCount(words.length);
      const sheet = await boxOf(ui.sheet(number));
      const [across, down] = pageSizes('geometry')[number - 1] ?? [1, 1];
      const scale = sheet.width / (turned ? down : across);
      for (const [at, { box }] of words.entries()) {
        const [left, top, right, bottom] = box;
        const own = turned ? [down - bottom, left, down - top, right] : [left, top, right, bottom];
        const seen = await boxOf(wordsOn(ui, number).nth(at));
        const [x = 0, y = 0, end = 0, low = 0] = own.map((value) => value * scale);
        expect(Math.abs(seen.x - sheet.x - x)).toBeLessThan(4);
        expect(Math.abs(seen.y - sheet.y - y)).toBeLessThan(4);
        // Each reaches to the next one of its line.
        expect(seen.width - (end - x)).toBeGreaterThan(-4);
        expect(seen.width - (end - x)).toBeLessThan(12);
        expect(seen.height - (low - y)).toBeGreaterThan(-4);
        expect(seen.height - (low - y)).toBeLessThan(12);
      }
    };
    await check(1);
    await scrollTo(ui, 4);
    await check(4);
    await scrollTo(ui, 1);
    await withPages(organiser(ui.frame, 'en'), [1], 'rotate');
    await expect
      .poll(async () => (await boxOf(ui.sheet(1))).width / (await boxOf(ui.sheet(1))).height)
      .toBeGreaterThan(1);
    await check(1, true);
  });
});

test.describe('search', () => {
  for (const locale of own) {
    for (const size of [WIDE, PHONE]) {
      test(`${locale}, ${String(size.width)}: finds words on every page, marks them and goes there @cross`, async ({
        page,
      }) => {
        await page.setViewportSize(size);
        const ui = await open(page, locale, book);
        const frame = await boxOf(page.locator('iframe'));
        await openSearch(ui.frame);
        const field = ui.frame.getByRole('searchbox');
        await expect(field).toBeFocused();
        const said = ui.frame.locator('.reader-said');
        // Without vowel signs, as people type it.
        await page.keyboard.insertText('محمد');
        await expect(said).toHaveText(ui.says('readerFound', { at: 1, count: 1 }));
        await expect(ui.sheet(3)).toHaveClass(/\bstage\b/);
        await expect(ui.sheet(3).locator('.page-found[data-now=true]')).toBeInViewport();
        await expect(field).toBeFocused();

        await field.fill('PAGE');
        await expect(said).toHaveText(ui.says('readerFound', { at: 1, count: 2 }));
        await expect(ui.sheet(1).locator('.page-found[data-now=true]')).toBeInViewport();
        await page.keyboard.press('Enter');
        await expect(said).toHaveText(ui.says('readerFound', { at: 2, count: 2 }));
        await expect(ui.sheet(2).locator('.page-found[data-now=true]')).toBeInViewport();
        await page.keyboard.press('Shift+Enter');
        await expect(said).toHaveText(ui.says('readerFound', { at: 1, count: 2 }));

        await field.fill('nowhere');
        await expect(said).toHaveText(ui.says('readerNone'));
        // The frame says nothing of it, not even by its height.
        expect(await boxOf(page.locator('iframe'))).toEqual(frame);
        await page.keyboard.press('Escape');
        await expect(field).toHaveCount(0);
        await expect(ui.frame.locator('.page-found')).toHaveCount(0);
      });
    }
  }

  test('on a phone lies over no word that it finds, and opening it moves no page', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    const ui = await open(page, 'en', book);
    const before = await boxOf(ui.sheet(1));
    await openSearch(ui.frame);
    await expect(ui.frame.getByRole('searchbox')).toBeFocused();
    expect((await boxOf(ui.sheet(1))).y).toBeCloseTo(before.y, 0);
    await page.keyboard.insertText('Reading');
    const found = ui.sheet(1).locator('.page-found[data-now=true]');
    await expect(found).toBeInViewport();
    const bar = await boxOf(ui.frame.locator('[data-panel=search]'));
    await expect.poll(async () => (await boxOf(found)).y).toBeGreaterThan(bar.y + bar.height);
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await boxOf(ui.sheet(1))).y).toBeCloseTo(before.y, 0);
  });

  test('of a scan says that it has no text', async ({ page }) => {
    await page.setViewportSize(WIDE);
    const ui = await open(page, 'en', fixtureFile('scanned'));
    await openSearch(ui.frame);
    await page.keyboard.insertText('page');
    await expect(ui.frame.locator('.reader-said')).toHaveText(ui.says('readerNoText'));
    await expect(ui.frame.locator('[data-word]')).toHaveCount(0);
  });

  test('goes through 2,000 pages, in their present order', async ({ page }) => {
    await page.setViewportSize(WIDE);
    const ui = await open(page, 'en', pdfFile('long.pdf', 2000));
    await openSearch(ui.frame);
    await page.keyboard.insertText('page 1999 line');
    await expect(ui.frame.locator('[data-page=later]')).toBeVisible();
    await expect(ui.at).toHaveText('Page 1,999 of 2,000', WORK);
  });
});

test('pages of another file are read, copied, searched and linked like all others @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page, 'en', pdfFile('report.pdf', 3));
  await organise(ui);
  await press(ui.tile(1));
  await press(ui.act('add'));
  const chooser = page.waitForEvent('filechooser');
  await press(ui.frame.locator('[role=menu] [data-item=files]'));
  await (await chooser).setFiles([book]);
  // They stand after the first page, and have the numbers after those of the file.
  await expect(ui.tiles).toHaveCount(7, WORK);
  await ui.tile(2).dblclick();
  await expect(ui.at).toHaveText('Page 2 of 7', WORK);
  await expect(ui.sheet(4)).toHaveClass(/\bstage\b/);
  await expect(wordsOn(ui, 4)).toHaveCount(13);
  await expect(wordsOn(ui, 1).first()).toBeAttached();
  await makeSmall(ui);
  await scrollTo(ui, 1);
  // From the page of the file into the one that was added.
  await select(
    ui,
    { word: wordsOn(ui, 1).first(), share: -0.2, letter: 0 },
    { word: wordsOn(ui, 4).nth(5), share: 1.2, letter: 7 },
  );
  expect(await copied(ui)).toMatch(/page 1 line[^]*\nReading this page takes a minute\.$/);

  // A link leads to a page of its own file, by the place where that stands now.
  const link = ui.sheet(4).locator('.page-link').first();
  await expect(link).toHaveAccessibleName(ui.says('readerGoTo', { page: 4 }));
  await press(link);
  await expect(ui.at).toHaveText('Page 4 of 7');
  await expect(ui.sheet(6)).toHaveClass(/\bstage\b/);

  await openSearch(ui.frame);
  const field = ui.frame.getByRole('searchbox');
  const said = ui.frame.locator('.reader-said');
  await field.fill('محمد');
  await expect(said).toHaveText(ui.says('readerFound', { at: 1, count: 1 }));
  await expect(ui.sheet(6).locator('.page-found[data-now=true]')).toBeInViewport();
  // The pages of the file after them are searched too.
  await field.fill('page 3 line 1');
  await expect(ui.sheet(3).locator('.page-found[data-now=true]').first()).toBeInViewport();

  await press(ui.frame.locator('[data-history=undo]'));
  await expect(ui.at).toHaveText(/of 3$/);
  await field.fill('محمد');
  await expect(said).toHaveText(ui.says('readerNone'));
});

for (const size of [WIDE, PHONE])
  test(`${String(size.width)}: the contents lead to their places, also after a page was moved @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const ui = await open(page, 'en', book);
    const frame = await boxOf(page.locator('iframe'));
    await openContents(ui.frame);
    const panel =
      size === WIDE
        ? ui.frame.locator('[data-panel=side]')
        : ui.frame.getByRole('group', { name: ui.says('readerContents') });
    await expect(panel.getByRole('listitem')).toHaveCount(3);
    expect(await boxOf(page.locator('iframe'))).toEqual(frame);
    await press(panel.getByRole('button', { name: 'الفصل الأول' }));
    await expect(ui.sheet(3)).toHaveClass(/\bstage\b/);
    const [view, third] = [await boxOf(ui.view), await boxOf(ui.sheet(3))];
    expect((view.y - third.y) / third.height).toBeGreaterThan(0.4);
    expect((view.y - third.y) / third.height).toBeLessThan(0.5);
    if (size === PHONE) {
      await page.keyboard.press('Escape');
      await expect(panel).toHaveCount(0);
    }

    await withPages(organiser(ui.frame, 'en'), [3], 'delete');
    if (size === PHONE) await openContents(ui.frame);
    await expect(panel.getByRole('listitem')).toHaveCount(3);
    // Its page is gone, and the others have moved up.
    await expect(panel.getByRole('button', { name: 'الفصل الأول' })).toHaveCount(0);
    await expect(panel.getByRole('button', { name: 'القسم الأول' })).toHaveAccessibleName(/3$/);
  });

test('on a phone, a file without contents says so', async ({ page }) => {
  await page.setViewportSize(PHONE);
  const ui = await open(page, 'ar', fixtureFile('text-arabic'));
  await openContents(ui.frame);
  await expect(ui.frame.getByText(ui.says('readerNoContents'))).toBeVisible();
});

for (const locale of own) {
  test(`${locale}: links lead to their page, and an address is only shown @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(WIDE);
    const ui = await open(page, locale, book);
    const links = ui.sheet(1).locator('.page-link');
    // Neither scripts nor programs nor files of the device.
    await expect(links).toHaveCount(4);
    await expect(links.first()).toHaveAccessibleName(ui.says('readerGoTo', { page: 3 }));
    const pagesOpen = page.context().pages().length;
    const web = ui.sheet(1).getByRole('button', {
      name: ui.says('readerAddress', { address: 'https://example.com/a?b=1' }),
    });
    await web.scrollIntoViewIfNeeded();
    await press(web);
    const panel = ui.frame.getByRole('group', { name: ui.says('readerLink'), exact: true });
    await expect(panel).toContainText('https://example.com/a?b=1');
    await press(panel.getByRole('button', { name: ui.says('readerCopy') }));
    await expect(panel.getByRole('status')).toHaveText(ui.t('text.copied'));
    expect(page.context().pages()).toHaveLength(pagesOpen);
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);

    await links.first().scrollIntoViewIfNeeded();
    await press(links.first());
    await expect(ui.sheet(3)).toHaveClass(/\bstage\b/);
    // A click on a link begins no text.
    await expect(ui.typing).toHaveCount(0);
  });
}

test('the whole page or all of the width, with the same place in view @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await scrollTo(ui, 2);
  await expect(ui.sheet(2)).toHaveClass(/\bstage\b/);
  await fitTo(ui, 'fit-page');
  const view = await boxOf(ui.view);
  await expect.poll(async () => (await boxOf(ui.sheet(2))).height).toBeLessThan(view.height);
  const whole = await boxOf(ui.sheet(2));
  expect(whole.y).toBeGreaterThanOrEqual(view.y);
  expect(whole.y + whole.height).toBeLessThanOrEqual(view.y + view.height + 1);
  await expect(ui.at).toHaveText('Page 2 of 4');
  await fitTo(ui, 'fit-width');
  await expect.poll(async () => (await boxOf(ui.sheet(2))).width).toBeGreaterThan(view.width - 60);
  await expect(ui.at).toHaveText('Page 2 of 4');

  // With the keys, and with a wheel, which leaves what is under the pointer there.
  await ui.view.focus();
  await page.keyboard.press('ControlOrMeta+0');
  await expect.poll(async () => (await boxOf(ui.sheet(2))).height).toBeCloseTo(whole.height, 0);
  await page.keyboard.press('ControlOrMeta+=');
  await expect
    .poll(async () => (await boxOf(ui.sheet(2))).height / whole.height)
    .toBeCloseTo(1.5, 1);
  await fitTo(ui, 'fit-width');
  await expect.poll(async () => (await boxOf(ui.sheet(2))).width).toBeGreaterThan(view.width - 60);
  const before = await boxOf(ui.sheet(2));
  const at = { x: before.x + before.width * 0.3, y: view.y + view.height / 2 };
  await page.mouse.move(at.x, at.y);
  await ui.view.evaluate(
    (element, { x, y }) => {
      element.dispatchEvent(
        new WheelEvent('wheel', {
          ...{ clientX: x, clientY: y, deltaY: -120, ctrlKey: true },
          ...{ bubbles: true, cancelable: true },
        }),
      );
    },
    await inFrame(ui, at),
  );
  await expect
    .poll(async () => (await boxOf(ui.sheet(2))).width)
    .toBeGreaterThan(before.width * 1.2);
  const after = await boxOf(ui.sheet(2));
  expect((at.x - after.x) / after.width).toBeCloseTo(0.3, 1);
  expect((at.y - after.y) / after.height).toBeCloseTo((at.y - before.y) / before.height, 1);
});

test('a page opens by itself only while it is still in view', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await ui.view.evaluate(async (view) => {
    view.scrollTop = view.scrollHeight;
    await new Promise((resolve) => {
      view.addEventListener('scroll', resolve, { once: true });
    });
    await new Promise((resolve) => setTimeout(resolve, 40));
    // Back to the start, and so busy that the page at the end would open before anybody hears of it.
    view.scrollTop = 0;
    const until = performance.now() + 200;
    while (performance.now() < until);
  });
  await expect(ui.at).toHaveText('Page 1 of 4');
  await expect(ui.sheet(1)).toHaveClass(/\bstage\b/);
});

test('the keys go through the file, and leave alone what fields and texts need @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  // Wherever the focus is in the tool, such as on a button.
  await ui.button(ui.t('stage.larger')).focus();
  await page.keyboard.press('End');
  await expect(ui.at).toHaveText('Page 4 of 4');
  await page.keyboard.press('Home');
  await expect(ui.at).toHaveText('Page 1 of 4');
  const { height } = await boxOf(ui.view);
  await page.keyboard.press('PageDown');
  await expect
    .poll(() => ui.view.evaluate(({ scrollTop }) => scrollTop))
    .toBeGreaterThan(height * 0.7);
  await page.keyboard.press('PageUp');
  await expect.poll(() => ui.view.evaluate(({ scrollTop }) => scrollTop)).toBeLessThan(5);

  await useTool(ui.frame, 'text');
  await ui.layer.click({ position: { x: 600, y: 300 } });
  await page.keyboard.insertText('Hello');
  await page.keyboard.press('Home');
  await page.keyboard.insertText('Oh, ');
  await expect(ui.typing).toHaveValue('Oh, Hello');
  await expect(ui.at).toHaveText('Page 1 of 4');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toBeFocused();
  // Plus alone makes the text larger, and with Ctrl the page.
  const text = await boxOf(ui.placed);
  const sheet = await boxOf(ui.sheet(1));
  await page.keyboard.press('ControlOrMeta+=');
  await expect
    .poll(async () => (await boxOf(ui.sheet(1))).width)
    .toBeGreaterThan(sheet.width * 1.2);
  const [now, wider] = [await boxOf(ui.placed), await boxOf(ui.sheet(1))];
  expect(now.width / wider.width).toBeCloseTo(text.width / sheet.width, 2);

  await page.keyboard.press('ControlOrMeta+f');
  await expect(ui.frame.getByRole('searchbox')).toBeFocused();
  await page.keyboard.insertText('page');
  await page.keyboard.press('Home');
  await page.keyboard.insertText('a ');
  await expect(ui.frame.getByRole('searchbox')).toHaveValue('a page');
});

// Safari tells of scrolling later than others. Before S45 the last page then opened after the view had left it.
test('the last key counts, also when the browser tells late that the view has moved', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await ui.view.focus();
  await ui.view.evaluate((view) => {
    view.addEventListener(
      'scroll',
      (event) => {
        if (!event.isTrusted) return;
        event.stopImmediatePropagation();
        setTimeout(() => view.dispatchEvent(new Event('scroll')), 200);
      },
      { capture: true },
    );
    // Back to the first page as soon as the last one is named, which is before it opens.
    const said = document.querySelector('.stage-at');
    if (said === null) throw new Error('No page is named');
    const observer = new MutationObserver(() => {
      if (said.textContent !== 'Page 4 of 4') return;
      observer.disconnect();
      view.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      view.dataset['pressed'] = 'true';
    });
    observer.observe(said, { childList: true, characterData: true, subtree: true });
  });
  await page.keyboard.press('End');
  await expect(ui.view).toHaveAttribute('data-pressed', 'true');
  await expect(ui.at).toHaveText('Page 1 of 4');
  await expect(ui.sheet(1)).toHaveClass(/\bstage\b/);
  expect(await ui.view.evaluate(({ scrollTop }) => scrollTop)).toBe(0);
});

test('reading a file sends nothing @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  let ui: Reader | undefined;
  await expectNoNetwork(page, {
    load: async () => {
      ui = await open(page, 'en', book);
    },
    operate: async () => {
      if (ui === undefined) throw new Error('Not loaded');
      await expect(wordsOn(ui, 1)).toHaveCount(13, WORK);
      await openSearch(ui.frame);
      await page.keyboard.insertText('page');
      await expect(ui.frame.locator('.reader-said')).toHaveText('1 of 2');
      await page.keyboard.press('Escape');
      await openContents(ui.frame);
      await press(ui.frame.getByRole('button', { name: 'الفصل الأول' }));
      await expect(ui.sheet(3)).toHaveClass(/\bstage\b/);
    },
  });
});

test.describe('390, with two fingers', () => {
  test.use({ hasTouch: true, viewport: PHONE });

  test('the pages get larger under them', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can be told to touch.');
    const ui = await open(page);
    const { x, y, width, height } = await boxOf(ui.view);
    const before = await boxOf(ui.sheet(1));
    const middle = { x: x + width / 2, y: y + height / 2 };
    const cdp = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', apart = 0) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd'
            ? []
            : [-1, 1].map((side, id) => ({ x: middle.x + (side * apart) / 2, y: middle.y, id })),
      });
    await send('touchStart', 80);
    for (let apart = 90; apart <= 160; apart += 10) await send('touchMove', apart);
    await send('touchEnd');
    await expect
      .poll(async () => (await boxOf(ui.sheet(1))).width)
      .toBeCloseTo(before.width * 2, -1);
    await expect(ui.typing).toHaveCount(0);
  });

  test('two taps make the tapped column as wide as the screen, and two more take it back', async ({
    page,
  }) => {
    const ui = await open(page, 'en', book);
    await expect(wordsOn(ui, 1)).toHaveCount(13);
    const sheet = ui.sheet(1);
    const before = await boxOf(sheet);
    const { x, y } = await spotIn(wordsOn(ui, 1).nth(1));
    const twice = async (at: { readonly x: number; readonly y: number }) => {
      await page.touchscreen.tap(at.x, at.y);
      await page.touchscreen.tap(at.x, at.y);
    };
    await twice({ x, y });
    await expect.poll(async () => (await boxOf(sheet)).width).toBeGreaterThan(before.width * 1.15);
    // What was tapped is still in view, and no word was selected by it.
    await expect(wordsOn(ui, 1).nth(1)).toBeInViewport();
    expect(await ui.frame.evaluate(() => getSelection()?.toString() ?? '')).toBe('');
    await twice({ x: PHONE.width / 2, y });
    await expect.poll(async () => (await boxOf(sheet)).width).toBeCloseTo(before.width, 0);
  });

  test('what a held finger selected is copied, and the tap after that adds nothing', async ({
    page,
  }) => {
    const ui = await open(page, 'en', book);
    await expect(wordsOn(ui, 1)).toHaveCount(13);
    const word = wordsOn(ui, 1).nth(2);
    const { x, y } = await spotIn(word);
    // A held finger chooses one word, also while a tool for the same place is on.
    await useTool(ui.frame, 'line');
    await select(ui, { word, share: 0, letter: 0 }, { word, share: 1, letter: 4 });
    expect(await copied(ui)).toBe('page');
    await page.touchscreen.tap(x, y);
    await expect(ui.typing).toHaveCount(0);
    await expect(ui.frame.locator('.line-field')).toHaveCount(0);
    // The next tap on the same word opens its line.
    await page.touchscreen.tap(x, y);
    await expect(ui.frame.locator('.line-field input')).toBeFocused();
  });
});
