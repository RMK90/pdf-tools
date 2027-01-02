import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { photoJpeg } from '../fixtures/pictures.ts';
import { readQr } from '../fixtures/qr-reader.ts';
import { draw } from './draw.ts';
import {
  chooseFiles,
  expectTool,
  expectWork,
  fixtureFile,
  openTool,
  pdfFile,
  resultLink,
  saveButton,
  saveFile,
  toolPages,
  useTool,
} from './frame.ts';
import { movePages, withPages } from './editor-ui.ts';
import { orderOf, organise, organiser } from './organise-ui.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, pull, swipe, tool } from './pages-ui.ts';
import { expectNothingMoves, expectTargets } from './screen-measures.ts';
import { toolLocales } from './site.ts';

/** Drawing on the pages, in the editor. See docs/tools/edit-pdf-draw.md. */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const SHAPES = ['box', 'oval', 'line', 'arrow'];
type Spot = readonly [x: number, y: number];

function editor(frame: Frame, locale: Locale) {
  const t = createTranslator(locale);
  return {
    ...organiser(frame, locale),
    /** Of the tool that is on, or of the thing that is chosen. */
    settings: frame.locator('.tool-settings'),
    bar: frame.locator('.part-floating-bar'),
    sheetOf: (name: string) => frame.locator(`[data-sheet=${name}]`),
    hint: frame.locator('.part-hint'),
    stage: frame.locator('.stage-scroller'),
    paper: frame.locator('.stage'),
    layer: frame.locator('.draw-layer'),
    placed: frame.locator('.stage [data-placed]'),
    lines: frame.locator('.placed-drawing path:first-child'),
    note: frame.locator('.note-box textarea'),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    link: frame.locator('[data-sheet=code] input'),
    problem: frame.locator(':is([data-sheet] [role=alert], .editor-alert):not(:empty)'),
    act: (name: string) => frame.locator(`[data-action="${name}"]`),
    item: (name: string) => frame.locator(`[data-item="${name}"]`),
    undo: frame.locator('[data-history=undo]').first(),
    redo: frame.locator('[data-history=redo]').first(),
  };
}
type Editor = ReturnType<typeof editor>;

async function open(page: Page, locale: Locale = 'en', pages = 2) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = editor(frame, locale);
  await chooseFiles(frame, [pdfFile('report.pdf', pages)]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  await useTool(frame, 'draw');
  return ui;
}

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};
/** Chooses a tool, or a shape and its tool, by the names of the file. */
async function choose(ui: Editor, name: string) {
  if (SHAPES.includes(name)) {
    await useTool(ui.frame, 'shape');
    await press(ui.settings.locator(`label:has(input[value="${name}"])`));
    await expect(ui.settings.locator(`input[value="${name}"]`)).toBeChecked();
    return;
  }
  await useTool(ui.frame, { pen: 'draw', code: 'qr' }[name] ?? name);
}
/** One of the choices that open at a button, in the settings of a tool or the bar of a thing. */
async function pick(ui: Editor, name: 'thickness' | 'fill', value: string) {
  // The strip of a phone has all of them behind one dot.
  const look = ui.settings.locator('[data-pick=look]');
  if ((await look.count()) > 0) {
    await press(look);
    await press(ui.frame.locator(`.look-sheet label:has(input[value="${value}"])`).first());
    await ui.frame.page().keyboard.press('Escape');
    return;
  }
  await press(ui.frame.locator(`[data-pick=${name}]`).first());
  await press(ui.frame.locator(`[data-item="${value}"]`));
}
/** Pixels from the top left corner of the page that is open. */
async function drag(page: Page, ui: Editor, from: Spot, to: Spot) {
  // To choose one of many options, the browser of a test scrolls the whole site.
  await draw(ui.stage);
  const { x, y } = await boxOf(ui.paper);
  await pull(page, { x: x + from[0], y: y + from[1] }, { x: x + to[0], y: y + to[1] });
}
async function save(page: Page, ui: Editor) {
  await saveFile(ui.frame);
  return download(page, resultLink(ui.frame));
}

/** Nothing here can get at more than the plain entries of the file. */
function annotations(pdf: mupdf.PDFDocument, page = 0) {
  const all: { type: string; keys: string[]; says: string | undefined; entry: mupdf.PDFObject }[] =
    [];
  pdf
    .findPage(page)
    .get('Annots')
    .forEach((entry) => {
      const keys: string[] = [];
      entry.forEach((_value, key) => keys.push(String(key)));
      const says = entry.get('Contents');
      all.push({
        type: entry.get('Subtype').asName(),
        keys: keys.sort(),
        says: says.isNull() ? undefined : says.asString(),
        entry,
      });
    });
  return all;
}
const typesOf = (pdf: mupdf.PDFDocument, page = 0) =>
  annotations(pdf, page).map(({ type }) => type);

