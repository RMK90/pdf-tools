import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import {
  chooseFiles,
  expectTool,
  expectWork,
  fixtureFile,
  openTool,
  resultLink,
  saveButton,
  saveFile,
  toolPages,
  useTool,
} from './frame.ts';
import { openOther } from './editor-ui.ts';
import { doubleTap } from './fingers.ts';
import { act, orderOf, organise, organiser } from './organise-ui.ts';
import { expectNoNetwork } from './no-network.ts';
import { expectNothingMoves } from './screen-measures.ts';
import { download, openPdf, press, tick, tool } from './pages-ui.ts';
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
  const t = createTranslator(locale);
  return {
    ...organiser(frame, locale),
    field: (name: string) => frame.locator(`[data-field="${name}"]`),
    fields: frame.locator('.form-control'),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    placed: frame.locator('[data-placed]'),
    layer: frame.locator('.placed-layer'),
    stage: frame.locator('.stage-scroller'),
    at: frame.locator('.stage-at'),
    banner: frame.locator('.part-banner'),
    next: frame.locator('.part-banner button').first(),
    permanent: frame.locator('[data-option=permanent]'),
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

/** What is chosen for the save, which stands beside its button. */
async function makePermanent(frame: Frame, ui: Editor) {
  await press(frame.locator(':is([data-split=more], [data-action=save-sheet])'));
  await tick(ui.permanent);
  await frame.page().keyboard.press('Escape');
  await expect(ui.permanent).toHaveCount(0);
}

const later = (frame: Frame) => press(frame.locator('[data-page=later]'));

async function saved(page: Page, frame: Frame) {
  await saveFile(frame);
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
      },
      async operate() {
        await organise(ui);
        await press(ui.tile(1));
        await page.keyboard.press(locale === 'ar' ? 'Alt+ArrowLeft' : 'Alt+ArrowRight');
        await expect.poll(() => orderOf(ui)).toEqual([1, 0, 2]);
        await ui.tile(1).dblclick();
        await expect(ui.field('name')).toBeVisible();
        await ui.field('name').click();
        await expectTool(frame, 'select');
        // Arabic for the form in every language, as its name is written.
        await ui.field('name').fill('منى أحمد');
        await tick(ui.field('size'));
        await useTool(frame, 'text');
        await clickPage(ui, [0.3, 0.6]);
        await expect(ui.typing).toBeFocused();
        await page.keyboard.insertText(beside);
        await page.keyboard.press('Escape');
        await expect(ui.placed).toHaveCount(1);
        const pdf = await saved(page, frame);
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
        await page.keyboard.press('Escape');
        await expect(ui.field('name')).toHaveValue('منى أحمد');
        await makePermanent(frame, ui);
        const flat = await saved(page, frame);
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
      await expectWork(frame, false);
      await expect(saveButton(frame)).toBeInViewport({ ratio: 1 });
      await expect(ui.banner).toBeInViewport({ ratio: 1 });
      const before = await ui.stage.boundingBox();
      await ui.field('name').click();
      await expect(ui.field('name')).toBeFocused();
      await expectTool(frame, 'select');
      // The page stays under the pointer, and nothing lies over it.
      expect((await ui.stage.boundingBox())?.y).toBe(before?.y);
      await ui.field('name').fill(name);
      await expect(ui.field('name')).toBeInViewport({ ratio: 1 });
      await expectWork(frame);
      expect(answersIn(await saved(page, frame))[0]?.[0]).toEqual(['name', name]);
    });

    test(`${locale}, ${width}: the line about a form says how many fields, leads to them, and can be closed`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await expect(ui.banner).toContainText(ui.says('formBanner', { count: 4 }));
      await expect(ui.next).toHaveText(ui.says('formNext'));
      await expect(saveButton(frame)).toBeInViewport({ ratio: 1 });
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
      await press(ui.next);
      await expect(ui.field('agree')).toBeFocused();
      // One line, and nothing moves below the hand when it goes.
      expect((await ui.banner.boundingBox())?.height).toBeLessThanOrEqual(46);
      await expectNothingMoves(ui.field('agree'), () =>
        press(ui.banner.getByRole('button', { name: ui.t('viewer.close') })),
      );
      await expect(ui.banner).toHaveCount(0);
      // The fields are there as before.
      await expect(ui.field('agree')).toBeVisible();
    });

    test(`${locale}, ${width}: a file without fields has no such line, and no choice for answers`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale, 'plain');
      await expect(ui.banner).toHaveCount(0);
      await press(frame.locator(':is([data-split=more], [data-action=save-sheet])'));
      await expect(frame.locator('[data-option=password]')).toBeVisible();
      await expect(ui.permanent).toHaveCount(0);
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

