import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createSays, createTranslator, isolate, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import { linePages, linesPdf } from '../fixtures/letters-invoices.ts';
import { paperPdf, paperText } from '../fixtures/paper.ts';
import {
  chooseFiles,
  fixtureFile,
  openPages,
  openTab,
  openTool,
  resultLink,
  toolPages,
} from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { controls, download, dragPage, openPdf, press, pull, tool } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Lines that are in the file already, see docs/tools/edit-pdf-line.md. */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };

function editor(frame: Frame, locale: Locale) {
  const ui = controls(frame, locale, ID);
  const t = createTranslator(locale);
  const says = createSays(locale, ui.labels.says);
  return {
    ...ui,
    frame,
    says,
    /** A line by what it says now. */
    line: (text: string) =>
      frame.getByRole('group', { name: says('lines') }).getByRole('button', {
        name: text,
        exact: true,
      }),
    field: frame.getByRole('textbox', { name: says('lineField') }),
    marked: frame.locator('.line-marks > mark'),
    pictures: frame.locator('[data-line-picture]'),
    problem: frame.locator('.stage-box [role=alert]'),
    note: frame.locator('.editor-note'),
    done: frame.locator('[data-line-action=done]'),
    keep: frame.locator('[data-line-action=keep]'),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    placed: frame.locator('[data-placed]'),
    layer: frame.locator('.placed-layer'),
    stage: frame.locator('.stage-scroller'),
    strip: frame.locator('.editor-strip'),
    later: frame.locator('[data-page=later]'),
    undo: frame.getByRole('button', { name: t('pages.undo'), exact: true }),
    redo: frame.getByRole('button', { name: t('pages.redo'), exact: true }),
  };
}
type Editor = ReturnType<typeof editor>;

const letter = () => ({
  name: 'letter.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(linesPdf()),
});

async function open(page: Page, locale: Locale = 'en', file = letter()) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = editor(frame, locale);
  await chooseFiles(frame, [file]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return { frame, ui };
}

