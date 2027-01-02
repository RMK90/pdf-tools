import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createSays, createTranslator, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import { marksPdf, markAuthors, markWords } from '../fixtures/marks.ts';
import { readerPdf, readerText } from '../fixtures/reader.ts';
import { chooseFiles, openTab, openTool, pdfFile, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { controls, download, openPdf, press, pull, tool } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Marks along words, marks that a file has, and the list of them. See docs/tools/edit-pdf-marks.md. */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };

const asPdf = (name: string, bytes: Uint8Array) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(bytes),
});
/** Marks as other programs write them: fixtures/marks.ts. */
const marked = asPdf('marked.pdf', marksPdf());
/** Two pages in English and two in Arabic. */
const book = asPdf('book.pdf', readerPdf());

function editor(frame: Frame, locale: Locale) {
  const ui = controls(frame, locale, ID);
  return {
    ...ui,
    frame,
    t: createTranslator(locale),
    says: createSays(locale, ui.labels.says),
    view: frame.locator('.stage-scroller'),
    strip: frame.locator('.editor-strip'),
    sheet: (number: number) => frame.locator(`.stage-page[data-number="${String(number - 1)}"]`),
    bar: frame.locator('.word-bar'),
    act: (name: string) => frame.locator(`[data-words=${name}]`),
    item: (name: string) => frame.locator(`[data-item="${name}"]`),
    placed: frame.locator('.stage [data-placed]'),
    chosen: frame.locator('.stage [data-placed][data-selected=true], .stage [data-placed]:focus'),
    note: frame.locator('.mark-box textarea'),
    undo: ui.button(createTranslator(locale)('pages.undo')),
    redo: ui.button(createTranslator(locale)('pages.redo')),
  };
}
type Editor = ReturnType<typeof editor>;

async function open(page: Page, locale: Locale = 'en', file = book) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = editor(frame, locale);
  await chooseFiles(frame, [file]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return ui;
}
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};
const wordsOn = (ui: Editor, number: number) => ui.sheet(number).locator('[data-word]');
const hasFinger = (ui: Editor) => ui.frame.evaluate(() => matchMedia('(pointer: coarse)').matches);

/** From the beginning of a word to the end of another: with the mouse, or as the handles of a phone do. */
async function select(ui: Editor, from: Locator, to: Locator) {
  await expect(from).toBeVisible();
  await expect(to).toBeVisible();
  const isRtl = (word: Locator) =>
    word.evaluate((element) => /[\u0590-\u08ff]/.test(element.textContent));
  if (!(await hasFinger(ui))) {
    const [start, end] = [await boxOf(from), await boxOf(to)];
    const spot = (box: typeof start, share: number) => ({
      x: box.x + box.width * share,
      y: box.y + box.height / 2,
    });
    await pull(
      ui.frame.page(),
      spot(start, (await isRtl(from)) ? 0.98 : 0.02),
      // The space behind the word belongs to its box.
      spot(end, (await isRtl(to)) ? 0.08 : 0.92),
    );
    return;
  }
  await ui.view.focus();
  await from.evaluate((word) => getSelection()?.collapse(word.firstChild, 0));
  await to.evaluate((word) => {
    if (word.firstChild !== null)
      getSelection()?.extend(word.firstChild, word.textContent.trimEnd().length);
  });
}
async function mark(ui: Editor, name: string, from: Locator, to = from) {
  await select(ui, from, to);
  await press(ui.act(name));
  await expect(ui.bar).toHaveCount(0);
}
async function save(page: Page, ui: Editor): Promise<mupdf.PDFDocument> {
  const close = ui.strip.locator('[data-close]');
  if ((await close.count()) > 0) await press(close);
  await press(ui.start);
  await expect(resultLink(ui.frame)).toBeVisible(WORK);
  return openPdf((await download(page, resultLink(ui.frame))).bytes);
}
const marksOn = (pdf: mupdf.PDFDocument, number: number) =>
  pdf.loadPage(number - 1).getAnnotations();
