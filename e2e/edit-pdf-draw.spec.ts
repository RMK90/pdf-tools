import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createSays, createTranslator, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { photoJpeg } from '../fixtures/pictures.ts';
import { readQr } from '../fixtures/qr-reader.ts';
import { draw } from './draw.ts';
import {
  chooseFiles,
  fixtureFile,
  openTab,
  openTool,
  pdfFile,
  resultLink,
  toolPages,
} from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { controls, download, openPdf, press, pull, swipe, tool } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Drawing on the pages, in the editor. See docs/tools/edit-pdf-draw.md. */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const DRAWS = ['pen', 'line', 'arrow', 'box', 'oval', 'note', 'select'];
type Spot = readonly [x: number, y: number];

function editor(frame: Frame, locale: Locale) {
  const ui = controls(frame, locale, ID);
  const t = createTranslator(locale);
  return {
    ...ui,
    frame,
    says: createSays(locale, ui.labels.says),
    strip: frame.locator('.editor-strip'),
    /** In their place on a phone. */
    brief: frame.locator('[data-brief]'),
    stage: frame.locator('.stage-scroller'),
    paper: frame.locator('.stage'),
    layer: frame.locator('.draw-layer'),
    placed: frame.locator('.stage [data-placed]'),
    lines: frame.locator('.placed-drawing path:first-child'),
    note: frame.locator('.note-box textarea'),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    link: frame.locator('.editor-strip input[inputmode=url]'),
    problem: frame.locator('.stage-box .problem'),
    act: (name: string) => frame.locator(`[data-action="${name}"]`),
    item: (name: string) => frame.locator(`[data-item="${name}"]`),
    undo: ui.button(t('pages.undo')),
    redo: ui.button(t('pages.redo')),
  };
}
type Editor = ReturnType<typeof editor>;

async function open(page: Page, locale: Locale = 'en', pages = 2) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = editor(frame, locale);
  await chooseFiles(frame, [pdfFile('report.pdf', pages)]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  await openTab(frame, 'draw');
  return ui;
}

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};
/** On a phone the options lie over the page until they are closed. */
async function putAway(ui: Editor) {
  const close = ui.strip.locator('[data-close]');
  if ((await close.count()) > 0) await press(close);
}
/** Chooses one of a row of choices, by its value. */
async function choose(ui: Editor, value: string, of = ui.strip.locator('.chips')) {
  await openTab(ui.frame, 'draw');
  const isOver = (await ui.strip.locator('[data-close]').count()) > 0;
  await of.locator(`label:has(input[value="${value}"])`).click();
  // On a phone, the options are one line again as soon as a tool that draws is chosen.
  if (isOver && DRAWS.includes(value)) await expect(ui.strip).toHaveCount(0);
  else await expect(of.locator(`input[value="${value}"]`)).toBeChecked();
}
/** Pixels from the top left corner of the page that is open. */
async function drag(page: Page, ui: Editor, from: Spot, to: Spot) {
  await putAway(ui);
  // To choose one of many options, the browser of a test scrolls the whole site.
  await draw(ui.stage);
  const { x, y } = await boxOf(ui.paper);
  await pull(page, { x: x + from[0], y: y + from[1] }, { x: x + to[0], y: y + to[1] });
}
async function save(page: Page, ui: Editor) {
  await press(ui.start);
  await expect(resultLink(ui.frame)).toBeVisible(WORK);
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
        await choose(ui, 'yellow');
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
        await press(ui.start);
        await expect(resultLink(ui.frame)).toBeVisible(WORK);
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
    test(`${locale}, ${String(size.width)}: a first visit takes a tab, a stroke and one button`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const ui = await open(page, locale);
      await expect(ui.start).toBeDisabled();
      // The pen is chosen, and what to do is said.
      await expect(ui.strip.locator('input[value=pen]')).toBeChecked();
      await expect(ui.frame.getByText(ui.says('drawPenHow'))).toBeInViewport({ ratio: 1 });
      await expect(ui.start).toBeInViewport({ ratio: 1 });
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
      if (size === WIDE) expect((await boxOf(ui.stage)).height).toBeGreaterThanOrEqual(480);
      for (const tab of await ui.frame.locator('[data-tab]').all())
        await expect(tab).toBeInViewport({ ratio: 1 });

      // Above the options, which a phone puts away with the first stroke.
      const { x, y } = await boxOf(ui.paper);
      await pull(page, { x: x + 60, y: y + 12 }, { x: x + 160, y: y + 50 });
      await expect(ui.placed).toHaveCount(1);
      if (size === PHONE) await expect(ui.strip).toHaveCount(0);
      const pdf = openPdf((await save(page, ui)).bytes);
      expect(typesOf(pdf)).toEqual(['Ink']);
    });
  }

  test(`${locale}: every tool and its options fit on a phone`, async ({ page }) => {
    await page.setViewportSize(PHONE);
    const ui = await open(page, locale);
    for (const name of ['pen', 'box', 'note', 'image', 'stamp', 'code', 'select']) {
      await choose(ui, name);
      await openTab(ui.frame, 'draw');
      const reach = await ui.strip.evaluate((strip) => {
        // Each system draws this field in its own way. On Linux it is wider than a phone.
        const field = strip.querySelector<HTMLElement>('input[type=file]');
        if (field) field.style.fontSize = '2rem';
        return strip.scrollWidth - strip.clientWidth;
      });
      expect(reach, name).toBeLessThanOrEqual(0);
    }
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);
  });
}

