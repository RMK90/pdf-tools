import { expect, test, type Page } from '@playwright/test';
import { otherLocales, toolLocales } from './site.ts';
import * as mupdf from 'mupdf';
import { press, useTool } from './frame.ts';
import { fromMore } from './editor-ui.ts';
import { letter } from './line-ui.ts';
import { expectInsideWindow, expectTargets } from './screen-measures.ts';
import {
  book,
  boxOf,
  KINDS,
  middleOf,
  open,
  PHONE,
  place,
  WIDE,
  wordBar,
  wordsOn,
  type Ui,
} from './things-ui.ts';

/**
 * What is chosen is one thing, or words: one bar, and "Delete" for what is seen chosen. And the strip of a phone,
 * which has room for all that it holds. See "One thing at a time" in docs/tools/edit-pdf-marks.md.
 */

/** Pulls over words of the first line, or over others. */
async function pullOver(ui: Ui, from: number, to: number) {
  const { page } = ui;
  const [start, end] = [await boxOf(wordsOn(ui).nth(from)), await boxOf(wordsOn(ui).nth(to))];
  await page.mouse.move(start.x + 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width * 0.85, end.y + end.height / 2, { steps: 6 });
  await page.mouse.up();
}
/** As a phone does it after a long press, which no test can make. */
const selectAsPhone = (ui: Ui, from: number, to: number) =>
  ui.frame.evaluate(
    ([first, last]) => {
      const words = document.querySelectorAll('.stage-page[data-number="0"] [data-word]');
      const [start, end] = [words[first ?? 0]?.firstChild, words[last ?? 0]?.firstChild];
      if (start && end) getSelection()?.setBaseAndExtent(start, 0, end, 2);
    },
    [from, to],
  );
const selected = (ui: Ui) => ui.frame.evaluate(() => getSelection()?.toString().trim() ?? '');

const OTHERS = ['mark', 'note', 'shape'] as const;
const ALL = [...KINDS, ...OTHERS];
/** One of each kind, chosen, below the words of the page. */
async function placeAny(ui: Ui, kind: (typeof ALL)[number], isPhone: boolean) {
  const { frame } = ui;
  await expect(wordsOn(ui)).toHaveCount(13);
  if (kind === 'mark') {
    if (isPhone) await selectAsPhone(ui, 0, 1);
    else await pullOver(ui, 0, 1);
    await press(wordBar(ui).locator('[data-action=highlight]'));
  } else if (kind === 'note' || kind === 'shape') {
    if (isPhone) await fromMore(frame, kind);
    else await useTool(frame, kind);
    await ui.view.press('Enter');
  } else
    await place(ui, kind, isPhone && kind !== 'text' ? 'finger' : isPhone ? 'keyboard' : 'mouse');
  await expect(ui.chosen).toHaveCount(1);
  await expect(ui.bar).toHaveCount(1);
  // The keys are for it a moment later, and nobody selects words before that.
  await expect
    .poll(() =>
      frame.evaluate(() => document.activeElement?.closest('[data-placed], .note-box') != null),
    )
    .toBe(true);
}

for (const [name, viewport] of Object.entries({ wide: WIDE, phone: PHONE }))
  test.describe(name, () => {
    const isPhone = name === 'phone';
    test.use({ viewport, hasTouch: isPhone });
    for (const kind of ALL)
      test(`words or a thing are chosen, and never both: ${kind} @cross`, async ({ page }) => {
        const ui = await open(page, book);
        await placeAny(ui, kind, isPhone);
        // Of the other line, if the mark is on the first. The bar lies below the words, and over no mark above.
        const [from, to] = kind === 'mark' ? [9, 11] : [0, 1];
        const select = () => (isPhone ? selectAsPhone : pullOver)(ui, from, to);
        await select();
        await expect(wordBar(ui)).toBeVisible();
        await expect(ui.bar).toHaveCount(1);
        await expect(ui.chosen).toHaveCount(0);
        for (const key of ['Delete', 'Backspace']) await page.keyboard.press(key);
        await expect(ui.placed).toHaveCount(1);
        expect(await selected(ui)).toContain(kind === 'mark' ? 'can' : 'Reading');
        // And the other way round. Of a shape only its line can be pressed.
        const { x, y, width, height } = await boxOf(ui.placed);
        const at = { x: kind === 'shape' ? x + 1 : x + width / 2, y: y + height / 2 };
        const go = () =>
          isPhone ? page.touchscreen.tap(at.x, at.y) : page.mouse.click(at.x, at.y);
        await go();
        await expect(wordBar(ui)).toHaveCount(0);
        expect(await selected(ui)).toBe('');
        // A mark lies below the words, where the first press lets go of them.
        if (kind === 'mark') await go();
        await expect(ui.chosen).toHaveCount(1);
        await expect(ui.bar).toHaveCount(1);
        await ui.placed.focus();
        await page.keyboard.press('Delete');
        await expect(ui.placed).toHaveCount(0);
      });
  });