/** What is written inside of the four corners that a mark names, line by line. */
function wordsUnder(pdf: mupdf.PDFDocument, number: number, mark: mupdf.PDFAnnotation) {
  const letters: { readonly letter: string; readonly x: number; readonly y: number }[] = [];
  pdf
    .loadPage(number - 1)
    .toStructuredText('preserve-whitespace')
    .walk({
      onChar(letter, _origin, _font, _size, quad) {
        const [a, b, c, d, e, f, g, h] = quad;
        letters.push({ letter, x: (a + c + e + g) / 4, y: (b + d + f + h) / 4 });
      },
    });
  return mark.getQuadPoints().map(([a, b, c, d, e, f, g, h]) => {
    const [xs, ys] = [
      [a, c, e, g],
      [b, d, f, h],
    ];
    return letters
      .filter(
        ({ x, y }) =>
          x > Math.min(...xs) && x < Math.max(...xs) && y > Math.min(...ys) && y < Math.max(...ys),
      )
      .map(({ letter }) => letter)
      .join('')
      .trim();
  });
}
const isApart = (a: { x: number; y: number; width: number; height: number }, b: typeof a, by = 0) =>
  a.x + a.width <= b.x ||
  b.x + b.width <= a.x ||
  a.y + a.height + by <= b.y + 0.5 ||
  b.y + b.height + by <= a.y + 0.5;

for (const locale of own) {
  for (const size of [WIDE, PHONE]) {
    test(`${locale}, ${String(size.width)}: a first visit selects words, highlights them and saves @cross`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      let ui!: Editor;
      await expectNoNetwork(page, {
        async load() {
          ui = await open(page, locale);
        },
        async operate() {
          const words = wordsOn(ui, 1);
          await select(ui, words.nth(1), words.nth(2));
          await expect(ui.bar).toBeVisible();
          await expect(ui.bar.getByRole('button')).toHaveCount(5);
          // Near the words, over none of them, and inside of the view.
          const [bar, view] = [await boxOf(ui.bar), await boxOf(ui.view)];
          for (const at of [1, 2]) expect(isApart(bar, await boxOf(words.nth(at)))).toBe(true);
          expect(bar.x).toBeGreaterThanOrEqual(view.x);
          expect(bar.x + bar.width).toBeLessThanOrEqual(view.x + view.width + 0.5);
          await press(ui.act('highlight'));
          await expect(ui.bar).toHaveCount(0);
          await expect(ui.placed).toHaveAccessibleName(
            ui.says('markNamed', { kind: ui.says('commentHighlight'), text: 'this page' }),
          );
          await expect(ui.item('remove')).toBeVisible();
          const pdf = await save(page, ui);
          const [only, ...others] = marksOn(pdf, 1);
          expect(others).toEqual([]);
          expect(only?.getType()).toBe('Highlight');
          expect(only && wordsUnder(pdf, 1, only)).toEqual(['this page']);
        },
      });
    });
  }
}