const isTouch = (frame: Frame) => frame.evaluate(() => matchMedia('(pointer: coarse)').matches);
/** With whatever the device has. A finger goes through the lines, so that it can select what is below. */
async function pressLine(ui: Editor, text: string) {
  const line = ui.line(text).first();
  if (!(await isTouch(ui.frame))) {
    // One that cannot be changed is there and says why, so it only calls itself disabled.
    await line.click({ force: (await line.getAttribute('aria-disabled')) === 'true' });
    return;
  }
  await line.scrollIntoViewIfNeeded();
  const box = await line.boundingBox();
  if (box === null) throw new Error('Not visible');
  await ui.frame.page().touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
/** Opens a line and types something else in its place. */
async function type(ui: Editor, from: string, to: string) {
  await pressLine(ui, from);
  await expect(ui.field).toBeFocused();
  await expect(ui.field).toHaveValue(from);
  await ui.field.fill(to);
}
/** The same, until the page shows it. */
async function change(ui: Editor, from: string, to: string) {
  await type(ui, from, to);
  await ui.field.press('Enter');
  await expect(ui.field).toHaveCount(0);
  await expect(ui.line(to)).toBeVisible();
}

async function goTo(frame: Frame, ui: Editor, page: number) {
  for (let at = 0; at < page; at++) await press(ui.later);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible();
}

async function saved(page: Page, frame: Frame, ui: Editor) {
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  return openPdf((await download(page, resultLink(frame))).bytes);
}
const textOf = (pdf: mupdf.PDFDocument, page: number) =>
  pdf.loadPage(page).toStructuredText('').asText();

for (const locale of own) {
  test(`${locale}: lines of two pages are changed and saved, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = editor(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
      },
      async operate() {
        await expect(ui.note).toHaveText(
          ui.says((await isTouch(frame)) ? 'lineHowTap' : 'lineHow'),
        );
        await change(ui, '27 Mill Road', '84 Mill Road');
        await expect(ui.pictures).toHaveCount(1);
        await goTo(frame, ui, linePages.invoice);
        await change(ui, '192.00', '1192.00');
        await press(ui.start);
        await expect(resultLink(frame)).toBeVisible(WORK);
      },
    });
    const { name, bytes } = await download(page, resultLink(frame));
    expect(name).toBe('letter-edited.pdf');
    const pdf = openPdf(bytes);
    expect(textOf(pdf, linePages.letter)).toContain('84 Mill Road');
    expect(textOf(pdf, linePages.letter)).not.toContain('27 Mill Road');
    expect(textOf(pdf, linePages.invoice)).toContain('1192.00');
  });

  for (const size of [WIDE, PHONE]) {
    const width = String(size.width);
    test(`${locale}, ${width}: a first visit takes a line and one button`, async ({ page }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await expect(ui.start).toBeDisabled();
      await expect(ui.start).toBeInViewport({ ratio: 1 });
      const before = await ui.stage.boundingBox();
      await type(ui, '12 March 2026', '16 March 2026');
      // The page stays under the pointer, and nothing lies over the line.
      expect((await ui.stage.boundingBox())?.y).toBe(before?.y);
      await expect(ui.field).toBeInViewport({ ratio: 1 });
      await expect(ui.start).toBeEnabled();
      // Straight from the field to the button.
      const pdf = await saved(page, frame, ui);
      expect(textOf(pdf, 0)).toContain('16 March 2026');
      expect(textOf(pdf, 0)).not.toContain('12 March 2026');
    });

    test(`${locale}, ${width}: a letter that the font lacks is named, and nothing is saved`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      const before = await ui.stage.boundingBox();
      await type(ui, '27 Mill Road', '27 Mżll Road');
      await expect(ui.problem).toContainText('ż');
      // On a wide screen the reason takes the place of the note, and the page stays where it is.
      if (size === WIDE) expect((await ui.stage.boundingBox())?.y).toBe(before?.y);
      await expect(ui.marked).toHaveText(['ż']);
      await expect(ui.start).toBeDisabled();
      await expect(frame.locator('.start-says')).toHaveText(ui.says('lineUnfinished'));
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
      await press(ui.keep);
      await expect(ui.field).toHaveCount(0);
      await expect(ui.problem).toHaveText('');
      await expect(ui.line('27 Mill Road')).toBeVisible();
      await expect(ui.start).toBeDisabled();
    });
  }
}

test('the page looks as it did but for the line, and the line as it is saved @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  const picture = ui.pictures.first();
  await change(ui, 'Dear Mr and Mrs Harper,', 'Dear Mrs Harper,');
  await expect(picture).toBeVisible();
  // It has been drawn: as wide as the old line at least, and it hides that.
  const [shown, line] = [
    await picture.boundingBox(),
    await ui.line('Dear Mrs Harper,').boundingBox(),
  ];
  expect(shown?.width).toBeCloseTo(line?.width ?? 0, 0);
  const pdf = await saved(page, frame, ui);
  expect(textOf(pdf, 0)).toContain('Dear Mrs Harper,');
  await press(ui.change);
  await expect(ui.line('Dear Mrs Harper,')).toBeVisible();
  await expect(ui.pictures).toHaveCount(1);
});

test('a text without room is underlined, and stays open until it fits', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await goTo(frame, ui, linePages.fields);
  await type(ui, 'Name of the child', 'Name of the child of the school');
  await expect(ui.problem).toHaveText(ui.says('lineLong'));
  await expect(ui.marked).toHaveCount(1);
  await expect(ui.marked).toHaveText(/school$/);
  // Somebody goes on to an empty place: the click begins nothing, and the line is not lost.
  await ui.layer.click({ position: { x: 300, y: 500 } });
  await expect(ui.typing).toHaveCount(0);
  await expect(ui.field).toHaveValue('Name of the child of the school');
  await expect(ui.start).toBeDisabled();
  await ui.field.fill('Name of child');
  await expect(ui.problem).toHaveText('');
  await press(ui.done);
  await expect(ui.line('Name of child')).toBeVisible();
  await expect(ui.start).toBeEnabled();
});

test('one line is one step, and undo goes through lines, texts and pages in turn @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { ui } = await open(page);
  await change(ui, '27 Mill Road', '84 Mill Road');
  await ui.layer.click({ position: { x: 300, y: 20 } });
  await expect(ui.typing).toBeFocused();
  await page.keyboard.insertText('Hello');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toHaveCount(1);
  await change(ui, '84 Mill Road', '48 Mill Road');
  await press(ui.undo);
  await expect(ui.line('84 Mill Road')).toBeVisible();
  await expect(ui.placed).toHaveCount(1);
  await press(ui.undo);
  await expect(ui.placed).toHaveCount(0);
  await press(ui.undo);
  await expect(ui.line('27 Mill Road')).toBeVisible();
  await expect(ui.pictures).toHaveCount(0);
  await expect(ui.start).toBeDisabled();
  await press(ui.redo);
  await expect(ui.line('84 Mill Road')).toBeVisible();
});

test('a line is changed with the keyboard alone @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { ui } = await open(page);
  await ui.line('14 Green Lane').focus();
  await page.keyboard.press('ArrowDown');
  await expect(ui.line('Bristol BS3 4QT')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(ui.line('Green Lane Primary School')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(ui.field).toBeFocused();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Escape');
  await expect(ui.line('Green Lane Primary School')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText('Green Lane School');
  await page.keyboard.press('Enter');
  await expect(ui.line('Green Lane School')).toBeFocused();
});

test('lines go with their page when it is turned or moved', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await change(ui, '27 Mill Road', '84 Mill Road');
  await openPages(frame);
  await ui.cell(1).focus();
  await page.keyboard.press('r');
  await openTab(frame, 'text');
  // On its side now, and it opens where it stands.
  const box = await ui.line('84 Mill Road').boundingBox();
  expect(box?.height).toBeGreaterThan((box?.width ?? 0) * 2);
  await change(ui, '84 Mill Road', '48 Mill Road');
  await openPages(frame);
  await dragPage(page, ui, 1, 2);
  const pdf = await saved(page, frame, ui);
  expect(textOf(pdf, 1)).toContain('48 Mill Road');
  expect(pdf.loadPage(1).getBounds().slice(2)).toEqual([842, 595]);
});

test('lines open where they stand on pages that are turned or cropped in the file, and beside fields', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await goTo(frame, ui, linePages.turned);
  const sideways = await ui.line('The page is turned in the file').boundingBox();
  expect(sideways?.height).toBeGreaterThan((sideways?.width ?? 0) * 3);
  await change(ui, 'The page is turned in the file', 'The page is changed in the file');
  await goTo(frame, ui, linePages.cropped - linePages.turned);
  await change(ui, 'Only a part of the page is seen', 'Only a part of the page is used');
  await goTo(frame, ui, linePages.fields - linePages.cropped);
  await frame.locator('[data-field="name"]').fill('Emma');
  await openTab(frame, 'text');
  await change(ui, 'Name of the child', 'Name of child');
  await ui.layer.click({ position: { x: 300, y: 300 } });
  await page.keyboard.insertText('Hello');
  await page.keyboard.press('Escape');
  const pdf = await saved(page, frame, ui);
  expect(textOf(pdf, linePages.turned)).toContain('The page is changed in the file');
  expect(textOf(pdf, linePages.cropped)).toContain('Only a part of the page is used');
  expect(textOf(pdf, linePages.fields)).toContain('Name of child');
  expect(textOf(pdf, linePages.fields)).toContain('Hello');
  const [field] = pdf.loadPage(linePages.fields).getWidgets();
  expect(field?.getValue()).toBe('Emma');
});

test('says which lines cannot be changed, and why', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { ui } = await open(page, 'en', fixtureFile('text-arabic'));
  await pressLine(ui, ui.says('lineOther'));
  await expect(ui.problem).toHaveText(ui.says('lineScript'));
  await expect(ui.field).toHaveCount(0);
  await expect(ui.typing).toHaveCount(0);
  // Beside it, a new text begins as ever.
  await ui.layer.click({ position: { x: 300, y: 500 } });
  await expect(ui.typing).toBeFocused();
  await expect(ui.problem).toHaveText('');
});

test('says in “Text” to press a line, and in every other tab where that is', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  const how = ui.says((await isTouch(frame)) ? 'lineHowTap' : 'lineHow');
  await expect(ui.note).toHaveText(how);
  for (const tab of ['pages', 'draw', 'sign']) {
    await openTab(frame, tab);
    await expect(ui.note).toHaveText(ui.says('only'));
  }
  // A click on a line places the tick, and changes no line.
  await openTab(frame, 'text');
  await expect(ui.note).toHaveText(how);
  await press(ui.strip.locator('input[value=tick]'));
  await expect(ui.note).toHaveText('');
});

test('a bold line is typed in bold letters', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await goTo(frame, ui, linePages.invoice);
  const weight = () => ui.field.evaluate((field) => getComputedStyle(field).fontWeight);
  await pressLine(ui, 'Barton Garden Services');
  await expect(ui.field).toBeFocused();
  expect(await weight()).toBe('700');
  await page.keyboard.press('Escape');
  await pressLine(ui, '192.00');
  await expect(ui.field).toHaveValue('192.00');
  expect(await weight()).toBe('400');
});

test('a line that cannot be changed is selected and copied with its raised signs @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const file = { name: 'paper.pdf', mimeType: 'application/pdf', buffer: Buffer.from(paperPdf()) };
  const { frame, ui } = await open(page, 'en', file);
  await expect(frame.locator('.stage [data-word]').first()).toBeAttached();
  const line = ui.frame.locator('.line[aria-disabled=true]').first();
  await expect(line).toBeVisible();
  const box = await line.boundingBox();
  if (box === null) throw new Error('Not visible');
  const y = box.y + box.height * 0.6;
  // With a finger the device selects, which no browser on a computer has.
  test.skip(await isTouch(frame), 'The mouse alone is asked here.');
  await pull(page, { x: box.x + 1, y }, { x: box.x + box.width - 1, y });
  expect(await copied(frame)).toBe(paperText.authors.join(', '));
  await expect(ui.field).toHaveCount(0);
});

test('says before the change that a scan stays as it is, and what becomes of a signature', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const scan = await open(page, 'en', fixtureFile('scanned'));
  await expect(scan.ui.note).toHaveText(scan.ui.says('lineScan'));
  await scan.ui.layer.click({ position: { x: 300, y: 300 } });
  await expect(scan.ui.typing).toBeFocused();
  const signed = await open(page, 'en', fixtureFile('collision-first'));
  await expect(signed.ui.note).toContainText(signed.ui.says('lineSigned'));
});

test('begins a new text beside the lines, and puts a tick anywhere', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await ui.layer.click({ position: { x: 300, y: 20 } });
  await expect(ui.typing).toBeFocused();
  await page.keyboard.press('Escape');
  await press(frame.locator('.editor-strip label', { hasText: 'Tick' }));
  await expect(ui.line('27 Mill Road')).toHaveCount(0);
  const box = await ui.layer.boundingBox();
  await ui.layer.click({ position: { x: 150, y: (box?.height ?? 0) * 0.18 } });
  await expect(ui.placed).toHaveCount(1);
});

test('names where the old words still are, and which tool removes them', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await change(ui, 'Dear Mr and Mrs Harper,', 'Dear Mr and Mrs Miller,');
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  const report = frame.locator('[data-lines-left]');
  const [words, pages] = [isolate('Harper'), isolate('1')];
  await expect(report).toContainText(ui.says('lineLeft', { words, pages, count: 1 }));
  await expect(report).toContainText('“Redact PDF”');
});

/** What a person gets who copies now. */
async function copied(frame: Frame): Promise<string> {
  const text = frame.evaluate(
    () =>
      new Promise<string>((resolve) => {
        addEventListener(
          'copy',
          (event) => {
            resolve(event.clipboardData?.getData('text/plain') ?? '');
          },
          { once: true },
        );
      }),
  );
  await frame.page().keyboard.press('ControlOrMeta+c');
  return text;
}
/** From the beginning of a line to its end: by pulling with the mouse, or with a finger that is held. */
async function selectLine(page: Page, ui: Editor, text: string) {
  const box = await ui.line(text).boundingBox();
  if (box === null) throw new Error('Not visible');
  const y = box.y + box.height / 2;
  if (!(await isTouch(ui.frame))) {
    await pull(page, { x: box.x + 1, y }, { x: box.x + box.width - 1, y });
    return;
  }
  // On its first and last word. The picture of a changed line reaches a little further.
  const [from, to] = [box.x + 9, box.x + box.width - 9];
  // No browser on a computer selects with a finger that is held. The device takes the words that lie
  // on top at these places, so they must be there.
  await ui.stage.focus();
  const tool = await page.locator('iframe').boundingBox();
  const places = [from, to].map((x) => [x - (tool?.x ?? 0), y - (tool?.y ?? 0)] as const);
  const isSelected = await ui.frame.evaluate((spots) => {
    const [first, last] = spots.map(([x, y]) =>
      document.elementFromPoint(x, y)?.closest('[data-word]'),
    );
    if (!first || !last) return false;
    const end = last.textContent.trimEnd().length;
    if (first.firstChild === null || last.firstChild === null) return false;
    getSelection()?.setBaseAndExtent(first.firstChild, 0, last.firstChild, end);
    return true;
  }, places);
  expect(isSelected, 'a finger that is held on a line reaches its words').toBe(true);
}

test('a press on a line opens it, and its words can be selected @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await expect(frame.locator('.stage [data-word]').first()).toBeAttached();
  await expect(ui.line('27 Mill Road')).toBeVisible();
  await selectLine(page, ui, '27 Mill Road');
  expect(await copied(frame)).toBe('27 Mill Road');
  await expect(ui.field).toHaveCount(0);
  // The next click takes the selection back, and the one after it opens the line.
  await pressLine(ui, '27 Mill Road');
  await expect(ui.field).toHaveCount(0);
  await pressLine(ui, '27 Mill Road');
  await expect(ui.field).toBeFocused();
});

test('a press on a link in a line opens the line, and with the keyboard the link still works', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await goTo(frame, ui, linePages.linked);
  const link = frame.locator('.stage .page-link');
  await expect(link).toHaveCount(1);
  const box = await link.boundingBox();
  if (box === null) throw new Error('Not visible');
  await expect(ui.line('The opening times are on our website and at the door.')).toBeVisible();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  if (await isTouch(frame)) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(ui.field).toBeFocused();
  await ui.field.press('Escape');
  await expect(ui.field).toHaveCount(0);
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(frame.locator('.reader-panel')).toBeVisible();
  await expect(ui.field).toHaveCount(0);
});

test('what is found and copied are the new words of a line, and no longer the old ones @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await press(frame.locator('[data-reader=search]'));
  const search = frame.getByRole('searchbox');
  const found = frame.locator('.reader-said');
  await search.fill('27 Mill');
  await expect(found).toHaveText(ui.says('readerFound', { at: 1, count: 1 }));

  await change(ui, '27 Mill Road', '84 Mill Road');
  await expect(found).toHaveText(ui.says('readerNone'));
  await search.fill('84 mill');
  await expect(found).toHaveText(ui.says('readerFound', { at: 1, count: 1 }));
  // It is marked where the line stands, over its picture.
  const [mark, line] = [
    await frame.locator('.page-found[data-now=true]').boundingBox(),
    await ui.line('84 Mill Road').boundingBox(),
  ];
  if (mark === null || line === null) throw new Error('Not visible');
  expect(mark.x).toBeGreaterThan(line.x - 1);
  expect(mark.y).toBeGreaterThan(line.y - 1);
  expect(mark.x + mark.width).toBeLessThan(line.x + line.width + 1);
  expect(mark.y + mark.height).toBeLessThan(line.y + line.height + 1);
  await press(frame.locator('[data-reader=close]'));

  // After a change the words of the page are read again. Until they are there, nothing can be selected.
  const words = frame.locator('.stage .page-words');
  await expect(words).toContainText('84 Mill Road');
  await selectLine(page, ui, '84 Mill Road');
  expect(await copied(frame)).toBe('84 Mill Road');
  await press(ui.undo);
  await expect(ui.line('27 Mill Road')).toBeVisible();
  await expect(words).toContainText('27 Mill Road');
  await selectLine(page, ui, '27 Mill Road');
  expect(await copied(frame)).toBe('27 Mill Road');
});

test('a line on the next page opens with the first press, and stays to be seen on every page', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await change(ui, '27 Mill Road', '84 Mill Road');
  await goTo(frame, ui, linePages.invoice);
  await change(ui, '192.00', '1192.00');
  await press(frame.locator('[data-page=earlier]'));
  // Both pages lie in the view.
  const makeSmall = async () => {
    await press(frame.locator('[data-reader=view]'));
    await press(frame.locator('[data-reader=fit-page]'));
    for (let step = 0; step < 2; step++) await press(frame.locator('[data-zoom=minus]'));
  };
  await makeSmall();
  await expect(ui.pictures).toHaveCount(2);

  // Also after the file was made, and somebody goes on.
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  await press(ui.button(ui.t('result.change')));
  await makeSmall();
  await expect(ui.pictures).toHaveCount(2);

  const words = frame.locator(
    `.stage-page[data-number="${String(linePages.invoice)}"] [data-word]`,
  );
  const box = await words.filter({ hasText: '1192.00' }).boundingBox();
  if (box === null) throw new Error('Not visible');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(ui.field).toBeFocused();
  await expect(ui.field).toHaveValue('1192.00');
});

test('a line of an added page is changed with one of the file, and in a file of some pages @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await change(ui, '27 Mill Road', '84 Mill Road');
  await openPages(frame);
  await press(ui.button(ui.says('addPages')));
  await frame
    .locator('.page-panel input[type=file]')
    .setInputFiles([{ ...letter(), name: 'other.pdf' }]);
  await expect(frame.locator('.stage-pages [aria-live]')).toHaveText('Page 2 of 14', WORK);
  await openTab(frame, 'text');
  await change(ui, '27 Mill Road', '95 Mill Road');

  const pdf = await saved(page, frame, ui);
  expect(pdf.countPages()).toBe(14);
  expect(textOf(pdf, 0)).toContain('84 Mill Road');
  expect(textOf(pdf, 1)).toContain('95 Mill Road');
  expect(textOf(pdf, 0) + textOf(pdf, 1)).not.toContain('27 Mill Road');

  await press(ui.button(ui.t('result.change')));
  await openPages(frame);
  await press(ui.button(ui.says('addSave')));
  await ui.ranges.fill('2-3');
  await press(ui.button(ui.says('addSaveNow')));
  await expect(resultLink(frame)).toBeVisible(WORK);
  const some = openPdf((await download(page, resultLink(frame))).bytes);
  expect(some.countPages()).toBe(2);
  expect(textOf(some, 0)).toContain('95 Mill Road');
});

test('some pages are saved only when the line that is open on them is finished', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await type(ui, '27 Mill Road', '27 Žilina Road');
  await expect(ui.problem).toBeVisible();
  await openPages(frame);
  await press(ui.button(ui.says('addSave')));
  await ui.ranges.fill('1-2');
  await press(ui.button(ui.says('addSaveNow')));
  await expect(ui.field).toBeVisible();
  await expect(resultLink(frame)).toHaveCount(0);
  // Its page is not among these.
  await ui.ranges.fill('2-3');
  await press(ui.button(ui.says('addSaveNow')));
  await expect(resultLink(frame)).toBeVisible(WORK);
});

test('a line is changed and drawn over in one save, and the pen opens no line @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  const box = await ui.line('27 Mill Road').boundingBox();
  if (box === null) throw new Error('Not visible');
  await change(ui, '27 Mill Road', '84 Mill Road');
  await openTab(frame, 'draw');
  const middle = box.y + box.height / 2;
  await pull(page, { x: box.x, y: middle }, { x: box.x + box.width, y: middle + 4 });
  await expect(ui.placed).toHaveCount(1);
  await expect(ui.field).toHaveCount(0);
  await expect(ui.pictures).toHaveCount(1);
  // Each is a step of its own.
  await press(ui.undo);
  await expect(ui.placed).toHaveCount(0);
  await press(ui.undo);
  await expect(ui.pictures).toHaveCount(0);
  await press(ui.redo);
  await press(ui.redo);
  await expect(ui.placed).toHaveCount(1);

  const pdf = await saved(page, frame, ui);
  expect(textOf(pdf, 0)).toContain('84 Mill Road');
  expect(textOf(pdf, 0)).not.toContain('27 Mill Road');
  const drawn = pdf.findPage(0).get('Annots');
  expect(drawn.length).toBe(1);
  expect(drawn.get(0).get('Subtype').asName()).toBe('Ink');
});

test('a drawing over a line is taken hold of first, and its line opens beside it', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  const line = await ui.line('27 Mill Road').boundingBox();
  /** The page stands lower while the choices of a tab need more room. */
  const top = async () => (await frame.locator('.stage').boundingBox())?.y ?? 0;
  if (line === null) throw new Error('Not visible');
  const down = line.y - (await top());
  const middle = line.x + line.width / 2;
  await openTab(frame, 'draw');
  await ui.strip.locator('label:has(input[value=box])').click();
  await ui.strip.locator('label:has(input[value=yellow])').click();
  const y = down + (await top());
  await pull(page, { x: middle, y: y - 10 }, { x: middle + 200, y: y + line.height + 10 });
  await expect(ui.placed).toHaveCount(1);
  const pressAt = async (x: number) => {
    await openTab(frame, 'text');
    await page.mouse.click(x, down + (await top()) + line.height / 2);
  };
  await pressAt(middle + 10);
  await expect(frame.locator('[data-tab=draw]')).toHaveAttribute('aria-selected', 'true');
  await expect(ui.field).toHaveCount(0);
  await pressAt(line.x + 8);
  await expect(ui.field).toHaveValue('27 Mill Road');
});
