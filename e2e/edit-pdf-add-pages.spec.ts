import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createSays, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import { photoJpeg } from '../fixtures/pictures.ts';
import { chooseFiles, fixtureFile, openPages, openTool, pdfFile, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { controls, download, openPdf, press, tool, type Ui } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Pages of other files, images and empty pages in the editor, see docs/tools/edit-pdf-add-pages.md. */
const ID = 'edit-pdf';
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };

const photo = (options: Parameters<typeof photoJpeg>[0], name = 'photo.jpg') => ({
  ...{ name, mimeType: 'image/jpeg' },
  buffer: Buffer.from(photoJpeg(options)),
});

function editor(frame: Frame, locale: Locale) {
  const ui = controls(frame, locale, ID);
  const says = createSays(locale, ui.labels.says);
  return {
    ...ui,
    says,
    at: frame.locator('.stage-pages [aria-live]'),
    typing: frame.getByRole('textbox', { name: ui.t('text.typing') }),
    layer: frame.locator('.placed-layer'),
    panel: frame.locator('.page-panel'),
    picker: frame.locator('.page-panel input[type=file]'),
    alert: frame.locator('.page-panel [role=alert]'),
    password: frame.locator('.page-panel input[type=password]'),
    undo: ui.button(ui.t('pages.undo')),
    redo: ui.button(ui.t('pages.redo')),
    current: frame.locator('.page-cell[aria-current]'),
    hint: frame.locator('.start-says'),
  };
}
type Editor = ReturnType<typeof editor>;

async function open(page: Page, locale: Locale = 'en', file = pdfFile('report.pdf', 3)) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = editor(frame, locale);
  await chooseFiles(frame, [file]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  await openPages(frame);
  await expect(ui.cells.first()).toBeVisible();
  return { frame, ui };
}
const openPanel = async (ui: Editor, name: 'addPages' | 'addSave') => {
  const button = ui.button(ui.says(name));
  await press(button);
  await expect(button).toHaveAttribute('aria-expanded', 'true');
};

/** Clicks the open page, and types there. */
async function write(page: Page, frame: Frame, ui: Editor, text: string) {
  await press(frame.locator('[data-tab=text]'));
  const close = frame.locator('.editor-strip [data-close]');
  if ((await close.count()) > 0) await press(close);
  const box = await ui.layer.boundingBox();
  if (box === null) throw new Error('There is no page to write on');
  await ui.layer.click({ position: { x: box.width * 0.4, y: box.height * 0.3 } });
  await expect(ui.typing).toBeFocused();
  await page.keyboard.insertText(text);
  await page.keyboard.press('Escape');
  await openPages(frame);
}

const linesOf = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, page) =>
    pdf.loadPage(page).toStructuredText('').asText().replaceAll(/\s+/g, ' ').trim(),
  );
/** The pages of the result, by what is printed on them: a number of the first file, or anything else. */
const pagesOf = (pdf: mupdf.PDFDocument) =>
  linesOf(pdf).map((text) => Number(/page (\d+) line/.exec(text)?.[1] ?? 0) || text);
async function saved(page: Page, frame: Frame, ui: Ui) {
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  const { name, bytes } = await download(page, resultLink(frame));
  return { name, bytes, pdf: openPdf(bytes) };
}