test('a click on a field goes to the field, whichever tool is on, and one beside it does nothing', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page, 'en', 'forms');
  for (const from of ['text', 'line', 'highlight']) {
    await useTool(frame, from);
    await ui.field('country').scrollIntoViewIfNeeded();
    await ui.field('agree').click();
    await expectTool(frame, 'select');
    await expect(ui.placed).toHaveCount(0);
  }
  // Ticked off, on and off again: every click arrived.
  await expect(ui.field('agree')).not.toBeChecked();
  await clickPage(ui, [0.7, 0.4]);
  await expect(ui.placed).toHaveCount(0);
  // From an empty box into a field: the box goes, and nothing is left of it.
  await useTool(frame, 'text');
  await clickPage(ui, [0.7, 0.4]);
  await expect(ui.typing).toBeFocused();
  await ui.field('name').click();
  await expect(ui.typing).toHaveCount(0);
  await expect(ui.placed).toHaveCount(0);
  await expect(ui.field('name')).toBeFocused();
});

// Safari gives these no focus when they are clicked.
test('a click on a radio button of the open page gives it the focus and ends the tool @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await later(frame);
  await expect(ui.at).toHaveText('Page 2 of 3');
  const button = frame.locator('.stage .form-control[type=radio]').first();
  await expect(button).toBeVisible();
  await useTool(frame, 'text');
  await button.click();
  await expect(button).toBeChecked();
  await expect(button).toBeFocused();
  await expectTool(frame, 'select');
});

test('the main button waits until an answer differs from the file', async ({ page }) => {
  const { frame, ui } = await open(page, 'en', 'forms');
  await expectWork(frame, false);
  await ui.field('name').fill('Mona');
  await expectWork(frame);
  await ui.field('name').fill('Sample value');
  await expectWork(frame, false);
  // Answers that the file has already can be made permanent.
  await makePermanent(frame, ui);
  await expectWork(frame);
  const pdf = await saved(page, frame);
  expect(answersIn(pdf)).toEqual([[]]);
  expect(textOf(pdf, 0)).toContain('Sample value');
});