for (const locale of ['en', 'ar'] as const) {
  test(`${locale}, 390: the page is free while a tool is chosen, and a tap opens the options again @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    const frame = await openTool(page, tool(ID, locale));
    const ui = editor(frame, locale);
    await chooseFiles(frame, [pdfFile('report.pdf', 2)]);
    await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
    await press(frame.locator('[data-tab=draw]'));
    // The pen is chosen, so nothing lies over the page before the first line.
    await expect(ui.brief).toContainText(ui.says('drawPen'));
    await expect(ui.strip).toHaveCount(0);
    await expect(ui.start).toBeInViewport({ ratio: 1 });
    await draw(ui.stage);
    const [view, line] = [await boxOf(ui.stage), await boxOf(ui.brief)];
    expect(line.y + line.height).toBeLessThanOrEqual(view.y);
    expect(line.height).toBeLessThan(60);
    // It does not move when something is put on the page, or the end of that tap would press it.
    await pull(page, { x: view.x + 90, y: view.y + 90 }, { x: view.x + 200, y: view.y + 120 });
    await expect(ui.placed).toHaveCount(1);
    expect((await boxOf(ui.brief)).y).toBe(line.y);
    await press(ui.undo);
    await expect(ui.placed).toHaveCount(0);
    await press(ui.brief);
    await expect(ui.strip).toBeVisible();
    // Or the page would move under the first stroke, which puts the options away.
    expect(await boxOf(ui.stage)).toEqual(view);
    await choose(ui, 'arrow');
    await expect(ui.strip).toHaveCount(0);
    await expect(ui.brief).toContainText(ui.says('drawArrow'));
    // What a button of the options puts on the page still needs them.
    await choose(ui, 'stamp');
    await expect(ui.strip).toBeVisible();
    await press(ui.strip.locator('[data-stamp]').first());
    await expect(ui.placed).toHaveCount(1);
    await expect(ui.strip).toHaveCount(0);
    await expect(ui.brief).toContainText(ui.says('drawStamp'));
  });
}

for (const size of [WIDE, PHONE]) {
  test(`${String(size.width)}: what is put there without a place of its own lies over nothing else, and in view @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const ui = await open(page);
    await choose(ui, 'stamp');
    await press(ui.strip.locator('[data-stamp]').first());
    await expect(ui.placed).toHaveCount(1);
    await choose(ui, 'code');
    await ui.link.fill('example.com');
    await press(ui.act('add-code'));
    await expect(ui.placed).toHaveCount(2);
    for (const name of ['note', 'box'] as const) {
      await choose(ui, name);
      await openTab(ui.frame, 'draw');
      await press(ui.act('add-shape'));
    }
    await expect(ui.placed).toHaveCount(4);
    await choose(ui, 'image');
    await ui.strip.locator('input[type=file]').setInputFiles({
      name: 'photo.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from(photoJpeg({ size: [300, 200] })),
    });
    await expect(ui.placed).toHaveCount(5, WORK);
    // In "Text" too, and it knows of what another tab has put there.
    await openTab(ui.frame, 'text');
    await ui.strip.locator('label:has(input[value=tick])').click();
    await press(ui.act('add-item'));
    await expect(ui.placed).toHaveCount(6);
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
  await expect(ui.start).toBeDisabled();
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
  await ui.strip.locator('input[value=pen]').focus();
  // From the pen to the line, the arrow and the box.
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowRight');
  await expect(ui.strip.locator('input[value=box]')).toBeChecked();
  await ui.act('add-shape').focus();
  await page.keyboard.press('Enter');
  await expect(ui.placed).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  // On a phone the options have made room for the box, and the tab opens them again.
  if ((await ui.strip.count()) === 0) {
    await ui.frame.locator('[data-tab=draw]').focus();
    await page.keyboard.press('Enter');
  }
  // The choice is about the box that was placed, so the tool is still the same.
  await ui.strip.locator('input[value=box]').focus();
  for (let step = 0; step < 2; step++) await page.keyboard.press('ArrowRight');
  await ui.act('add-shape').focus();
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
  await expect(ui.start).toBeDisabled();
  await drag(page, ui, [100, 300], [100, 300]);
  await page.keyboard.type('One');
  await expect(ui.problem).toHaveText(ui.says('drawEmptyNote'));
  const pdf = openPdf((await save(page, ui)).bytes);
  expect(annotations(pdf).map(({ says }) => says)).toEqual(['One']);
});