test.describe('with a line that is being changed', () => {
  test.use({ viewport: WIDE });
  test('there is one bar too, whatever is selected', async ({ page }) => {
    const ui = await open(page, letter());
    await useTool(ui.frame, 'line');
    // The words lie over it, and hand the press on.
    const line = await middleOf(ui.frame.locator('.line').first());
    await page.mouse.click(line.x, line.y);
    await expect(ui.bar).toHaveCount(1);
    const last = (await wordsOn(ui).count()) - 1;
    await pullOver(ui, last - 1, last);
    await expect(wordBar(ui)).toBeVisible();
    await expect(ui.bar).toHaveCount(1);
  });
});

/** The pixels of a place on the screen, with the picture of the page away: of the band alone. */
async function pixelsOf(page: Page, clip: { x: number; y: number; width: number; height: number }) {
  const shot = new mupdf.Image(new Uint8Array(await page.screenshot({ clip }))).toPixmap();
  const [stride, all] = [shot.getStride(), shot.getPixels()];
  // With or without transparency, as the browser writes it.
  const parts = stride / shot.getWidth();
  const rows: number[][] = [];
  for (let y = 0; y < shot.getHeight(); y++)
    rows.push(Array.from({ length: shot.getWidth() }, (_, x) => all[y * stride + x * parts] ?? 0));
  return rows;
}

for (const [name, viewport] of Object.entries({ wide: WIDE, phone: PHONE }))
  test(`selected words are one even band, without seams: ${name} @cross`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const ui = await open(page, letter());
    await expect(wordsOn(ui).first()).toBeAttached();
    // All words of the first line that has four.
    const line = await ui.frame.evaluate(() => {
      const words = Array.from(
        document.querySelectorAll('.stage-page[data-number="0"] [data-word]'),
      );
      const tops = words.map((word) => Math.round(word.getBoundingClientRect().top / 4));
      const from = tops.findIndex((top, at) => tops[at + 3] === top && tops[at + 4] !== undefined);
      return [from, from + 3] as const;
    });
    expect(line[0]).toBeGreaterThanOrEqual(0);
    await selectAsPhone(ui, ...line);
    await expect(wordBar(ui)).toBeVisible();
    await ui.frame.evaluate(() => {
      const others = '.stage-page canvas, .stage-page img, .part-floating-bar';
      for (const one of document.querySelectorAll<HTMLElement>(others)) one.style.opacity = '0';
    });
    const [first, last] = [
      await boxOf(wordsOn(ui).nth(line[0])),
      await boxOf(wordsOn(ui).nth(line[1] - 1)),
    ];
    const clip = {
      ...{ x: Math.ceil(first.x) + 2, y: Math.ceil(first.y) + 2 },
      width: Math.floor(last.x + last.width - first.x) - 6,
      height: Math.floor(first.height) - 5,
    };
    await expect
      .poll(async () => {
        const values = (await pixelsOf(page, clip)).flat();
        const [least, most] = [Math.min(...values), Math.max(...values)];
        return { isSeen: most < 200, isEven: most - least <= 2 };
      })
      .toEqual({ isSeen: true, isEven: true });
  });