test.describe('the bar', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(WIDE);
  });

  test('marks lines and pages in one go, and one undo takes it back @cross', async ({ page }) => {
    const ui = await open(page);
    await select(ui, wordsOn(ui, 1).nth(6), wordsOn(ui, 1).nth(7));
    // On to the next page, whose words follow.
    await ui.view.evaluate((view) => {
      view.scrollTop = view.scrollHeight * 0.25;
    });
    await expect(wordsOn(ui, 2)).toHaveCount(6);
    await wordsOn(ui, 2)
      .nth(2)
      .evaluate((word) => {
        if (word.firstChild !== null) getSelection()?.extend(word.firstChild, 4);
      });
    await press(ui.act('underline'));
    await expect(ui.undo).toBeEnabled();
    await press(ui.undo);
    await expect(ui.placed).toHaveCount(0);
    await press(ui.redo);
    const pdf = await save(page, ui);
    const [first, second] = [marksOn(pdf, 1), marksOn(pdf, 2)];
    expect([...first, ...second].map((one) => one.getType())).toEqual(['Underline', 'Underline']);
    expect(first.flatMap((one) => wordsUnder(pdf, 1, one))).toEqual([readerText.english[1]]);
    expect(second.flatMap((one) => wordsUnder(pdf, 2, one))).toEqual(['A wide page']);
  });

  test('Arabic lines are marked from right to left @cross', async ({ page }) => {
    const ui = await open(page, 'ar');
    await ui.view.evaluate((view) => {
      view.scrollTop = view.scrollHeight * 0.5;
    });
    await expect(wordsOn(ui, 3)).toHaveCount(13);
    await wordsOn(ui, 3).first().scrollIntoViewIfNeeded();
    await mark(ui, 'strike', wordsOn(ui, 3).nth(1), wordsOn(ui, 3).nth(4));
    const pdf = await save(page, ui);
    const [only] = marksOn(pdf, 3);
    expect(only?.getType()).toBe('StrikeOut');
    const quads = only?.getQuadPoints() ?? [];
    expect(quads).toHaveLength(2);
    // The first line from its second word to its left end, and the second one from its right end.
    const [first, second] = quads.map(([a, , b]) => [Math.min(a, b), Math.max(a, b)] as const);
    expect(first?.[0]).toBeCloseTo(60, 0);
    expect(second?.[0]).toBeGreaterThan(61);
    expect(second?.[1]).toBeGreaterThan(first?.[1] ?? 0);
  });

  test('a note goes with the words, and is chosen and changed by a click @cross', async ({
    page,
  }) => {
    const ui = await open(page);
    await mark(ui, 'note', wordsOn(ui, 1).nth(7), wordsOn(ui, 1).nth(8));
    await expect(ui.note).toBeFocused();
    await page.keyboard.insertText('Is it?');
    await page.keyboard.press('Escape');
    await expect(ui.placed).toBeFocused();
    await expect(ui.placed).toHaveAccessibleName('Highlight: Is it?');
    // A click beside it leaves it, and one on it chooses it again.
    const words = await boxOf(wordsOn(ui, 1).nth(8));
    const click = async (x: number, y: number) =>
      (await hasFinger(ui)) ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    await click(words.x + 20, words.y + 120);
    await expect(ui.note).toHaveCount(0);
    await expect(ui.item('remove')).toHaveCount(0);
    await click(words.x + 10, words.y + words.height / 2);
    await expect(ui.note).toHaveValue('Is it?');
    await expect(ui.frame.locator('.item-tools strong')).toHaveText(ui.says('commentHighlight'));
    await ui.frame.locator('.item-tools label:has(input[value=green])').click();
    const pdf = await save(page, ui);
    const [only] = marksOn(pdf, 1);
    expect(only?.getContents()).toBe('Is it?');
    expect(only?.getColor().map((part) => Math.round(part * 100))).toEqual([69, 96, 65]);
    // Nobody is named.
    expect(only?.getObject().get('T').isNull()).toBe(true);
  });

  test('copies what is selected, and leaves it selected @cross', async ({ page }) => {
    const ui = await open(page);
    await select(ui, wordsOn(ui, 1).nth(0), wordsOn(ui, 1).nth(2));
    await expect(ui.act('copy')).toBeVisible();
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
    await press(ui.act('copy'));
    expect(await text.evaluate(({ now }) => now)).toBe('Reading this page');
    expect(await ui.frame.evaluate(() => getSelection()?.isCollapsed)).toBe(false);
  });

  test('works with the keyboard alone @cross', async ({ page }) => {
    const ui = await open(page);
    await expect(wordsOn(ui, 1)).toHaveCount(13);
    await ui.view.focus();
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowDown']) {
      await page.keyboard.press(`Shift+${key}`);
    }
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(ui.bar).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(ui.act('highlight')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(ui.act('strike')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(ui.placed).toBeFocused();
    await expect(ui.placed).toHaveAccessibleName(
      /^Strikethrough: Reading this page takes a minute\. ?\s?Every/,
    );
    await page.keyboard.press('Delete');
    await expect(ui.placed).toHaveCount(0);
  });

  test('goes away with the selection, and a click on marked words opens their line', async ({
    page,
  }) => {
    const ui = await open(page);
    await mark(ui, 'highlight', wordsOn(ui, 1).nth(0), wordsOn(ui, 1).nth(1));
    const word = await boxOf(wordsOn(ui, 1).nth(0));
    const click = async () =>
      (await hasFinger(ui))
        ? page.touchscreen.tap(word.x + 9, word.y + word.height / 2)
        : page.mouse.click(word.x + 9, word.y + word.height / 2);
    // It is chosen already, so the click is for the words.
    await click();
    await expect(ui.frame.locator('.line-field input')).toBeFocused();
  });
});

