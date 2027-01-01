import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createSays, createTranslator, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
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
import { controls, download, dragPage, openPdf, press, tick, tool } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** The fields of a form beside text and pages, see docs/tools/edit-pdf.md. */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
type Fixture = Parameters<typeof fixtureFile>[0];

function editor(frame: Frame, locale: Locale) {
  const ui = controls(frame, locale, ID);
  const t = createTranslator(locale);
  return {
    ...ui,
    says: createSays(locale, ui.labels.says),
    field: (name: string) => frame.locator(`[data-field="${name}"]`),
    fields: frame.locator('.form-control'),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    placed: frame.locator('[data-placed]'),
    layer: frame.locator('.placed-layer'),
    stage: frame.locator('.stage-scroller'),
    at: frame.locator('.stage-pages [aria-live]'),
    strip: frame.locator('.editor-strip'),
    tab: (name: string) => frame.locator(`[data-tab="${name}"]`),
    permanent: frame.locator('[data-option=permanent]'),
    more: frame.locator('[data-action=next-fields]'),
    undo: frame.getByRole('button', { name: t('pages.undo'), exact: true }),
    redo: frame.getByRole('button', { name: t('pages.redo'), exact: true }),
  };
}
type Editor = ReturnType<typeof editor>;

async function open(page: Page, locale: Locale = 'en', name: Fixture = 'form-pages') {
  const frame = await openTool(page, tool(ID, locale));
  const ui = editor(frame, locale);
  await chooseFiles(frame, [fixtureFile(name, 'form.pdf')]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return { frame, ui };
}

/** Clicks the page that is open, at a share of its width and height. */
async function clickPage(ui: Editor, [x, y]: readonly [number, number]) {
  const box = await ui.layer.boundingBox();
  if (box === null) throw new Error('There is no page');
  await ui.layer.click({ position: { x: box.width * x, y: box.height * y } });
}

const later = (frame: Frame) => press(frame.locator('[data-page=later]'));

async function saved(page: Page, frame: Frame, ui: Editor) {
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  return openPdf((await download(page, resultLink(frame))).bytes);
}

const answersIn = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, page) =>
    pdf
      .loadPage(page)
      .getWidgets()
      .map((widget) => [widget.getName(), widget.getValue()]),
  );
const textOf = (pdf: mupdf.PDFDocument, page: number) =>
  pdf.loadPage(page).toStructuredText('').asText();

