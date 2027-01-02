import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { isolate } from '@pdf-tools/i18n';
import { linePages } from '../fixtures/letters-invoices.ts';
import {
  expectTool,
  expectWork,
  fixtureFile,
  pressSave,
  resultLink,
  saveButton,
  saveFile,
  toolPages,
  useTool,
} from './frame.ts';
import { movePages, openSearch, withPages, zoomTo } from './editor-ui.ts';
import { act, orderOf, organise } from './organise-ui.ts';
import { paperPdf, paperText } from '../fixtures/paper.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, pull } from './pages-ui.ts';
import { toolLocales } from './site.ts';
import {
  change,
  editor,
  goTo,
  isTouch,
  letter,
  open,
  PHONE,
  pressLine,
  saved,
  textOf,
  type,
  WIDE,
  WORK,
  type Editor,
} from './line-ui.ts';

/** Lines that are in the file already, see docs/tools/edit-pdf-line.md. */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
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
        await change(ui, '27 Mill Road', '84 Mill Road');
        await expect(ui.pictures).toHaveCount(1);
        await goTo(frame, ui, linePages.invoice);
        await change(ui, '192.00', '1192.00');
        await saveFile(frame);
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
    test(`${locale}, ${width}: a first visit takes a tool, a line and one button`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await expectWork(frame, false);
      await expect(saveButton(frame)).toBeInViewport({ ratio: 1 });
      const before = await ui.stage.boundingBox();
      await type(ui, '12 March 2026', '16 March 2026');
      // The page stays under the pointer, and nothing lies over the line.
      expect((await ui.stage.boundingBox())?.y).toBe(before?.y);
      await expect(ui.field).toBeInViewport({ ratio: 1 });
      await expectWork(frame);
      // Straight from the field to the button.
      const pdf = await saved(page, frame);
      expect(textOf(pdf, 0)).toContain('16 March 2026');
      expect(textOf(pdf, 0)).not.toContain('12 March 2026');
    });

    test(`${locale}, ${width}: a letter that the font lacks is named, and nothing is saved`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      const before = await ui.stage.boundingBox();
      await type(ui, '27 Mill Road', '27 M☎ll Road');
      await expect(ui.problem).toContainText('☎');
      // The page stays where it is.
      expect((await ui.stage.boundingBox())?.y).toBe(before?.y);
      await expect(ui.marked).toHaveText(['☎']);
      await expectWork(frame, false);
      await pressSave(frame);
      await expect(frame.locator('.editor-notice')).toContainText(ui.says('lineUnfinished'));
      await expect(resultLink(frame)).toHaveCount(0);
      if (size === PHONE) {
        // Only the sheet goes. In a wide window the key would close the line.
        await page.keyboard.press('Escape');
        await expect(frame.locator('[data-action=start]')).toHaveCount(0);
      }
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
      await expectWork(frame, false);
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
  const pdf = await saved(page, frame);
  expect(textOf(pdf, 0)).toContain('Dear Mrs Harper,');
  await page.keyboard.press('Escape');
  await expect(ui.line('Dear Mrs Harper,')).toBeVisible();
  await expect(ui.pictures).toHaveCount(1);
});