for (const locale of toolLocales) {
  test(`${locale}: a PDF, a photo and an empty page are added, written on and saved, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = editor(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
      },
      async operate() {
        await openPanel(ui, 'addPages');
        // After the open page, unless somebody says otherwise.
        await ui.picker.setInputFiles([
          fixtureFile('collision-first'),
          photo({ size: [1200, 800], orientation: 6, place: 'SECRET' }),
        ]);
        await expect(ui.cells).toHaveCount(6, WORK);
        await expect(ui.at).toHaveText(ui.t('stage.page', { page: 2, total: 6 }));
        await expect(ui.current).toHaveAccessibleName(ui.says('addName', { position: 2 }));
        await write(page, frame, ui, 'Added');
        await press(frame.getByRole('radio', { name: ui.says('addBefore', { page: 2 }) }));
        await press(ui.button(ui.says('addBlank')));
        await expect(ui.cells).toHaveCount(7);
        await expect(ui.current.locator('img')).toBeVisible(WORK);
        await press(ui.start);
        await expect(resultLink(frame)).toBeVisible(WORK);
      },
    });
    const { name, bytes } = await download(page, resultLink(frame));
    expect(name).toBe('report-edited.pdf');
    const pdf = openPdf(bytes);
    expect(pagesOf(pdf)).toEqual([
      1,
      '',
      expect.stringMatching(/The first file, page 1.*Added|Added.*The first file, page 1/),
      expect.stringContaining('The first file, page 2'),
      '',
      2,
      3,
    ]);
    // As large as the page that was open, and the photo upright.
    expect(pdf.loadPage(1).getBounds()).toEqual(pdf.loadPage(2).getBounds());
    const [left, top, right, bottom] = pdf.loadPage(4).getBounds();
    expect(right - left).toBeGreaterThan(bottom - top);
    // The place where the photo was taken is in the photo alone.
    expect(Buffer.from(bytes).includes('SECRET')).toBe(false);
    expect(pdf.saveToBuffer('decompress').asString()).not.toContain('SECRET');
  });

  for (const size of [WIDE, PHONE]) {
    test(`${locale}, ${String(size.width)}: a first visit adds a page, and saves two of the pages`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await expect(ui.start).toBeDisabled();
      await openPanel(ui, 'addPages');
      // The line of the file says how many pages it has now.
      const pages = frame.locator('.files .hint > span');
      await expect(pages).toHaveText(ui.t('files.pages', { count: 3 }));
      await ui.picker.setInputFiles([fixtureFile('collision-first')]);
      await expect(ui.cells).toHaveCount(5, WORK);
      await expect(pages).toHaveText(ui.t('files.pages', { count: 5 }));
      // Between its arrows, also where the words are long.
      const [before, at, after] = await Promise.all(
        [
          '[data-page=earlier]',
          size === PHONE ? '.stage-at-short' : '.stage-at',
          '[data-page=later]',
        ].map((one) => frame.locator(one).first().boundingBox()),
      );
      if (!before || !at || !after) throw new Error('Not visible');
      const [first, last] = [before, after].toSorted((a, b) => a.x - b.x) as [typeof at, typeof at];
      expect(first.x + first.width).toBeLessThanOrEqual(at.x + 0.5);
      expect(at.x + at.width).toBeLessThanOrEqual(last.x + 0.5);
      await expect(ui.start).toBeEnabled();
      await expect(ui.start).toBeInViewport({ ratio: 1 });
      const violations = async () =>
        (await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => [
          id,
          nodes.map((node) => node.html),
        ]);
      expect(await violations()).toEqual([]);

      await openPanel(ui, 'addSave');
      const save = ui.button(ui.says('addSaveNow'));
      await expect(save).toHaveAttribute('aria-disabled', 'true');
      for (const number of [1, 3]) {
        await press(frame.getByRole('checkbox', { name: ui.says('addPick', { page: number }) }));
      }
      // A box is ticked, and the page that is open stays open.
      await expect(ui.at).toHaveText(ui.t('stage.page', { page: 2, total: 5 }));
      await expect(ui.ranges).toHaveValue('1, 3');
      expect(await violations()).toEqual([]);
      await press(save);
      await expect(resultLink(frame)).toBeVisible(WORK);
      const { name, bytes } = await download(page, resultLink(frame));
      expect(name).toBe('report-extracted.pdf');
      expect(pagesOf(openPdf(bytes))).toEqual([
        1,
        expect.stringContaining('The first file, page 2'),
      ]);
      // The work is still there, for the whole file.
      await press(ui.change);
      await openPages(frame);
      await expect(ui.cells).toHaveCount(5);
    });
  }
}

test('undo takes all pages of one choice away, and redo brings them back without the file @cross', async ({
  page,
}) => {
  const { frame, ui } = await open(page);
  await openPanel(ui, 'addPages');
  await ui.picker.setInputFiles([fixtureFile('collision-first'), pdfFile('more.pdf', 2)]);
  await expect(ui.cells).toHaveCount(7, WORK);
  await press(ui.undo);
  await expect(ui.cells).toHaveCount(3);
  await expect(ui.start).toBeDisabled();
  await press(ui.redo);
  await expect(ui.cells).toHaveCount(7);
  await expect(ui.at).toHaveText(ui.t('stage.page', { page: 2, total: 7 }));
  await expect(ui.current.locator('img')).toBeVisible(WORK);
  const { pdf } = await saved(page, frame, ui);
  expect(pagesOf(pdf)).toEqual([
    1,
    expect.stringContaining('The first file, page 1'),
    expect.stringContaining('The first file, page 2'),
    1,
    2,
    2,
    3,
  ]);
});

test('a file with a password asks for it, a wrong one is said, and it can be left out @cross', async ({
  page,
}) => {
  const { ui } = await open(page);
  await openPanel(ui, 'addPages');
  await ui.picker.setInputFiles([fixtureFile('encrypted-aes-256', 'locked.pdf')]);
  await expect(ui.password).toBeFocused(WORK);
  await expect(ui.start).toBeDisabled();
  await expect(ui.hint).toHaveText(ui.says('addLocked'));
  await page.keyboard.type('wrong');
  await page.keyboard.press('Enter');
  await expect(ui.panel.getByText(ui.t('password.wrong'))).toBeVisible();
  await press(ui.button(ui.says('addOut')));
  await expect(ui.password).toHaveCount(0);
  await expect(ui.cells).toHaveCount(3);

  await ui.picker.setInputFiles([fixtureFile('encrypted-aes-256', 'locked.pdf')]);
  await expect(ui.password).toBeFocused(WORK);
  await page.keyboard.type('secret');
  await page.keyboard.press('Enter');
  await expect(ui.password).toHaveCount(0);
  await expect(ui.cells).not.toHaveCount(3);
  await expect(ui.start).toBeEnabled();
});

test('a damaged file and one of another kind are named, and the rest is added', async ({
  page,
}) => {
  const { ui } = await open(page);
  await openPanel(ui, 'addPages');
  await ui.picker.setInputFiles([
    { name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7 nothing') },
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('text') },
    pdfFile('more.pdf', 1),
  ]);
  await expect(ui.cells).toHaveCount(4, WORK);
  await expect(ui.alert).toContainText('broken.pdf');
  await expect(ui.alert).toContainText(ui.t('files.wrongType', { count: 1 }));
  // The next try says nothing of it any more.
  await press(ui.button(ui.says('addBlank')));
  await expect(ui.cells).toHaveCount(5);
  await expect(ui.alert).toBeEmpty();
});

test('fields with the same name are filled in apart, and both answers are saved', async ({
  page,
}) => {
  const { frame, ui } = await open(page, 'en', fixtureFile('collision-first', 'form.pdf'));
  const field = frame.locator('[data-field=name]');
  const fill = async (value: string) => {
    await press(frame.locator('[data-tab=form]'));
    await field.fill(value);
    await openPages(frame);
  };
  await fill('Mona');
  await openPanel(ui, 'addPages');
  await ui.picker.setInputFiles([fixtureFile('collision-first', 'other.pdf')]);
  await expect(ui.cells).toHaveCount(4, WORK);
  await expect(ui.at).toHaveText(ui.t('stage.page', { page: 2, total: 4 }));
  await fill('Omar');
  const { pdf } = await saved(page, frame, ui);
  const answers = [0, 1].map(
    (at) =>
      pdf
        .loadPage(at)
        .getWidgets()
        .filter((widget) => widget.isText())
        .map((widget) => [widget.getName(), widget.getValue()])[0],
  );
  expect(answers).toEqual([
    ['name', 'Mona'],
    ['name_2', 'Omar'],
  ]);
});

test('everything works with the keys alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await ui.button(ui.says('addPages')).focus();
  await page.keyboard.press('Enter');
  await ui.panel.getByRole('radio').last().focus();
  await page.keyboard.press('ArrowUp');
  await expect(ui.panel.getByRole('radio').first()).toBeChecked();
  await ui.button(ui.says('addBlank')).focus();
  await page.keyboard.press('Enter');
  await expect(ui.cells).toHaveCount(4, WORK);
  await expect(ui.at).toHaveText(ui.t('stage.page', { page: 1, total: 4 }));
  await expect(frame.getByRole('status').filter({ hasText: '1 page added.' })).toHaveCount(1);

  await ui.button(ui.says('addSave')).focus();
  await page.keyboard.press('Enter');
  const box = (number: number) =>
    frame.getByRole('checkbox', { name: ui.says('addPick', { page: number }) });
  // The arrows go from page to page, and Space on the box chooses without opening the page.
  await ui.focused.focus();
  await page.keyboard.press('ArrowDown');
  await box(2).focus();
  await page.keyboard.press('Space');
  await expect(box(2)).toBeChecked();
  await expect(ui.at).toHaveText(ui.t('stage.page', { page: 1, total: 4 }));
  await ui.ranges.fill('2-3');
  await expect(box(3)).toBeChecked();
  await ui.button(ui.says('addSaveNow')).focus();
  await page.keyboard.press('Enter');
  await expect(resultLink(frame)).toBeVisible(WORK);
  const { name, bytes } = await download(page, resultLink(frame));
  expect(name).toBe('report-pages-2-3.pdf');
  expect(pagesOf(openPdf(bytes))).toEqual([1, 2]);
});

test.describe('with a finger', () => {
  test.use({ hasTouch: true, viewport: PHONE });

  test('a tap on the box chooses a small page, and a tap beside it opens the page', async ({
    page,
  }) => {
    const { frame, ui } = await open(page);
    await ui.button(ui.says('addPages')).tap();
    await frame.getByRole('radio', { name: ui.says('addBefore', { page: 1 }) }).tap();
    await ui.button(ui.says('addBlank')).tap();
    await expect(ui.cells).toHaveCount(4, WORK);
    await ui.button(ui.says('addSave')).tap();
    const box = frame.getByRole('checkbox', { name: ui.says('addPick', { page: 2 }) });
    // Large enough for a finger, with its label around it.
    const target = await frame.locator('.page-pick').first().boundingBox();
    expect(Math.min(target?.width ?? 0, target?.height ?? 0)).toBeGreaterThanOrEqual(44);
    await box.tap();
    await expect(box).toBeChecked();
    await expect(ui.at).toHaveText(ui.t('stage.page', { page: 1, total: 4 }));
    await ui.cell(1).locator('.page-number').tap();
    await expect(ui.at).toHaveText(ui.t('stage.page', { page: 2, total: 4 }));
    await expect(box).toBeChecked();
    await ui.button(ui.says('addSaveNow')).tap();
    await expect(resultLink(frame)).toBeVisible(WORK);
    const { name } = await download(page, resultLink(frame));
    expect(name).toBe('report-page-2.pdf');
  });
});