// On page 2, with its field at the lower edge, the end of page 1 fills more of the view and is about to open.
for (const what of ['a field', 'an empty place'])
  test(`a press on ${what} of the open page keeps it open, whatever fills the view @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(WIDE);
    const { frame, ui } = await open(page);
    await later(frame);
    await expect(ui.at).toHaveText('Page 2 of 3');
    const size = ui.field('size');
    // In one go, as a quick hand does it: the other page opens after 100 ms.
    await size.evaluate((field, isField) => {
      field.scrollIntoView({ block: 'end' });
      const { right, top } = field.getBoundingClientRect();
      const there = document.elementFromPoint(right + 120, top + 10);
      const pressed = isField ? field : there;
      const at = { bubbles: true, cancelable: true, button: 0, clientX: right + 120, clientY: top };
      pressed?.dispatchEvent(new PointerEvent('pointerdown', { ...at, pointerType: 'mouse' }));
      if (pressed instanceof HTMLElement) pressed.click();
    }, what === 'a field');
    const [first, second] = [0, 1].map((number) =>
      frame.locator(`[data-number="${String(number)}"]`),
    );
    const seen = async (one = first) => {
      const [box, view] = [await one?.boundingBox(), await ui.stage.boundingBox()];
      if (!box || !view) return 0;
      return Math.min(box.y + box.height, view.y + view.height) - Math.max(box.y, view.y);
    };
    await expect.poll(async () => (await seen()) - (await seen(second))).toBeGreaterThan(50);
    // Longer than it takes another page to open.
    await page.waitForTimeout(400);
    await expect(second ?? ui.stage).toHaveClass(/\bstage\b(?!-)/);
    await expect(ui.at).toHaveText('Page 2 of 3');
    if (what === 'a field') await expect(size).toBeChecked();
    // Once the view moves on, the page that fills it opens as before.
    await ui.stage.evaluate((view) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      view.scrollTop -= 40;
    });
    await expect(ui.at).toHaveText('Page 1 of 3');
    await expect(first ?? ui.stage).toHaveClass(/\bstage\b(?!-)/);
  });

test('one undo goes back through fields, text and pages, and shows where', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  await later(frame);
  await ui.field('name').fill('Mona');
  await ui.field('name').press('End');
  await page.keyboard.type(' Ahmad');
  await useTool(frame, 'text');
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
  await later(frame);
  await expect(ui.at).toHaveText('Page 3 of 3');
  await organise(ui);
  await press(ui.tile(3));
  await act(ui, 'rotate');
  await press(ui.act('done'));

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
  await saveButton(frame).focus();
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

test('"Next field" goes from field to field, in the new order of the pages, and round again @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  const at = () => frame.evaluate(() => document.activeElement?.getAttribute('data-field'));
  await organise(ui);
  await press(ui.tile(1));
  await page.keyboard.press('Alt+ArrowRight');
  await expect.poll(() => orderOf(ui)).toEqual([1, 0, 2]);
  await ui.tile(1).dblclick();
  await expect(ui.at).toHaveText('Page 1 of 3');
  const seen: unknown[] = [];
  for (let step = 0; step < 6; step++) {
    await press(ui.next);
    await expect.poll(at).not.toBe(null);
    seen.push([await ui.at.textContent(), await at()]);
  }
  expect(seen).toEqual([
    ['Page 1 of 3', 'size'],
    ['Page 1 of 3', 'name'],
    ['Page 2 of 3', 'agree'],
    ['Page 2 of 3', 'size'],
    ['Page 3 of 3', 'notes'],
    ['Page 1 of 3', 'size'],
  ]);
});

test.describe('with a finger', () => {
  test.use({ hasTouch: true });
  test('390: the field that is typed in comes into view, enlarged and with the keyboard', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    const { frame, ui } = await open(page, 'en', 'forms');
    const middle = await ui.stage.boundingBox();
    if (middle === null) throw new Error('There is no page');
    // Below all fields: a tap beside one is for that field in Chrome and in Safari.
    await doubleTap(page, { x: middle.x + middle.width / 2, y: middle.y + middle.height * 0.85 });
    await expect
      .poll(async () => (await ui.field('colours').boundingBox())?.width)
      .toBeGreaterThan(300);
    await ui.field('colours').focus();
    // All of it that the window has room for, and not only the half that was there by chance.
    await expect(ui.field('colours')).toBeInViewport({ ratio: 0.9 });
    const [field, bar] = [
      await ui.field('colours').boundingBox(),
      await frame.locator('.part-bottom-bar').boundingBox(),
    ];
    expect((field?.y ?? 0) + (field?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0);
  });
});

test('a form that cannot be filled in is explained, and the page can be written on', async ({
  page,
}) => {
  const { frame, ui } = await open(page, 'en', 'form-xfa-only');
  await expect(ui.banner).toContainText(ui.t('form.xfa'));
  await expect(ui.fields).toHaveCount(0);
  await useTool(frame, 'text');
  await clickPage(ui, [0.6, 0.2]);
  await expect(ui.typing).toBeFocused();
});

test('fields that may not be changed stay as they are', async ({ page }) => {
  const { frame, ui } = await open(page, 'en', 'form-detailed');
  await expect(ui.fields).toHaveCount(6);
  await expect(ui.field('fixed')).toHaveCount(0);
  await expect(ui.field('hidden')).toHaveCount(0);
  await ui.field('city').first().fill('عمّان');
  await expect(ui.field('city').nth(1)).toHaveValue('عمّان');
  await ui.field('days').selectOption(['mo', 'we']);
  const [values = []] = answersIn(await saved(page, frame));
  expect(new Map(values as [string, string][]).get('fixed')).toBe('Do not change');
  expect(new Map(values as [string, string][]).get('city')).toBe('عمّان');
});

test('the answers go with the file, and the choice at the save, too', async ({ page }) => {
  const { frame, ui } = await open(page, 'en', 'forms');
  await ui.field('name').fill('Mona');
  await makePermanent(frame, ui);
  await openOther(page, frame, fixtureFile('form-pages', 'other.pdf'));
  await expectWork(frame, false);
  await expect(ui.field('agree')).toBeChecked();
});

for (const size of [WIDE, PHONE]) {
  test(`${String(size.width)}: the shell learns nothing of whether a file has a form`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.addInitScript(() => {
      const heard: unknown[] = [];
      Object.assign(window, { heard });
      if (window.parent === window)
        addEventListener('message', ({ data }) => {
          // Without the number that ties the two together, which is another one each time.
          heard.push({ ...(data as Record<string, unknown>), nonce: undefined });
        });
    });
    const toldOf = async (name: Fixture) => {
      await open(page, 'en', name);
      // All that the frame sends after a change of its size.
      await page.waitForTimeout(300);
      return {
        said: await page.evaluate(() =>
          (window as unknown as { heard: { type?: string }[] }).heard.filter(
            ({ type }) => type !== 'resize' && type !== 'height',
          ),
        ),
        place: await page.locator('#tool-frame iframe').boundingBox(),
      };
    };
    const withFields = await toldOf('form-pages');
    expect(await toldOf('plain')).toEqual(withFields);
    expect(await toldOf('form-xfa-only')).toEqual(withFields);
  });
}