/** The letters in the pictures of what was drawn. */
function lettersOf(pdf: mupdf.PDFDocument) {
  const page = pdf.loadPage(0);
  return page
    .getAnnotations()
    .map((one) => one.toDisplayList().toStructuredText('').asText())
    .join(' ');
}

/** What a phone reads that is held over the saved page. */
function scan(pdf: mupdf.PDFDocument, page = 0) {
  const picture = pdf
    .loadPage(page)
    .toPixmap([3, 0, 0, 3, 0, 0], mupdf.ColorSpace.DeviceRGB, false, true);
  const pixels = picture.getPixels().slice();
  const [width, height, stride, parts] = [
    picture.getWidth(),
    picture.getHeight(),
    picture.getStride(),
    picture.getNumberOfComponents(),
  ];
  const isDark = (x: number, y: number) => (pixels[y * stride + x * parts] ?? 255) < 128;
  return readQr({ width, height, isDark })?.text;
}
for (const locale of own) {
  test(`${locale}: a page is drawn on with every tool, without any network activity @cross`, async ({
    page,
  }) => {
    let ui = editor(page.mainFrame(), locale);
    await expectNoNetwork(page, {
      async load() {
        ui = await open(page, locale);
      },
      async operate() {
        await drag(page, ui, [60, 60], [160, 90]);
        await choose(ui, 'arrow');
        await drag(page, ui, [60, 150], [200, 200]);
        await choose(ui, 'line');
        await drag(page, ui, [220, 150], [300, 200]);
        await choose(ui, 'box');
        await drag(page, ui, [60, 250], [200, 300]);
        await choose(ui, 'oval');
        await pick(ui, 'fill', 'yellow');
        await drag(page, ui, [220, 250], [320, 300]);
        await choose(ui, 'note');
        await drag(page, ui, [60, 340], [60, 340]);
        await expect(ui.note).toBeFocused();
        await page.keyboard.insertText('Please check · يرجى التحقق');
        await choose(ui, 'stamp');
        await press(ui.frame.locator('[data-stamp=Paid]'));
        await expect(ui.placed).toHaveCount(7);
        await choose(ui, 'code');
        await ui.link.fill('example.com/a');
        await press(ui.act('add-code'));
        await expect(ui.placed).toHaveCount(8);
        await saveFile(ui.frame);
      },
    });
    const pdf = openPdf((await download(page, resultLink(ui.frame))).bytes);
    const saved = annotations(pdf);
    expect(saved.map(({ type }) => type)).toEqual([
      ...['Ink', 'Line', 'Line', 'Square', 'Circle', 'Text', 'Stamp', 'Stamp'],
    ]);
    expect(saved.map(({ says }) => says)).toEqual([
      ...[undefined, undefined, undefined, undefined, undefined],
      ...['Please check · يرجى التحقق', undefined, undefined],
    ]);
    // Nobody's name, no date and no number that tells one file from another.
    const hidden = ['T', 'M', 'NM', 'CreationDate', 'RC', 'Popup'];
    expect(saved.flatMap(({ keys }) => keys).filter((key) => hidden.includes(key))).toEqual([]);
    expect(typesOf(pdf, 1)).toEqual([]);
  });

  for (const size of [WIDE, PHONE]) {
    test(`${locale}, ${String(size.width)}: a first visit takes a tool, a stroke and one button`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const ui = await open(page, locale);
      // What to do is said once, and the colours are there.
      await expect(ui.hint).toHaveText(ui.says('drawPenHow'));
      await expect(ui.settings).toBeInViewport({ ratio: 1 });
      await expectWork(ui.frame, false);
      await expect(saveButton(ui.frame)).toBeInViewport({ ratio: 1 });
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);

      await drag(page, ui, [60, 90], [160, 130]);
      await expect(ui.placed).toHaveCount(1);
      // The pen goes on, with its colours.
      await expectTool(ui.frame, 'draw');
      await expect(ui.settings).toBeVisible();
      const pdf = openPdf((await save(page, ui)).bytes);
      expect(typesOf(pdf)).toEqual(['Ink']);
    });

    test(`${locale}, ${String(size.width)}: the settings and the panel of every tool fit, and can be hit`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const ui = await open(page, locale);
      for (const name of ['pen', 'box', 'note']) {
        await choose(ui, name);
        await expectTargets(ui.settings);
        expect((await boxOf(ui.settings)).height, name).toBeLessThanOrEqual(
          size === PHONE ? 57 : 45,
        );
      }
      for (const name of ['image', 'stamp', 'code']) {
        await choose(ui, name);
        const panel = ui.sheetOf(name);
        await expect(panel).toBeVisible();
        expect(await panel.evaluate((one) => one.scrollWidth - one.clientWidth), name).toBe(0);
        await expectTargets(panel);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(panel).toHaveCount(0);
        await expectTool(ui.frame, 'select');
      }
    });
  }
}