test('a mark turns with its page, and is in its place in a file with turned pages', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page, 'en', pdfFile('report.pdf', 2));
  const words = wordsOn(ui, 1);
  await mark(ui, 'highlight', words.nth(0), words.nth(1));
  await openTab(ui.frame, 'pages');
  await press(ui.button(ui.t('pages.rotateRight')));
  await expect
    .poll(async () => {
      const box = await boxOf(ui.frame.locator('.stage [data-placed]'));
      return box.height > box.width;
    })
    .toBe(true);
  const pdf = await save(page, ui);
  const [only] = marksOn(pdf, 1);
  expect(only && wordsUnder(pdf, 1, only).join('').length).toBeGreaterThan(3);
});

/** A mark of the file, by the beginning of its name. */
const fileMark = (ui: Editor, name: string) =>
  ui.frame.locator(`.stage [data-placed][aria-label^="${name}"]`);
/** Clicks on the page, in points from its upper left corner as the file has it. */
async function clickAt(ui: Editor, x: number, y: number, number = 1) {
  const sheet = ui.sheet(number);
  const box = await boxOf(sheet);
  const scale = box.width / 595;
  const at = [box.x + x * scale, box.y + y * scale] as const;
  if (await hasFinger(ui)) await ui.frame.page().touchscreen.tap(...at);
  else await ui.frame.page().mouse.click(...at);
}
/** The colour of the page where a mark was, without what lies over it. */
const pictureAt = (ui: Editor, x: number, y: number) =>
  ui.sheet(1).evaluate(
    (sheet, [x = 0, y = 0]) => {
      const canvas = sheet.querySelector<HTMLCanvasElement>('.page-picture canvas');
      const scale = (canvas?.width ?? 0) / 595;
      const pixel = canvas?.getContext('2d')?.getImageData(x * scale, y * scale, 1, 1).data ?? [];
      return Array.from(pixel).slice(0, 3);
    },
    [x, y],
  );