for (const locale of own) {
  const [name, beside] = locale === 'ar' ? ['منى أحمد', 'مرحبا'] : ['Mona Ahmad', 'Hello'];

  test(`${locale}: fields, text and pages are changed together, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = editor(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
        await openPages(frame);
        await expect(ui.cells.first().locator('img')).toBeVisible();
      },
      async operate() {
        await dragPage(page, ui, 1, 2);
        await press(ui.cell(2));
        await expect(ui.field('name')).toBeVisible();
        const strip = ui.strip.locator('[data-close]');
        if ((await strip.count()) > 0) await press(strip);
        await ui.field('name').click();
        await expect(ui.tab('form')).toHaveAttribute('aria-selected', 'true');
        // Arabic for the form in every language, as its name is written.
        await ui.field('name').fill('منى أحمد');
        await tick(ui.field('size'));
        await clickPage(ui, [0.3, 0.6]);
        await expect(ui.typing).toBeFocused();
        await expect(ui.tab('text')).toHaveAttribute('aria-selected', 'true');
        await page.keyboard.insertText(beside);
        await page.keyboard.press('Escape');
        await expect(ui.placed).toHaveCount(1);
        const pdf = await saved(page, frame, ui);
        expect(answersIn(pdf)).toEqual([
          [
            ['size', 'Large'],
            ['name', 'منى أحمد'],
          ],
          [
            ['agree', 'Yes'],
            ['size', 'Large'],
          ],
          [['notes', '']],
        ]);
        expect(textOf(pdf, 0)).toContain(beside);

        // Made permanent, there are no fields any more, and the answers are words of the page.
        await press(ui.change);
        await expect(ui.field('name')).toHaveValue('منى أحمد');
        await tick(ui.permanent);
        const flat = await saved(page, frame, ui);
        expect(answersIn(flat)).toEqual([[], [], []]);
        for (const word of ['منى', 'أحمد', beside]) expect(textOf(flat, 0)).toContain(word);
      },
    });
  });

  for (const size of [WIDE, PHONE]) {
    const width = String(size.width);
    test(`${locale}, ${width}: a first visit takes a field and one button`, async ({ page }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale, 'forms');
      await expect(ui.start).toBeDisabled();
      await expect(ui.start).toBeInViewport({ ratio: 1 });
      await expect(ui.permanent).toBeInViewport({ ratio: 1 });
      await expect(ui.permanent).not.toBeChecked();
      const before = await ui.stage.boundingBox();
      await ui.field('name').click();
      await expect(ui.field('name')).toBeFocused();
      await expect(ui.tab('form')).toHaveAttribute('aria-selected', 'true');
      // The page stays under the pointer, and nothing lies over it.
      expect((await ui.stage.boundingBox())?.y).toBe(before?.y);
      if (size === PHONE) await expect(ui.strip).toHaveCount(0);
      await ui.field('name').fill(name);
      await expect(ui.field('name')).toBeInViewport({ ratio: 1 });
      await expect(ui.start).toBeEnabled();
      expect(answersIn(await saved(page, frame, ui))[0]?.[0]).toEqual(['name', name]);
    });

    test(`${locale}, ${width}: the tab for a form has no accessibility problems, and fits`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await openTab(frame, 'form');
      await expect(ui.strip).toContainText(ui.says('formHow'));
      await expect(ui.strip.locator('[data-action=next-fields]')).toBeInViewport({ ratio: 1 });
      await expect(ui.start).toBeInViewport({ ratio: 1 });
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
    });

    test(`${locale}, ${width}: a file without fields says so, and where to type`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale, 'plain');
      await expect(ui.permanent).toHaveCount(0);
      await openTab(frame, 'form');
      await expect(ui.strip).toContainText(ui.says('formNone'));
      const close = ui.strip.locator('[data-close]');
      if ((await close.count()) > 0) await press(close);
      await clickPage(ui, [0.6, 0.2]);
      await expect(ui.typing).toBeFocused();
      await expect(ui.tab('text')).toHaveAttribute('aria-selected', 'true');
    });
  }
}

for (const id of [ID, 'fill-form']) {
  test(`${id}: a field stays in its place when its answer is Arabic @cross`, async ({ page }) => {
    const path = toolPages.find((one) => one.id === id && one.locale === 'en')?.path;
    const frame = await openTool(page, path);
    await chooseFiles(frame, [fixtureFile('forms', 'form.pdf')]);
    await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
    const place = async (name: string) => {
      const [field, stage] = [
        await frame.locator(`[data-field="${name}"]`).boundingBox(),
        await frame.locator('.stage').boundingBox(),
      ];
      return Math.round((field?.x ?? 0) - (stage?.x ?? 0));
    };
    const before = await place('name');
    // Both begin at the same distance from the edge of the page, and one of them is Arabic.
    expect(await place('الاسم')).toBe(before);
    await frame.locator('[data-field="name"]').fill('منى أحمد');
    expect(await place('name')).toBe(before);
    // Its letters are as large as the page makes them: 12 points of a page of 595, or what fits the field.
    const [letters, width] = await frame.locator('.stage').evaluate((stage) => {
      const field = stage.querySelector('[data-field="name"]');
      return [field === null ? 0 : parseFloat(getComputedStyle(field).fontSize), stage.clientWidth];
    });
    expect(letters / width).toBeCloseTo(12 / 595, 3);
  });
}

test('a click on a field goes to the field, whatever is open, and one beside it to text', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page, 'en', 'forms');
  for (const from of ['text', 'pages']) {
    await openTab(frame, from);
    await ui.field('country').scrollIntoViewIfNeeded();
    await ui.field('agree').click();
    await expect(ui.tab('form')).toHaveAttribute('aria-selected', 'true');
    await expect(ui.placed).toHaveCount(0);
  }
  // Ticked off and on again: every click arrived.
  await expect(ui.field('agree')).toBeChecked();
  // Beside a field there is always a text, also when a tick was added last.
  await openTab(frame, 'text');
  await press(frame.locator('.editor-strip label', { hasText: 'Tick' }));
  await openTab(frame, 'form');
  await clickPage(ui, [0.7, 0.4]);
  await expect(ui.typing).toBeFocused();
  // From there into a field: the empty box goes, and nothing is left of it.
  await ui.field('name').click();
  await expect(ui.typing).toHaveCount(0);
  await expect(ui.placed).toHaveCount(0);
  await expect(ui.field('name')).toBeFocused();
});

// Safari gives these no focus when they are clicked.
test('a click on a radio button of the open page opens the tab "Form" @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await later(frame);
  await expect(ui.at).toHaveText('Page 2 of 3');
  const button = frame.locator('.stage .form-control[type=radio]').first();
  await expect(button).toBeVisible();
  await expect(ui.tab('form')).toHaveAttribute('aria-selected', 'false');
  await button.click();
  await expect(button).toBeChecked();
  await expect(button).toBeFocused();
  await expect(ui.tab('form')).toHaveAttribute('aria-selected', 'true');
});

test('the main button waits until an answer differs from the file', async ({ page }) => {
  const { frame, ui } = await open(page, 'en', 'forms');
  await expect(ui.start).toBeDisabled();
  await ui.field('name').fill('Mona');
  await expect(ui.start).toBeEnabled();
  await ui.field('name').fill('Sample value');
  await expect(ui.start).toBeDisabled();
  // Answers that the file has already can be made permanent.
  await tick(ui.permanent);
  await expect(ui.start).toBeEnabled();
  const pdf = await saved(page, frame, ui);
  expect(answersIn(pdf)).toEqual([[]]);
  expect(textOf(pdf, 0)).toContain('Sample value');
});

test('one undo goes back through fields, text and pages, and shows where', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await later(frame);
  await ui.field('name').fill('Mona');
  await ui.field('name').press('End');
  await page.keyboard.type(' Ahmad');
  await clickPage(ui, [0.3, 0.6]);
  await expect(ui.typing).toBeFocused();
  await page.keyboard.insertText('Hello');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toHaveCount(1);
  // Playwright would scroll until the page before fills the view, and that one has such a field too.
  await ui.field('size').evaluate((field) => {
    field.scrollIntoView({ block: 'center' });
  });
  await tick(ui.field('size'));
  await expect(ui.at).toHaveText('Page 2 of 3');
  await openPages(frame);
  await press(ui.button(ui.t('pages.later')));
  await expect(ui.at).toHaveText('Page 3 of 3');

  await press(ui.undo);
  await press(ui.undo);
  await expect(ui.field('size')).not.toBeChecked();
  await press(ui.undo);
  await expect(ui.placed).toHaveCount(0);
  await expect(ui.field('name')).toHaveValue('Mona Ahmad');
  // Typing in one field is one step.
  await press(frame.locator('[data-page=earlier]'));
  await press(ui.undo);
  await expect(ui.at).toHaveText('Page 2 of 3');
  await expect(ui.field('name')).toHaveValue('');
  await expect(ui.undo).toHaveAttribute('aria-disabled', 'true');
  await press(ui.redo);
  await expect(ui.field('name')).toHaveValue('Mona Ahmad');
});

test('a form of three pages is filled in with the keyboard alone @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page, 'en', 'form-pages');
  const at = () => frame.evaluate(() => document.activeElement?.getAttribute('data-field'));
  await ui.field('agree').focus();
  await expect(ui.tab('form')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Space');
  await expect(ui.field('agree')).not.toBeChecked();
  await page.keyboard.press('Tab');
  await expect.poll(at).toBe('size');
  // The next page with fields.
  await page.keyboard.press('Tab');
  await expect(ui.at).toHaveText('Page 2 of 3');
  await expect.poll(at).toBe('size');
  await page.keyboard.press('Tab');
  await expect.poll(at).toBe('name');
  await page.keyboard.type('Mona');
  await page.keyboard.press('Tab');
  await expect(ui.at).toHaveText('Page 3 of 3');
  await expect.poll(at).toBe('notes');
  await page.keyboard.type('Later');
  // Back again, to the last field of the page before.
  await page.keyboard.press('Shift+Tab');
  await expect(ui.at).toHaveText('Page 2 of 3');
  await expect.poll(at).toBe('name');
  await page.keyboard.press('Tab');
  await expect.poll(at).toBe('notes');
  await expect(ui.field('notes')).toBeInViewport({ ratio: 1 });
  // After the last field of the file the way goes on, out of the form.
  await page.keyboard.press('Tab');
  await expect.poll(at).not.toBe('notes');
  await expect(ui.at).toHaveText('Page 3 of 3');
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(resultLink(frame)).toBeVisible(WORK);
  const { bytes } = await download(page, resultLink(frame));
  expect(new Map(answersIn(openPdf(bytes)).flat() as [string, string][])).toEqual(
    new Map([
      ['agree', 'Off'],
      ['size', 'Small'],
      ['name', 'Mona'],
      ['notes', 'Later'],
    ]),
  );
});

test('the way to more fields follows the new order of the pages', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await openTab(frame, 'form');
  await expect(ui.more).toHaveText(ui.t('form.next', { page: 2 }));
  await press(ui.more);
  await expect(ui.at).toHaveText('Page 2 of 3');
  // It puts the focus into the first field there.
  await expect(ui.field('size')).toBeFocused();
  await openPages(frame);
  await dragPage(page, ui, 1, 3);
  await openTab(frame, 'form');
  await expect(ui.at).toHaveText('Page 1 of 3');
  await expect(ui.more).toHaveText(ui.t('form.next', { page: 2 }));
  await press(ui.more);
  await expect(ui.field('notes')).toBeFocused();
});

test('390: the field that is typed in comes into view, enlarged and with the keyboard', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  const { frame, ui } = await open(page, 'en', 'forms');
  for (let step = 0; step < 3; step++) await press(frame.locator('[data-zoom=plus]'));
  await ui.stage.evaluate((stage) => {
    stage.scrollTo({ top: 0, left: 0 });
  });
  await openTab(frame, 'form');
  await expect(ui.strip).toBeVisible();
  await ui.field('colours').focus();
  await expect(ui.strip).toHaveCount(0);
  await expect(ui.field('colours')).toBeInViewport({ ratio: 0.5 });
  const [field, start] = [
    await ui.field('colours').boundingBox(),
    await frame.locator('.start').boundingBox(),
  ];
  expect((field?.y ?? 0) + (field?.height ?? 0)).toBeLessThanOrEqual(start?.y ?? 0);
});

test('a form that cannot be filled in is explained, and the page can be written on', async ({
  page,
}) => {
  const { frame, ui } = await open(page, 'en', 'form-xfa-only');
  await openTab(frame, 'form');
  await expect(ui.strip).toContainText(ui.t('form.xfa'));
  await expect(ui.permanent).toHaveCount(0);
  await expect(ui.fields).toHaveCount(0);
});

test('fields that may not be changed stay as they are', async ({ page }) => {
  const { frame, ui } = await open(page, 'en', 'form-detailed');
  await expect(ui.fields).toHaveCount(6);
  await expect(ui.field('fixed')).toHaveCount(0);
  await expect(ui.field('hidden')).toHaveCount(0);
  await ui.field('city').first().fill('عمّان');
  await expect(ui.field('city').nth(1)).toHaveValue('عمّان');
  await ui.field('days').selectOption(['mo', 'we']);
  const [values = []] = answersIn(await saved(page, frame, ui));
  expect(new Map(values as [string, string][]).get('fixed')).toBe('Do not change');
  expect(new Map(values as [string, string][]).get('city')).toBe('عمّان');
});

test('the answers go with the file, and the choice at the save, too', async ({ page }) => {
  const { frame, ui } = await open(page, 'en', 'forms');
  await ui.field('name').fill('Mona');
  await tick(ui.permanent);
  await frame.locator('input[type=file]').setInputFiles([fixtureFile('form-pages', 'other.pdf')]);
  await expect(frame.locator('[data-file] [data-name]')).toHaveText(['other.pdf']);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  await expect(ui.permanent).not.toBeChecked();
  await expect(ui.start).toBeDisabled();
});

for (const size of [WIDE, PHONE]) {
  test(`${String(size.width)}: the height of the tool does not say whether a file has a form`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const heightWith = async (name: Fixture) => {
      const { frame } = await open(page, 'en', name);
      await openTab(frame, 'form');
      // The shell sizes the frame from what the frame reports.
      await page.waitForTimeout(300);
      return page.locator('#tool-frame iframe').evaluate((element) => element.clientHeight);
    };
    const withFields = await heightWith('form-pages');
    expect(await heightWith('plain')).toBe(withFields);
    expect(await heightWith('form-xfa-only')).toBe(withFields);
  });
}