for (const size of [WIDE, PHONE]) {
  test(`${String(size.width)}: what is put there without a place of its own lies over nothing else, and in view @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const ui = await open(page);
    await choose(ui, 'stamp');
    await press(ui.sheetOf('stamp').locator('[data-stamp]').first());
    await expect(ui.placed).toHaveCount(1);
    await choose(ui, 'code');
    await ui.link.fill('example.com');
    await press(ui.act('add-code'));
    await expect(ui.placed).toHaveCount(2);
    for (const name of ['note', 'box'] as const) {
      await choose(ui, name);
      await ui.stage.focus();
      await page.keyboard.press('Enter');
    }
    await expect(ui.placed).toHaveCount(4);
    await choose(ui, 'image');
    await ui
      .sheetOf('image')
      .locator('input[type=file]')
      .setInputFiles({
        name: 'photo.jpg',
        mimeType: 'image/jpeg',
        buffer: Buffer.from(photoJpeg({ size: [300, 200] })),
      });
    await expect(ui.placed).toHaveCount(5, WORK);
    const view = await boxOf(ui.stage);
    const boxes = await Promise.all((await ui.placed.all()).map(boxOf));
    for (const [at, one] of boxes.entries()) {
      expect(one.y, String(at)).toBeGreaterThanOrEqual(view.y - 1);
      expect(one.y + one.height, String(at)).toBeLessThanOrEqual(view.y + view.height + 1);
      for (const other of boxes.slice(at + 1)) {
        const isOver =
          one.x < other.x + other.width &&
          other.x < one.x + one.width &&
          one.y < other.y + other.height &&
          other.y < one.y + one.height;
        expect(isOver, `${String(at)}: ${JSON.stringify([one, other])}`).toBe(false);
      }
    }
  });
}

test('several strokes make one drawing, and undo takes them back one by one @cross', async ({
  page,
}) => {
  const ui = await open(page);
  const strokes = async () =>
    ((await ui.lines.first().getAttribute('d')) ?? '').split('M').length - 1;
  for (let at = 0; at < 4; at++) {
    await drag(page, ui, [60 + at * 25, 60], [70 + at * 25, 130]);
    await expect(ui.placed).toHaveCount(1);
    expect(await strokes()).toBe(at + 1);
  }
  // Far away begins another.
  await drag(page, ui, [60, 300], [160, 330]);
  await expect(ui.placed).toHaveCount(2);
  await press(ui.undo);
  await expect(ui.placed).toHaveCount(1);
  for (const left of [3, 2, 1]) {
    await press(ui.undo);
    expect(await strokes()).toBe(left);
  }
  await press(ui.undo);
  await expect(ui.placed).toHaveCount(0);
  await expectWork(ui.frame, false);
  for (let step = 0; step < 4; step++) await press(ui.redo);
  const pdf = openPdf((await save(page, ui)).bytes);
  const [ink] = annotations(pdf);
  expect(ink?.entry.get('InkList').length).toBe(4);
});

test('a shape is moved, made larger and removed, by mouse and by keys @cross', async ({ page }) => {
  const ui = await open(page);
  await choose(ui, 'box');
  await drag(page, ui, [80, 80], [180, 140]);
  await expect(ui.placed).toHaveCount(1);
  await expect(ui.placed).toBeFocused();
  const first = await boxOf(ui.placed);

  // What was just drawn can be moved at once, while all else is still paper to draw on.
  await drag(page, ui, [130, 110], [230, 160]);
  await expect(ui.placed).toHaveCount(1);
  const moved = await boxOf(ui.placed);
  expect(moved.x - first.x).toBeCloseTo(100, -1);
  expect(moved.y - first.y).toBeCloseTo(50, -1);
  expect(moved.width).toBeCloseTo(first.width, 0);

  // The corner gives it another form, narrower here: on a phone the page ends beside it.
  // Its handle reaches out of the box. What lies inside, up to the edge itself, moves the box.
  const corner = { x: moved.x + moved.width + 6, y: moved.y + moved.height + 6 };
  // Safari gives a button no focus when it is pressed.
  await ui.placed.focus();
  await pull(page, corner, { x: corner.x - 40, y: corner.y });
  const narrower = await boxOf(ui.placed);
  expect(narrower.width - moved.width).toBeCloseTo(-40, -1);
  expect(narrower.height).toBeCloseTo(moved.height, 0);
  expect(narrower.x).toBeCloseTo(moved.x, 0);

  // The corner took no focus away, so the keys go on with it.
  await expect(ui.placed).toBeFocused();
  await page.keyboard.press('Shift+ArrowDown');
  expect((await boxOf(ui.placed)).y).toBeGreaterThan(narrower.y);
  await page.keyboard.press('+');
  expect((await boxOf(ui.placed)).width).toBeGreaterThan(narrower.width);
  await page.keyboard.press('Delete');
  await expect(ui.placed).toHaveCount(0);
  await press(ui.undo);
  await expect(ui.placed).toHaveCount(1);
});

test('everything but the pen works with the keyboard alone @cross', async ({ page }) => {
  const ui = await open(page);
  await useTool(ui.frame, 'shape');
  await ui.stage.focus();
  await page.keyboard.press('Enter');
  await expect(ui.placed).toBeFocused();
  await expectTool(ui.frame, 'select');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('n');
  await expectTool(ui.frame, 'note');
  await ui.stage.focus();
  await page.keyboard.press('Enter');
  await expect(ui.note).toBeFocused();
  await page.keyboard.type('Look');
  await page.keyboard.press('Escape');
  await expect(ui.placed.last()).toBeFocused();
  await page.keyboard.press('ArrowUp');
  // Enter goes back to the words.
  await page.keyboard.press('Enter');
  await expect(ui.note).toBeFocused();
  await page.keyboard.type('!');
  const pdf = openPdf((await save(page, ui)).bytes);
  expect(annotations(pdf).map(({ type, says }) => [type, says])).toEqual([
    ['Square', undefined],
    ['Text', 'Look!'],
  ]);
});

test('an empty note is not saved, and the page says so', async ({ page }) => {
  const ui = await open(page);
  await choose(ui, 'note');
  await drag(page, ui, [100, 100], [100, 100]);
  await expect(ui.note).toBeFocused();
  await expectWork(ui.frame, false);
  await choose(ui, 'note');
  await drag(page, ui, [100, 300], [100, 300]);
  await page.keyboard.type('One');
  await expect(ui.problem).toHaveText(ui.says('drawEmptyNote'));
  const pdf = openPdf((await save(page, ui)).bytes);
  expect(annotations(pdf).map(({ says }) => says)).toEqual(['One']);
});

test('what lies inside of a box can still be reached, and its line chooses the box @cross', async ({
  page,
}) => {
  const ui = await open(page);
  await choose(ui, 'box');
  const { width } = await boxOf(ui.paper);
  // The lines of the file end before the middle of the page.
  const INSIDE = 0.6;
  await drag(page, ui, [80, 80], [width * 0.8, 260]);
  await expect(ui.placed).toHaveCount(1);
  await useTool(ui.frame, 'text');
  /** Shares of the width, and pixels from the top. */
  const click = async (across: number, down: number) => {
    const paper = await boxOf(ui.paper);
    await page.mouse.click(paper.x + paper.width * across, paper.y + down);
  };
  await click(INSIDE, 170);
  await expect(ui.typing).toBeFocused();
  await page.keyboard.type('Inside');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toHaveCount(2);
  await click(0.5, 80);
  await expect(ui.bar.locator('[data-action=delete]')).toBeVisible();
  // The next click beside it draws nothing.
  await click(0.95, 200);
  await expect(ui.placed).toHaveCount(2);
  await expect(ui.bar.locator('[data-action=delete]')).toHaveCount(0);
});

test('no choice covers what is on the page', async ({ page }) => {
  const ui = await open(page);
  await choose(ui, 'box');
  const fills = ['none', 'yellow', 'green', 'blue', 'pink'];
  const look = ui.settings.locator('[data-pick=look]');
  if ((await look.count()) > 0) {
    // On a phone in a sheet, which says it itself.
    await press(look);
    const sheet = ui.frame.locator('.look-sheet');
    const all = sheet.locator('.part-dots').last().locator('input');
    expect(
      await all.evaluateAll((items) => items.map((item) => (item as HTMLInputElement).value)),
    ).toEqual(fills);
    await expect(sheet.getByText(ui.says('drawHides'))).toHaveCount(0);
    await press(sheet.locator('label:has(input[value=pink])'));
    await expect(sheet.getByText(ui.says('drawHides'))).toBeInViewport();
    await ui.frame.page().keyboard.press('Escape');
  } else {
    await press(ui.settings.locator('[data-pick=fill]'));
    expect(
      await ui.frame
        .locator('[role=menu] [data-item]')
        .evaluateAll((items) => items.map((item) => (item as HTMLElement).dataset['item'] ?? '')),
    ).toEqual(fills);
    await press(ui.item('yellow'));
    await expect(ui.hint).toHaveText(ui.says('drawHides'));
  }
  // The darkest words are at least 4.5 times as dark as the darkest fill, as on a page of any site.
  const light = (parts: readonly number[]) => {
    const [r = 0, g = 0, b = 0] = parts.map((part) =>
      part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  await drag(page, ui, [80, 80], [300, 260]);
  for (const fill of fills.slice(1)) {
    await pick(ui, 'fill', fill);
    const [colour, opacity] = await ui.lines
      .first()
      .evaluate((line) => [getComputedStyle(line).fill, getComputedStyle(line).fillOpacity]);
    const share = Number(opacity);
    expect(share, fill).toBeLessThanOrEqual(0.4);
    const seen = (paper: number) =>
      (colour.match(/[\d.]+/g) ?? [])
        .slice(0, 3)
        .map((part) => (Number(part) / 255) * share + paper * (1 - share));
    expect((light(seen(1)) + 0.05) / (light(seen(0)) + 0.05), fill).toBeGreaterThan(4.5);
  }
  for (const line of ['thin', 'medium', 'thick']) {
    await pick(ui, 'thickness', line);
    const width = await ui.lines.first().getAttribute('stroke-width');
    expect(Number(width), line).toBeLessThanOrEqual(4);
  }
});

test('a code is read again from the saved page, also from one that was turned @cross', async ({
  page,
}) => {
  const ui = await open(page);
  await choose(ui, 'code');
  for (const [typed, says] of [
    ['javascript:alert(1)', 'drawNoLink'],
    ['ftp://example.com', 'drawNoLink'],
    [`example.com/${'a'.repeat(300)}`, 'drawLongLink'],
  ] as const) {
    await ui.link.fill(typed);
    await press(ui.act('add-code'));
    await expect(ui.problem).toHaveText(ui.says(says));
  }
  await expect(ui.placed).toHaveCount(0);
  await ui.link.fill('ann@example.com');
  await page.keyboard.press('Enter');
  await expect(ui.placed).toHaveCount(1);
  await expect(ui.problem).toHaveCount(0);
  // As small as it gets.
  await ui.placed.focus();
  for (let step = 0; step < 12; step++) await page.keyboard.press('-');
  await withPages(ui, [1], 'rotate');
  const { bytes } = await save(page, ui);
  const pdf = openPdf(bytes);
  expect(scan(pdf)).toBe('mailto:ann@example.com');
  // The same in letters, for people who would rather read than scan.
  expect(lettersOf(pdf)).toContain('mailto:ann@example.com');
});

test('an image keeps nothing of where it was taken @cross', async ({ page }) => {
  const ui = await open(page);
  const place = 'GPS 24.7136 N 46.6753 E';
  const photo = {
    name: 'garden-of-ann.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from(photoJpeg({ place })),
  };
  expect(photo.buffer.includes(place)).toBe(true);
  await choose(ui, 'image');
  await ui.sheetOf('image').locator('input[type=file]').setInputFiles(photo);
  await expect(ui.placed).toHaveCount(1);
  const { bytes } = await save(page, ui);
  expect(typesOf(openPdf(bytes))).toEqual(['Stamp']);
  const plain = Buffer.from(openPdf(bytes).saveToBuffer('decompress').asUint8Array());
  for (const secret of [place, 'garden', 'Exif']) expect(plain.includes(secret)).toBe(false);
});

test('a finger draws, and nothing moves while it does', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can be told to touch.');
  const context = await browser.newContext({ viewport: PHONE, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const ui = await open(page);
  const { x, y } = await boxOf(ui.stage);
  await expectNothingMoves(ui.paper, async () => {
    for (const down of [90, 110, 130])
      await swipe(page, { x: x + 60, y: y + down }, { x: x + 200, y: y + down + 10 });
  });
  await expect(ui.placed).toHaveCount(1);
  expect((await ui.lines.first().getAttribute('d'))?.split('M')).toHaveLength(4);
  await choose(ui, 'note');
  await page.touchscreen.tap(x + 120, y + 260);
  await expect(ui.note).toBeFocused();
  // Opened again from its sign, as the tap itself may do.
  await page.keyboard.press('Escape');
  await expect(ui.placed.last()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(ui.note).toBeFocused();
  await context.close();
});

test('what is drawn goes with its page', async ({ page }) => {
  const ui = await open(page, 'en', 3);
  await drag(page, ui, [60, 60], [160, 90]);
  await organise(ui);
  await press(ui.tile(1));
  await page.keyboard.press('Alt+ArrowRight');
  await expect.poll(() => orderOf(ui)).toEqual([1, 0, 2]);
  await press(ui.act('done'));
  await withPages(ui, [3], 'delete');
  const pdf = openPdf((await save(page, ui)).bytes);
  expect([typesOf(pdf, 0), typesOf(pdf, 1)]).toEqual([[], ['Ink']]);
});

/** With the other pages in view, by their number in the file from 1. */
const sheet = (ui: Editor, number: number) =>
  ui.frame.locator(`.stage-page[data-number="${String(number - 1)}"]`);
const wordsOn = (ui: Editor, number: number) => sheet(ui, number).locator('[data-word]');
const opened = (ui: Editor, number: number) =>
  ui.frame.locator(`.stage[data-number="${String(number - 1)}"]`);
const selected = (ui: Editor) => ui.frame.evaluate(() => getSelection()?.toString() ?? '');
/** Scrolls until the next page begins in the lower part of the view, and the first one is still open. */
async function showNext(ui: Editor) {
  await ui.stage.evaluate((view) => {
    const open = view.querySelector('.stage');
    if (open === null) throw new Error('No page is open');
    const { top, height } = view.getBoundingClientRect();
    view.scrollTop += open.getBoundingClientRect().bottom - top - height * 0.6;
  });
  await expect(wordsOn(ui, 2).first()).toBeVisible(WORK);
  await expect(opened(ui, 1)).toBeVisible();
}
const middleOf = async (locator: Locator) => {
  const { x, y, width, height } = await boxOf(locator);
  return { x: x + width / 2, y: y + height / 2 };
};

test('the mouse draws on another page with the first press, also over its words @cross', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'mobile', 'A mouse. For a finger: "a tap opens another page"');
  await page.setViewportSize(WIDE);
  const ui = await open(page, 'en', 3);
  await drag(page, ui, [200, 200], [300, 230]);
  await expect(ui.placed).toHaveCount(1);
  await showNext(ui);
  const from = await middleOf(wordsOn(ui, 2).first());
  await pull(page, from, { x: from.x + 160, y: from.y + 30 });
  await expect(opened(ui, 2)).toBeVisible();
  await expect(ui.placed).toHaveCount(1);
  expect(await selected(ui)).toBe('');
  // It begins where the button was pressed, and what is on the other page is still seen there.
  expect((await boxOf(ui.placed)).width).toBeGreaterThan(155);
  await expect(sheet(ui, 1).locator('.draw-still')).toHaveCount(1);

  // A note is typed in at once as well.
  await choose(ui, 'note');
  await movePages(ui.frame, -1);
  await expect(opened(ui, 1)).toBeVisible();
  await showNext(ui);
  const spot = await middleOf(wordsOn(ui, 2).nth(3));
  await page.mouse.click(spot.x + 200, spot.y);
  await expect(ui.note).toBeFocused();
  await page.keyboard.type('Here');
  await expect(ui.note).toHaveValue('Here');
  const pdf = openPdf((await save(page, ui)).bytes);
  expect([0, 1, 2].map((at) => typesOf(pdf, at))).toEqual([['Ink'], ['Ink', 'Text'], []]);
});

test('words are selected while nothing draws, and not while something does @cross', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'mobile', 'A mouse. For a finger: "a finger that is held"');
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await expect(wordsOn(ui, 1).first()).toBeVisible(WORK);
  const [from, to] = [await middleOf(wordsOn(ui, 1).nth(1)), await middleOf(wordsOn(ui, 1).nth(8))];
  for (const [at, name] of ['select', 'pen', 'box'].entries()) {
    await choose(ui, name);
    // No tool moves the page.
    const [first, last] = [
      await middleOf(wordsOn(ui, 1).nth(1)),
      await middleOf(wordsOn(ui, 1).nth(8)),
    ];
    expect(first.x).toBeCloseTo(from.x, 0);
    expect(last.x).toBeCloseTo(to.x, 0);
    await pull(page, first, { x: last.x + 40, y: last.y + 30 });
    if (at < 1) {
      expect(await selected(ui), name).not.toBe('');
      await expect(ui.placed, name).toHaveCount(0);
    } else {
      expect(await selected(ui), name).toBe('');
      await expect(ui.placed, name).toHaveCount(at);
    }
  }
});

test.describe('390, by a finger', () => {
  test.use({ hasTouch: true, viewport: PHONE });

  test('one finger draws on the open page, and scrolls with "Select" or on another page', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can be told to touch.');
    const ui = await open(page, 'en', 3);
    const top = () => ui.stage.evaluate((view) => view.scrollTop);
    const { x, y } = await boxOf(ui.stage);
    const up = [
      { x: x + 150, y: y + 200 },
      { x: x + 150, y: y + 80 },
    ] as const;
    await swipe(page, ...up);
    await expect(ui.placed).toHaveCount(1);
    expect(await top()).toBe(0);
    // It scrolls where nothing is drawn: the page below the open one.
    await showNext(ui);
    const next = await boxOf(sheet(ui, 2));
    const before = await top();
    await swipe(page, { x: x + 150, y: next.y + 90 }, { x: x + 150, y: next.y - 60 });
    await expect.poll(top).toBeGreaterThan(before + 50);
    // The page that fills the view then is open, also when something was chosen while it still moved.
    await choose(ui, 'select');
    await expect(opened(ui, 1)).toHaveCount(0);
    await movePages(ui.frame, -1);
    const start = await top();
    await swipe(page, ...up);
    await expect.poll(top).toBeGreaterThan(start + 50);
  });

  test('a page that is about to open opens, also when the view gets another height', async ({
    page,
  }) => {
    const ui = await open(page, 'en', 3);
    await expect(opened(ui, 1)).toBeVisible();
    await ui.stage.evaluate(async (view) => {
      const frames = () =>
        new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const second = view.querySelector<HTMLElement>('[data-number="1"]');
      view.scrollTop = second?.offsetTop ?? 0;
      await frames();
      // As when the words above the pages take one line more.
      view.style.marginBlockStart = '1.5rem';
      await frames();
    });
    await expect(opened(ui, 2)).toBeVisible();
    await expect(ui.frame.getByText(ui.t('stage.page', { page: 2, total: 3 }))).toBeVisible();
  });

  test('a tap opens another page, and then a finger draws and writes there', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can be told to touch.');
    const ui = await open(page, 'en', 3);
    await showNext(ui);
    const word = await middleOf(wordsOn(ui, 2).first());
    await page.touchscreen.tap(word.x, word.y);
    await expect(opened(ui, 2)).toBeVisible();
    // The tap was for the page alone.
    await expect(ui.placed).toHaveCount(0);
    const from = await middleOf(wordsOn(ui, 2).first());
    await swipe(page, from, { x: from.x + 160, y: from.y + 30 });
    await expect(ui.placed).toHaveCount(1);
    expect((await boxOf(ui.placed)).width).toBeGreaterThan(155);
    expect(await selected(ui)).toBe('');

    await choose(ui, 'note');
    const spot = await middleOf(wordsOn(ui, 2).nth(3));
    await page.touchscreen.tap(spot.x + 150, spot.y);
    await expect(ui.note).toBeFocused();
    await page.keyboard.type('Here');
    // What is on it is still seen when another page is open.
    await movePages(ui.frame, -1);
    await expect(opened(ui, 1)).toBeVisible();
    await expect(ui.placed).toHaveCount(0);
    await expect(sheet(ui, 2).locator('.draw-still').first()).toBeVisible();
    const pdf = openPdf((await save(page, ui)).bytes);
    expect([0, 1, 2].map((at) => typesOf(pdf, at))).toEqual([[], ['Ink', 'Text'], []]);
  });

  test('a finger that is held meets the words while nothing draws, and else the paper', async ({
    page,
    browserName,
  }) => {
    const ui = await open(page);
    await expect(wordsOn(ui, 1).first()).toBeVisible(WORK);
    for (const [name, draws] of [
      ...([
        ['select', false],
        ['text', false],
      ] as const),
      ...([
        ['pen', true],
        ['box', true],
      ] as const),
    ] as const) {
      await choose(ui, name);
      // No browser on a computer selects with a finger, so this is what the one of a phone asks.
      const meets = await wordsOn(ui, 1)
        .nth(1)
        .evaluate((word) => {
          const { x, y, width, height } = word.getBoundingClientRect();
          const isMet = document.elementFromPoint(x + width / 2, y + height / 2) === word;
          return [isMet, getComputedStyle(word).userSelect];
        });
      expect(meets, name).toEqual(draws ? [false, 'none'] : [true, 'text']);
    }
    // Only Chromium can be told to touch.
    if (browserName !== 'chromium') return;
    const [first, last] = [
      await middleOf(wordsOn(ui, 1).nth(1)),
      await middleOf(wordsOn(ui, 1).nth(8)),
    ];
    await swipe(page, first, { x: last.x + 100, y: last.y + 30 });
    await expect(ui.placed).toHaveCount(1);
    expect(await selected(ui)).toBe('');
  });

  test('two fingers make the page larger, and leave no trace on it', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can be told to touch.');
    const ui = await open(page);
    const { x, y, width, height } = await boxOf(ui.stage);
    const before = await boxOf(ui.paper);
    const middle = { x: x + width / 2, y: y + height / 2 };
    const cdp = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...sides: readonly number[]) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: sides.map((side, id) => ({ x: middle.x + side, y: middle.y, id })),
      });
    // The second finger comes a little later, as it does.
    await send('touchStart', -40);
    await send('touchMove', -44);
    await send('touchStart', -44, 40);
    for (let apart = 45; apart <= 80; apart += 5) await send('touchMove', -apart, apart);
    await send('touchEnd');
    await expect
      .poll(async () => (await boxOf(ui.paper)).width)
      .toBeGreaterThan(before.width * 1.5);
    await expect(ui.placed).toHaveCount(0);
    await expectWork(ui.frame, false);
  });
});

test('one save has what is drawn on the file itself and on an added page, moved and turned @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await choose(ui, 'box');
  await drag(page, ui, [100, 100], [200, 140]);
  await organise(ui);
  await press(ui.tile(1));
  await press(ui.act('add'));
  const chooser = page.waitForEvent('filechooser');
  await press(ui.frame.locator('[role=menu] [data-item=files]'));
  await (await chooser).setFiles([fixtureFile('collision-first')]);
  await expect(ui.tiles).toHaveCount(4, WORK);
  await ui.tile(2).dblclick();
  await expect(opened(ui, 3)).toBeVisible();
  await expect(ui.frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  await choose(ui, 'oval');
  await drag(page, ui, [100, 100], [200, 140]);
  // The added page has a note of its own.
  const oval = ui.frame.locator('.stage [data-placed]:not([aria-label^="Note"])');
  await expect(oval).toHaveCount(1);
  await organise(ui);
  await press(ui.tile(2));
  await page.keyboard.press('Alt+ArrowLeft');
  await expect.poll(async () => (await orderOf(ui))[0]).toBe(2);
  await press(ui.act('done'));
  await withPages(ui, [1], 'rotate');
  await expect(oval).toHaveCount(1);
  const seen = await boxOf(oval);
  expect(seen.height).toBeGreaterThan(seen.width);
  const paper = await boxOf(ui.paper);
  const pdf = openPdf((await save(page, ui)).bytes);
  // The added file has fields, a note and links of its own.
  const drawn = [0, 1, 2, 3].map((at) =>
    typesOf(pdf, at).filter((type) => ['Circle', 'Square'].includes(type)),
  );
  expect(drawn).toEqual([['Circle'], ['Square'], [], []]);
  const added = pdf.loadPage(0);
  expect(added.toStructuredText('').asText()).toContain('The first file, page 1');
  // Where it was seen, in shares of the page.
  const [, , width] = added.getBounds();
  const circle = added.getAnnotations().find((one) => one.getType() === 'Circle');
  const bounds = circle?.getBounds() ?? [0, 0, 0, 0];
  const scale = width / paper.width;
  expect(bounds[0]).toBeCloseTo((seen.x - paper.x) * scale, -1);
  expect(bounds[1]).toBeCloseTo((seen.y - paper.y) * scale, -1);
});