for (const size of [WIDE, PHONE])
  test(`${String(size.width)}: the two ends of a changed line stand below it, and the keys go there @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const { frame, ui } = await open(page);
    await type(ui, '12 March 2026', '16 March 2026');
    const bar = frame.locator('.line-tools .part-floating-bar');
    await expect(bar).toBeVisible();
    await expect(frame.locator('.tool-settings')).toHaveCount(0);
    const [line, stands] = [await ui.field.boundingBox(), await bar.boundingBox()];
    expect(stands?.y).toBeGreaterThan((line?.y ?? 0) + (line?.height ?? 0));
    expect(stands?.x).toBeGreaterThanOrEqual(0);
    expect((stands?.x ?? 0) + (stands?.width ?? 0)).toBeLessThanOrEqual(size.width);
    await page.keyboard.press('Tab');
    await expect(ui.keep).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(ui.field).toBeFocused();
    await expect(ui.field).toHaveValue('16 March 2026');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(ui.done).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(ui.field).toHaveCount(0);
    await expect(bar).toHaveCount(0);
    await expect(ui.line('16 March 2026')).toBeVisible();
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
  await expectWork(frame, false);
  await ui.field.fill('Name of child');
  await expect(ui.problem).toHaveText('');
  await press(ui.done);
  await expect(ui.line('Name of child')).toBeVisible();
  await expectWork(frame);
});

test('one line is one step, and undo goes through lines, texts and pages in turn @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { ui } = await open(page);
  await change(ui, '27 Mill Road', '84 Mill Road');
  await useTool(ui.frame, 'text');
  await ui.layer.click({ position: { x: 300, y: 20 } });
  await expect(ui.typing).toBeFocused();
  await page.keyboard.insertText('Hello');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toHaveCount(1);
  await useTool(ui.frame, 'line');
  await change(ui, '84 Mill Road', '48 Mill Road');
  await press(ui.undo);
  await expect(ui.line('84 Mill Road')).toBeVisible();
  await expect(ui.placed).toHaveCount(1);
  await press(ui.undo);
  await expect(ui.placed).toHaveCount(0);
  await press(ui.undo);
  await expect(ui.line('27 Mill Road')).toBeVisible();
  await expect(ui.pictures).toHaveCount(0);
  await expectWork(ui.frame, false);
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
  await withPages(ui, [1], 'rotate');
  // On its side now, and it opens where it stands.
  const box = await ui.line('84 Mill Road').boundingBox();
  expect(box?.height).toBeGreaterThan((box?.width ?? 0) * 2);
  await change(ui, '84 Mill Road', '48 Mill Road');
  await organise(ui);
  await press(ui.tile(1));
  await page.keyboard.press('Alt+ArrowRight');
  await expect.poll(async () => (await orderOf(ui)).slice(0, 2)).toEqual([1, 0]);
  const pdf = await saved(page, frame);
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
  await useTool(frame, 'line');
  await change(ui, 'Name of the child', 'Name of child');
  await useTool(frame, 'text');
  await ui.layer.click({ position: { x: 300, y: 300 } });
  await page.keyboard.insertText('Hello');
  await page.keyboard.press('Escape');
  const pdf = await saved(page, frame);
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
  // A press beside it takes the reason away, and begins nothing.
  await ui.layer.click({ position: { x: 300, y: 500 } });
  await expect(ui.typing).toHaveCount(0);
  await expect(ui.problem).toHaveText('');
});

test('says once what the tool is for, and with every other tool a press opens no line', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await expect(ui.hint).toHaveText(ui.says((await isTouch(frame)) ? 'lineHowTap' : 'lineHow'));
  const box = await ui.line('27 Mill Road').boundingBox();
  if (box === null) throw new Error('Not visible');
  for (const name of ['select', 'text', 'note']) {
    await useTool(frame, name);
    await expect(ui.line('27 Mill Road')).toHaveCount(0);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(ui.field).toHaveCount(0);
  }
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
  await expect(scan.ui.hint).toHaveText(scan.ui.says('lineScan'));
  await useTool(scan.frame, 'text');
  await scan.ui.layer.click({ position: { x: 300, y: 300 } });
  await expect(scan.ui.typing).toBeFocused();
  const signed = await open(page, 'en', fixtureFile('collision-first'));
  await expect(signed.ui.hint).toContainText(signed.ui.says('lineSigned'));
});

test('a press beside the lines begins nothing, and a new text has a tool of its own', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await ui.layer.click({ position: { x: 300, y: 20 } });
  await expect(ui.typing).toHaveCount(0);
  await expectTool(frame, 'line');
  await useTool(frame, 'text');
  await ui.layer.click({ position: { x: 300, y: 20 } });
  await expect(ui.typing).toBeFocused();
});

test('names where the old words still are, and which tool removes them', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await change(ui, 'Dear Mr and Mrs Harper,', 'Dear Mr and Mrs Miller,');
  await saveFile(frame);
  const report = frame.locator('[data-lines-left]');
  const [words, pages] = [isolate('Harper'), isolate('1')];
  await expect(report).toContainText(ui.says('lineLeft', { words, pages, count: 1 }));
  await expect(report).toContainText('“Redact PDF”');
});

/** Saves two pages as a file of their own, by their places from 1. */
async function saveSome(ui: Editor, first: number, second: number) {
  await press(ui.tile(first));
  await ui.tile(second).click({ modifiers: ['ControlOrMeta'] });
  await act(ui, 'extract');
}

/** What a person gets who copies now. */
async function copied(frame: Frame): Promise<string> {
  // Somebody listens before the key goes down: the two go to the browser on ways of their own.
  const copy = await frame.evaluateHandle(() => {
    const text = new Promise<string>((resolve) => {
      addEventListener(
        'copy',
        (event) => {
          resolve(event.clipboardData?.getData('text/plain') ?? '');
        },
        { once: true },
      );
    });
    return { text };
  });
  await frame.page().keyboard.press('ControlOrMeta+c');
  return copy.evaluate(({ text }) => text);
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

test('a press that began before the lines were there opens its line too @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  const line = await ui.line('27 Mill Road').boundingBox();
  if (line === null) throw new Error('The line is not there');
  await useTool(frame, 'text');
  await expect(ui.line('27 Mill Road')).toHaveCount(0);
  await page.mouse.move(line.x + line.width / 2, line.y + line.height / 2);
  await page.mouse.down();
  // On a slow computer the lines come while the button is down. Here the tool comes then.
  await frame.locator('[data-editor] [data-tool=line]').evaluate((tool: HTMLElement) => {
    tool.click();
  });
  await expect(ui.line('27 Mill Road')).toBeVisible();
  await page.mouse.up();
  await expect(ui.field).toBeFocused();
  await expect(ui.field).toHaveValue('27 Mill Road');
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
  await openSearch(frame);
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
  await movePages(frame, -linePages.invoice);
  // Both pages lie in the view.
  const makeSmall = async () => {
    await zoomTo(frame, 'fit-page');
    for (let step = 0; step < 2; step++) await press(frame.locator('[data-zoom=minus]'));
  };
  await makeSmall();
  await expect(ui.pictures).toHaveCount(2);

  // Also after the file was made, and somebody goes on.
  await saveFile(frame);
  await page.keyboard.press('Escape');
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
  await organise(ui);
  await press(ui.tile(1));
  await press(ui.act('add'));
  const chooser = page.waitForEvent('filechooser');
  await press(frame.locator('[role=menu] [data-item=files]'));
  await (await chooser).setFiles([{ ...letter(), name: 'other.pdf' }]);
  await expect(ui.tiles).toHaveCount(14, WORK);
  await ui.tile(2).dblclick();
  await expect(frame.locator('.stage-at')).toHaveText('Page 2 of 14', WORK);
  await useTool(frame, 'line');
  await change(ui, '27 Mill Road', '95 Mill Road');

  const pdf = await saved(page, frame);
  expect(pdf.countPages()).toBe(14);
  expect(textOf(pdf, 0)).toContain('84 Mill Road');
  expect(textOf(pdf, 1)).toContain('95 Mill Road');
  expect(textOf(pdf, 0) + textOf(pdf, 1)).not.toContain('27 Mill Road');

  await page.keyboard.press('Escape');
  await organise(ui);
  await saveSome(ui, 2, 3);
  await expect(resultLink(frame)).toBeVisible(WORK);
  const some = openPdf((await download(page, resultLink(frame))).bytes);
  expect(some.countPages()).toBe(2);
  expect(textOf(some, 0)).toContain('95 Mill Road');
});

test('a press on another line closes one with other words, and opens the other @cross', async ({
  page,
}) => {
  const { ui } = await open(page);
  await type(ui, '27 Mill Road', '84 Mill Road');
  await expectWork(ui.frame);
  await type(ui, '12 March 2026', '16 March 2026');
  await expect(ui.line('84 Mill Road')).toBeVisible();
});

test('some pages are saved only when the line that is open on them is finished', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await type(ui, '27 Mill Road', '27 ☎ Road');
  await expect(ui.problem).toBeVisible();
  await organise(ui);
  await saveSome(ui, 1, 2);
  await expect(ui.field).toBeVisible();
  await expect(resultLink(frame)).toHaveCount(0);
  // Its page is not among these.
  await organise(ui);
  await saveSome(ui, 2, 3);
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
  await useTool(frame, 'draw');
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

  const pdf = await saved(page, frame);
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
  if (line === null) throw new Error('Not visible');
  const middle = line.x + line.width / 2;
  await useTool(frame, 'shape');
  await pull(
    page,
    { x: middle, y: line.y - 10 },
    { x: middle + 200, y: line.y + line.height + 10 },
  );
  await expect(ui.placed).toHaveCount(1);
  await useTool(frame, 'line');
  await page.mouse.click(middle, line.y + line.height / 2);
  await expect(ui.placed).toBeFocused();
  await expect(ui.field).toHaveCount(0);
  await useTool(frame, 'line');
  await page.mouse.click(line.x + 8, line.y + line.height / 2);
  await expect(ui.field).toHaveValue('27 Mill Road');
});