test('what lies inside of a box can still be reached, and its line opens the tab @cross', async ({
  page,
}) => {
  const ui = await open(page);
  await choose(ui, 'box');
  const { width } = await boxOf(ui.paper);
  // The lines of the file end before the middle of the page.
  const INSIDE = 0.6;
  await drag(page, ui, [80, 80], [width * 0.8, 260]);
  await expect(ui.placed).toHaveCount(1);
  await openTab(ui.frame, 'text');
  /** Shares of the width, and pixels from the top. What stands above the page may take more room now. */
  const click = async (across: number, down: number) => {
    await putAway(ui);
    const paper = await boxOf(ui.paper);
    await page.mouse.click(paper.x + paper.width * across, paper.y + down);
  };
  // Beside the lines of the page: a click on one of them opens it.
  await click(INSIDE, 170);
  await expect(ui.typing).toBeFocused();
  await page.keyboard.type('Inside');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toHaveCount(2);
  await click(0.5, 80);
  await expect(ui.frame.locator('[data-tab=draw]')).toHaveAttribute('aria-selected', 'true');
  await expect(ui.item('larger')).toBeVisible();
  // The next click beside it draws nothing.
  await openTab(ui.frame, 'draw');
  await expect(ui.strip.locator('input[value=select]')).toBeChecked();
  await click(0.95, 200);
  await expect(ui.placed).toHaveCount(2);
  await expect(ui.item('larger')).toHaveCount(0);
});