test.describe('a mark that the file has', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(WIDE);
  });

  test('is chosen by a click, moved, and seen once @cross', async ({ page }) => {
    const ui = await open(page, 'en', marked);
    await expect(fileMark(ui, 'Box')).toBeAttached();
    // What it frames is free, its line is not.
    await clickAt(ui, 350, 183);
    const frame = fileMark(ui, 'Box');
    await expect(frame).toBeFocused();
    await expect(ui.note).toHaveValue(markWords.box);
    // The page is drawn without it, and it is shown by itself.
    await expect(frame.locator('canvas')).toBeVisible();
    await expect.poll(() => pictureAt(ui, 303, 210)).toEqual([255, 255, 255]);
    const before = await boxOf(frame);
    // Ten pixels at 100 % each, which are 7.5 points.
    for (let step = 0; step < 4; step++) await page.keyboard.press('Shift+ArrowDown');
    for (let step = 0; step < 2; step++) await page.keyboard.press('Shift+ArrowLeft');
    const after = await boxOf(frame);
    expect(after.y).toBeGreaterThan(before.y + 30);
    expect(after.x).toBeLessThan(before.x - 10);
    const pdf = await save(page, ui);
    const moved = marksOn(pdf, 1).find((one) => one.getType() === 'Square');
    const [x, y] = moved?.getBounds() ?? [];
    expect(Math.round(x ?? 0)).toBe(285);
    expect(Math.round(y ?? 0)).toBe(242);
    expect(moved?.getAuthor()).toBe(markAuthors.second);
  });

  test('is pulled with the mouse or a finger once it is chosen', async ({ page }) => {
    const ui = await open(page, 'en', marked);
    await expect(fileMark(ui, 'Note')).toBeAttached();
    await clickAt(ui, 508, 130);
    const note = fileMark(ui, 'Note');
    await expect(note.locator('canvas')).toBeVisible();
    const from = await boxOf(note);
    const middle = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
    await pull(page, middle, { x: middle.x - 90, y: middle.y + 120 });
    await expect.poll(async () => Math.round((await boxOf(note)).x - from.x)).toBe(-90);
    await press(ui.undo);
    await expect.poll(async () => Math.round((await boxOf(note)).x - from.x)).toBe(0);
  });

  test('gets another colour, other words, or goes, and undo brings it back @cross', async ({
    page,
  }) => {
    const ui = await open(page, 'en', marked);
    await expect(fileMark(ui, 'Highlight')).toBeAttached();
    await clickAt(ui, 100, 57);
    await expect(ui.note).toHaveValue(markWords.highlight);
    const box = ui.frame.locator('.mark-box');
    await expect(box).toContainText(markAuthors.first);
    await expect(box).toContainText('May 17, 2024');
    await expect(box).toContainText(markWords.reply);
    await ui.frame.locator('.item-tools label:has(input[value=blue])').click();
    await expect.poll(() => pictureAt(ui, 100, 52)).toEqual([255, 255, 255]);
    await press(ui.item('note'));
    await expect(ui.note).toBeFocused();
    await expect(box).toContainText(ui.says('commentNameGoes'));
    await ui.note.fill('It is right.');
    // The words are nobody's now.
    await expect(box.locator('.mark-written')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await clickAt(ui, 508, 130);
    await press(ui.item('remove'));
    await expect(fileMark(ui, 'Note')).toHaveCount(0);
    await press(ui.undo);
    await expect(fileMark(ui, 'Note')).toHaveCount(1);
    await press(ui.redo);
    const pdf = await save(page, ui);
    const all = marksOn(pdf, 1);
    expect(all.map((one) => one.getContents())).not.toContain(markWords.note);
    const mark = all.find((one) => one.getType() === 'Highlight');
    expect(mark?.getContents()).toBe('It is right.');
    expect(mark?.getColor().map((part) => Math.round(part * 100))).toEqual([65, 86, 100]);
    expect(mark?.getObject().get('T').isNull()).toBe(true);
  });

  test('of a kind that the editor does not make can only be removed', async ({ page }) => {
    const ui = await open(page, 'en', marked);
    await expect(fileMark(ui, 'Text box')).toBeAttached();
    await clickAt(ui, 100, 330);
    await expect(fileMark(ui, 'Text box')).toBeFocused();
    await expect(ui.item('note')).toHaveCount(0);
    await expect(ui.frame.locator('.item-tools')).toContainText(ui.says('commentFixed'));
    await press(ui.item('remove'));
    const pdf = await save(page, ui);
    expect(marksOn(pdf, 1).map((one) => one.getType())).not.toContain('FreeText');
  });
});

for (const locale of own) {
  for (const size of [WIDE, PHONE]) {
    test(`${locale}, ${String(size.width)}: the list names every mark by page, and a click goes there @cross`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      let ui!: Editor;
      await expectNoNetwork(page, {
        async load() {
          ui = await open(page, locale, marked);
        },
        async operate() {
          const list = ui.frame.locator('[data-panel=comments]');
          const openList = async () => {
            if (size === PHONE) await press(ui.frame.locator('[data-reader=view]'));
            await press(ui.frame.locator('[data-reader=comments]'));
          };
          await openList();
          await expect(list.locator('[data-comment]')).toHaveCount(13);
          await expect(list.locator('h3')).toHaveCount(3);
          await expect(list).toContainText(markWords.reply);
          await expect(list).toContainText(ui.says('commentHidden'));
          await press(list.locator('section').nth(1).locator('[data-comment=note]'));
          await expect(ui.sheet(2)).toHaveClass(/\bstage\b/);
          await expect(ui.note).toHaveValue(markWords.note);
          await expect(ui.item('remove')).toBeVisible();
          await press(ui.item('remove'));
          if (size === PHONE) await openList();
          await expect(list.locator('[data-comment]')).toHaveCount(12);
          await press(list.locator('[data-reader=close]'));
          const pdf = await save(page, ui);
          expect(marksOn(pdf, 2)).toHaveLength(1);
        },
      });
    });
  }
}

test('has no accessibility problems @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await select(ui, wordsOn(ui, 1).nth(1), wordsOn(ui, 1).nth(2));
  await expect(ui.bar).toBeVisible();
  const check = async () => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);
  };
  await check();
  await press(ui.act('note'));
  await expect(ui.note).toBeFocused();
  await check();
});