test.describe('the strip at 390', () => {
  test.use({ viewport: PHONE, hasTouch: true });
  const strips = [
    ...[...toolLocales, ...otherLocales].map((locale) => ({ locale, width: PHONE.width })),
    // Many phones are this narrow, and some old ones are narrower.
    ...[360, 320].flatMap((width) =>
      (['en', 'ar', 'fr'] as const).map((locale) => ({ locale, width })),
    ),
  ];
  for (const { locale, width } of strips)
    test(`has room for all of it: ${locale}, ${String(width)}`, async ({ page }) => {
      await page.setViewportSize({ ...PHONE, width });
      const ui = await open(page, undefined, locale);
      const strip = ui.frame.locator('.tool-settings .part-options');
      const expectRoom = async (name: string) => {
        await expect(strip).toBeVisible();
        const beyond = () =>
          strip.evaluate((all) =>
            [all, ...all.querySelectorAll('.part-options-own')]
              .map((one) => one.scrollWidth - one.clientWidth)
              .filter((by) => by > 0),
          );
        await expect.poll(beyond, { message: `${locale}, ${name}: to be pulled` }).toEqual([]);
        for (const control of await strip.locator('button, label').all())
          await expectInsideWindow(control, `${locale}, ${name}`);
        await expectTargets(strip);
      };
      // Nor is a name in the bar below it cut off.
      const cut = await ui.frame
        .locator('.part-bottom-bar .part-tool')
        .evaluateAll((all) =>
          all.filter((one) => one.scrollWidth > one.clientWidth).map((one) => one.textContent),
        );
      expect(cut).toEqual([]);
      await useTool(ui.frame, 'highlight');
      for (const kind of ['highlight', 'underline', 'strike', 'pen']) {
        await press(strip.locator(`label:has(input[value=${kind}])`));
        await expect(strip.locator(`input[value=${kind}]`)).toBeChecked();
        await expectRoom(kind);
      }
      await useTool(ui.frame, 'text');
      await expectRoom('text');
      for (const id of ['shape', 'note', 'line']) {
        await fromMore(ui.frame, id);
        await expectRoom(id);
      }
    });

  test('a dot holds every colour, the thickness and the fill @cross', async ({ page }) => {
    const ui = await open(page);
    const settings = ui.frame.locator('.tool-settings');
    const dot = settings.locator('[data-pick=look]');
    const sheet = ui.frame.locator('.look-sheet');
    const colourOf = () =>
      dot.locator('.part-dot-face').evaluate((face) => getComputedStyle(face).backgroundColor);
    await fromMore(ui.frame, 'shape');
    await expect(dot).toHaveAccessibleName('Colour · Thickness · Fill');
    const before = await colourOf();
    await press(dot);
    await expect(sheet).toBeVisible();
    await expectTargets(sheet);
    for (const value of ['blue', 'thick', 'yellow'])
      await press(sheet.locator(`label:has(input[value=${value}])`).first());
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await expect(dot).toBeFocused();
    expect(await colourOf()).not.toBe(before);
    await ui.view.press('Enter');
    await expect(ui.chosen).toHaveCount(1);
    await expect(ui.bar.locator('input[value=blue]')).toBeChecked();
    await expect(ui.sheet.locator('.placed-drawing [fill^=rgb]')).toHaveCount(1);
  });

  test('on a narrow phone a dot holds the colours of a mark', async ({ page }, info) => {
    await page.setViewportSize({ ...PHONE, width: 360 });
    const ui = await open(page, book);
    await useTool(ui.frame, 'highlight');
    const dot = ui.frame.locator('.tool-settings [data-pick=look]');
    const sheet = ui.frame.locator('.look-sheet');
    await press(dot);
    await expect(sheet.locator('.part-dot')).toHaveCount(4);
    await expectTargets(sheet);
    await press(sheet.locator('label:has(input[value=pink])'));
    await page.screenshot({ path: info.outputPath('sheet.png') });
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await placeAny(ui, 'mark', true);
    await page.screenshot({ path: info.outputPath('mark.png') });
    await expect(ui.bar.locator('input[value=pink]')).toBeChecked();
  });

  test('the fourth colour of a mark is in its bar, and then in the strip too', async ({ page }) => {
    const ui = await open(page, book);
    await placeAny(ui, 'mark', true);
    await expect(ui.bar.locator('.part-dot')).toHaveCount(4);
    await press(ui.bar.locator('label:has(input[value=pink])'));
    await useTool(ui.frame, 'highlight');
    const dots = ui.frame.locator('.tool-settings .part-dot');
    await expect(dots).toHaveCount(3);
    await expect(dots.last().locator('input')).toHaveValue('pink');
    await expect(dots.last().locator('input')).toBeChecked();
  });
});