test('no choice covers what is on the page', async ({ page }) => {
  const ui = await open(page);
  await choose(ui, 'box');
  await openTab(ui.frame, 'draw');
  const filling = ui.strip.getByRole('radiogroup', { name: ui.says('drawFill'), exact: true });
  const fills = await filling
    .locator('input')
    .evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));
  expect(fills).toEqual(['none', 'yellow', 'green', 'blue', 'pink']);
  await expect(ui.strip).toContainText(ui.says('drawHides'));
  // The darkest words are at least 4.5 times as dark as the darkest fill, as on a page of any site.
  const light = (parts: readonly number[]) => {
    const [r = 0, g = 0, b = 0] = parts.map((part) =>
      part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  await drag(page, ui, [80, 80], [300, 260]);
  for (const fill of fills.slice(1)) {
    await choose(ui, fill, filling);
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
    await choose(ui, line);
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
    ['', 'drawNoLink'],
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
  for (let step = 0; step < 12; step++) await press(ui.item('smaller'));
  await openTab(ui.frame, 'pages');
  await press(ui.button(ui.t('pages.rotateRight')));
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
  await ui.strip.locator('input[type=file]').setInputFiles(photo);
  await expect(ui.placed).toHaveCount(1);
  const { bytes } = await save(page, ui);
  expect(typesOf(openPdf(bytes))).toEqual(['Stamp']);
  const plain = Buffer.from(openPdf(bytes).saveToBuffer('decompress').asUint8Array());
  for (const secret of [place, 'garden', 'Exif']) expect(plain.includes(secret)).toBe(false);
});

test('a finger draws, and the options get out of its way', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can be told to touch.');
  const context = await browser.newContext({ viewport: PHONE, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const ui = await open(page);
  const { x, y } = await boxOf(ui.stage);
  for (const down of [40, 60, 80])
    await swipe(page, { x: x + 60, y: y + down }, { x: x + 200, y: y + down + 10 });
  await expect(ui.strip).toHaveCount(0);
  await expect(ui.placed).toHaveCount(1);
  expect((await ui.lines.first().getAttribute('d'))?.split('M')).toHaveLength(4);
  // The words of a note lie below the options, not over them.
  await choose(ui, 'note');
  await putAway(ui);
  await page.touchscreen.tap(x + 120, y + 200);
  await expect(ui.note).toBeFocused();
  // Opened again from its sign, as the tap itself may do. One press still opens the options then.
  await page.keyboard.press('Escape');
  await expect(ui.placed.last()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(ui.note).toBeFocused();
  await choose(ui, 'stamp');
  await context.close();
});

test('what is drawn goes with its page', async ({ page }) => {
  const ui = await open(page, 'en', 3);
  await drag(page, ui, [60, 60], [160, 90]);
  await openTab(ui.frame, 'pages');
  await ui.cell(1).focus();
  await page.keyboard.press('Alt+ArrowDown');
  await press(ui.cell(3));
  await press(ui.button(ui.t('pages.delete')));
  await expect(ui.cells).toHaveCount(2);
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
  await press(ui.cell(1));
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
  for (const [at, name] of ['select', 'stamp', 'pen', 'box'].entries()) {
    await choose(ui, name);
    // The options of a tool may have moved the page.
    const [first, last] = [
      await middleOf(wordsOn(ui, 1).nth(1)),
      await middleOf(wordsOn(ui, 1).nth(8)),
    ];
    expect(first.x).toBeCloseTo(from.x, 0);
    expect(last.x).toBeCloseTo(to.x, 0);
    await pull(page, first, { x: last.x + 40, y: last.y + 30 });
    if (at < 2) {
      expect(await selected(ui), name).not.toBe('');
      await expect(ui.placed, name).toHaveCount(0);
    } else {
      expect(await selected(ui), name).toBe('');
      await expect(ui.placed, name).toHaveCount(at - 1);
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
    await putAway(ui);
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
    await putAway(ui);
    await expect(opened(ui, 1)).toHaveCount(0);
    await press(ui.frame.locator('[data-page=earlier]'));
    const start = await top();
    await swipe(page, ...up);
    await expect.poll(top).toBeGreaterThan(start + 50);
  });

  test('a page that is about to open opens, also when the view gets another height', async ({
    page,
  }) => {
    const ui = await open(page, 'en', 3);
    await putAway(ui);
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
    await putAway(ui);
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
    await putAway(ui);
    const spot = await middleOf(wordsOn(ui, 2).nth(3));
    await page.touchscreen.tap(spot.x + 150, spot.y);
    await expect(ui.note).toBeFocused();
    await page.keyboard.type('Here');
    // What is on it is still seen when another page is open.
    await press(ui.frame.locator('[data-page=earlier]'));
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
        ['stamp', false],
      ] as const),
      ...([
        ['pen', true],
        ['box', true],
      ] as const),
    ] as const) {
      await choose(ui, name);
      await putAway(ui);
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
    await putAway(ui);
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
    await expect(ui.start).toBeDisabled();
  });
});

test('one save has what is drawn on the file itself and on an added page, moved and turned @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const ui = await open(page);
  await choose(ui, 'box');
  await drag(page, ui, [100, 100], [200, 140]);
  await openTab(ui.frame, 'pages');
  await press(ui.button(ui.says('addPages')));
  await ui.frame
    .locator('.page-panel input[type=file]')
    .setInputFiles([fixtureFile('collision-first')]);
  await expect(ui.cells).toHaveCount(4, WORK);
  // The first added page is open now.
  await expect(opened(ui, 3)).toBeVisible();
  await expect(ui.frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  await choose(ui, 'oval');
  await drag(page, ui, [100, 100], [200, 140]);
  // The added page has a note of its own.
  const oval = ui.frame.locator('.stage [data-placed]:not([aria-label^="Note"])');
  await expect(oval).toHaveCount(1);
  await openTab(ui.frame, 'pages');
  await ui.frame.locator('.page-cell[aria-current]').focus();
  await page.keyboard.press('Alt+ArrowUp');
  await press(ui.button(ui.t('pages.rotateRight')));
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
