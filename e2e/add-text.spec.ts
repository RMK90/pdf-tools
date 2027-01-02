import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, longDate, toolContent, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import { fixture } from '../fixtures/index.ts';
import { shownLines, writtenFonts, writtenLines } from '../fixtures/written-text.ts';
import { chooseFiles, fixtureFile, openTool, pdfFile, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, pull, putOnPage, tick } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Text, marks and dates on pages, see docs/tools/add-text.md. */
const both = toolLocales;
const WORK = { timeout: 30_000 };

function controls(frame: Frame, locale: Locale) {
  const t = createTranslator(locale);
  const labels = toolContent['add-text']?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  const button = (name: string) => frame.getByRole('button', { name, exact: true });
  return {
    t,
    labels,
    choice: (name: string) =>
      frame.locator('.workspace-side').getByRole('radio', { name, exact: true }),
    start: frame.locator('[data-action=start]'),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    size: frame.locator('.text-style input[data-option=size]'),
    bold: frame.locator('[data-option=bold]'),
    paper: frame.locator('[data-option=paper]'),
    layer: frame.locator('.placed-layer'),
    placed: frame.locator('[data-placed]'),
    scroller: frame.locator('.stage-scroller'),
    bar: frame.locator('.part-floating-bar'),
    menu: frame.locator('[role=menu]'),
    corner: frame.locator('.placed-handle[data-handle=bottom-right]'),
    stage: frame.locator('.stage'),
    later: frame.locator('[data-page=later]'),
    undo: button(t('pages.undo')),
    redo: button(t('pages.redo')),
  };
}
type Controls = ReturnType<typeof controls>;

async function open(page: Page, locale: Locale = 'en', file = pdfFile('report.pdf', 2)) {
  const path = toolPages.find((item) => item.id === 'add-text' && item.locale === locale)?.path;
  const frame = await openTool(page, path);
  const ui = controls(frame, locale);
  await chooseFiles(frame, [file]);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  return { frame, ui };
}

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};

/** A click on the page, or a tap where there is no mouse, in shares of its width. */
async function clickPage(page: Page, ui: Controls, across: number, down: number) {
  const { width } = await boxOf(ui.stage);
  const position = { x: width * across, y: width * down };
  const hasTouch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  await (hasTouch ? ui.layer.tap({ position }) : ui.layer.click({ position }));
}

/** What can be done with the chosen one. On a phone most of it is behind the last button of the bar. */
async function act({ bar, menu }: Controls, name: string) {
  await expect(bar).toBeVisible();
  const own = bar.locator(`[data-action=${name}]`);
  if ((await own.count()) > 0) {
    await press(own);
    return;
  }
  await press(bar.locator('[data-fold-more] button'));
  await press(menu.locator(`[data-item=${name}]`));
}

const save = async (page: Page, frame: Frame, ui: Controls) => {
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  return download(page, resultLink(frame));
};

/** What was added to a page, in the order it was typed. */
const added = (bytes: Uint8Array, page = 0, before = pdfFile('report.pdf', 2).buffer) =>
  writtenLines(openPdf(bytes).loadPage(page)).slice(
    writtenLines(openPdf(before).loadPage(page)).length,
  );

/** The fonts that the text added to a page is written with. */
const fontsOf = (bytes: Uint8Array, page = 0) => writtenFonts(openPdf(bytes).loadPage(page));

const lines = {
  en: ['Name: Zoë', 'Second line محمد 12'],
  ar: ['الاسم: محمد علي', 'رقم ١٢٣ في Doha 45'],
} as const;

for (const locale of both) {
  test(`${locale}: text, a mark and the date are added, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
      },
      async operate() {
        await expect(ui.start).toBeDisabled();
        await clickPage(page, ui, 0.5, 0.2);
        await expect(ui.typing).toBeFocused();
        const [first, second] = lines[locale];
        await page.keyboard.type(first);
        await page.keyboard.press('Enter');
        // The other script comes in too, and would ask for its font if that were not here yet.
        await page.keyboard.type(second);
        await page.keyboard.press('Escape');
        await expect(ui.placed).toHaveCount(1);
        await expect(ui.placed).toBeFocused();

        await tick(ui.choice(ui.t('text.tick')));
        // Away from the bar beside the text.
        await clickPage(page, ui, 0.3, 0.9);
        await expect(ui.placed).toHaveCount(2);
        await press(ui.later);
        await expect(ui.placed).toHaveCount(0);
        await tick(ui.choice(ui.t('sign.date')));
        await press(ui.bold);
        await putOnPage(frame);
        await expect(ui.placed).toHaveCount(1);
        await expect(ui.placed.locator('canvas')).toBeVisible();

        const { name, bytes } = await save(page, frame, ui);
        expect(name).toBe('report-text-added.pdf');
        expect(added(bytes)).toEqual([first, second]);
        const today = longDate(locale, new Date());
        expect(added(bytes, 1)).toEqual([today]);
        expect(fontsOf(bytes, 1).every((font) => font.endsWith('-Bold'))).toBe(true);
        expect(fontsOf(bytes, 0).every((font) => font.endsWith('-Regular'))).toBe(true);
      },
    });
  });

  test(`${locale}: no accessibility problems, and fits the narrowest phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const { frame, ui } = await open(page, locale, fixtureFile('form-detailed', 'a.pdf'));
    await expect(frame.getByText(ui.t('text.hasFields'))).toBeVisible();
    const check = async () => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map(({ id: rule, nodes }) => [rule, nodes.map((node) => node.html)]),
      ).toEqual([]);
    };
    await putOnPage(frame);
    await page.keyboard.type(lines[locale][0]);
    await check();
    await page.keyboard.press('Escape');
    await expect(ui.placed).toHaveCount(1);
    await check();
    const sideways = await frame.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sideways).toBe(0);
  });

  for (const isBold of [false, true])
    test(`${locale}: what is typed looks as it will on the page, bold: ${String(isBold)}`, async ({
      page,
    }) => {
      const { ui } = await open(page, locale);
      if (isBold) await press(ui.bold);
      await clickPage(page, ui, 0.5, 0.2);
      await page.keyboard.type(lines[locale][0]);
      const typed = await boxOf(ui.typing);
      await page.keyboard.press('Escape');
      await expect(ui.placed.locator('canvas')).toBeVisible();
      const drawn = await boxOf(ui.placed);
      for (const side of ['x', 'y', 'width', 'height'] as const) {
        expect(Math.abs(drawn[side] - typed[side]), side).toBeLessThan(4);
      }
      // From where the page was clicked, in the direction of the writing.
      const stage = await boxOf(ui.stage);
      const start = locale === 'ar' ? drawn.x + drawn.width : drawn.x;
      expect(Math.abs(start - (stage.x + stage.width / 2))).toBeLessThan(3);
    });
}

test('a number stands the same way round wherever a line of Arabic breaks', async ({ page }) => {
  const { frame, ui } = await open(page, 'ar');
  await clickPage(page, ui, 0.9, 0.2);
  // So many that some begin a line, whatever the letters measure.
  const text = Array.from({ length: 24 }, (_, at) => `${'كلمة '.repeat(1 + (at % 3))}2026-17`).join(
    ' ',
  );
  await ui.typing.fill(text);
  await page.keyboard.press('Escape');
  await expect(ui.placed.locator('canvas')).toBeVisible();
  const { bytes } = await save(page, frame, ui);
  const own = added(bytes);
  expect(own.join(' ')).toBe(text);
  expect(own.some((line) => line.startsWith('2026-17'))).toBe(true);
  // As the browser shows it ("mixed-lines.spec.ts").
  const shown = shownLines(openPdf(bytes).loadPage(0)).join(' ');
  expect(shown.match(/17-2026/g)).toHaveLength(24);
  expect(shown).not.toContain('2026-17');
});

test('what was placed follows the pointer, three times in a row', async ({ page }) => {
  const { ui } = await open(page, 'en');
  await clickPage(page, ui, 0.4, 0.4);
  await page.keyboard.type('Ann');
  await clickPage(page, ui, 0.2, 0.1);
  await expect(ui.placed.locator('canvas')).toBeVisible();
  for (const [across, down] of [
    [-40, -30],
    [55, 20],
    [-15, 25],
  ] as const) {
    const before = await boxOf(ui.placed);
    const middle = { x: before.x + before.width / 2, y: before.y + before.height / 2 };
    await page.mouse.move(middle.x, middle.y);
    await page.mouse.down();
    await page.mouse.move(middle.x + across, middle.y + down, { steps: 30 });
    await page.mouse.up();
    const after = await boxOf(ui.placed);
    expect(Math.abs(after.x - before.x - across)).toBeLessThanOrEqual(2);
    expect(Math.abs(after.y - before.y - down)).toBeLessThanOrEqual(2);
  }
});

test('a text is dragged, resized, changed and removed, and each can be undone @cross', async ({
  page,
}) => {
  const { frame, ui } = await open(page, 'ar');
  await clickPage(page, ui, 0.6, 0.3);
  await page.keyboard.type('Ann');
  // A click elsewhere only ends the typing.
  await clickPage(page, ui, 0.2, 0.1);
  await expect(ui.typing).toHaveCount(0);
  await expect(ui.placed).toHaveCount(1);
  await expect(ui.placed.locator('canvas')).toBeVisible();

  const before = await boxOf(ui.placed);
  const middle = { x: before.x + before.width / 2, y: before.y + before.height / 2 };
  await pull(page, middle, { x: middle.x - 40, y: middle.y - 30 });
  const moved = await boxOf(ui.placed);
  expect(Math.abs(moved.x - before.x + 40)).toBeLessThan(3);
  expect(Math.abs(moved.y - before.y + 30)).toBeLessThan(3);
  // The whole drag is one action.
  await press(ui.undo);
  expect(Math.abs((await boxOf(ui.placed)).x - before.x)).toBeLessThan(1);
  await press(ui.redo);
  expect(Math.abs((await boxOf(ui.placed)).x - moved.x)).toBeLessThan(1);

  await press(ui.placed);
  const chosen = await boxOf(ui.placed);
  // Around something small the corners stand further out.
  const handle = await boxOf(ui.corner);
  const corner = { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 };
  await pull(page, corner, { x: corner.x + 30, y: corner.y });
  const larger = await boxOf(ui.placed);
  expect(larger.width).toBeGreaterThan(chosen.width + 15);
  expect(Math.abs(larger.x - chosen.x)).toBeLessThan(2);

  await act(ui, 'edit');
  await expect(ui.typing).toHaveValue('Ann');
  await page.keyboard.type('a');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toHaveAccessibleName(/Anna/);
  await press(frame.locator('.workspace-side label:has(input[value=blue])'));
  await tick(ui.paper);
  await act(ui, 'delete');
  await expect(ui.placed).toHaveCount(0);
  await expect(ui.start).toBeDisabled();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(ui.placed).toHaveCount(1);
  expect(added((await save(page, frame, ui)).bytes)).toEqual(['Anna']);
});

test('bold is for a whole box, can be undone, and is kept for the next box', async ({ page }) => {
  const { frame, ui } = await open(page);
  await expect(ui.bold).toHaveAttribute('aria-pressed', 'false');
  await clickPage(page, ui, 0.2, 0.2);
  await page.keyboard.type('Regular محمد');
  await page.keyboard.press('Escape');
  await expect(ui.placed.locator('canvas')).toBeVisible();
  const before = await boxOf(ui.placed);

  // Of the box that is chosen.
  await press(ui.bold);
  await expect(ui.bold).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(async () => (await boxOf(ui.placed)).width)
    .toBeGreaterThan(before.width * 1.02);
  await press(ui.undo);
  await expect.poll(async () => (await boxOf(ui.placed)).width).toBeLessThan(before.width * 1.01);
  await press(ui.placed);
  await expect(ui.bold).toHaveAttribute('aria-pressed', 'false');
  await press(ui.redo);
  await expect
    .poll(async () => (await boxOf(ui.placed)).width)
    .toBeGreaterThan(before.width * 1.02);
  await press(ui.undo);

  // The last choice was bold, so the next box is.
  await clickPage(page, ui, 0.2, 0.5);
  await expect(ui.bold).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.type('Bold علي');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toHaveCount(2);
  const { bytes } = await save(page, frame, ui);
  expect(added(bytes)).toEqual(['Regular محمد', 'Bold علي']);
  expect(fontsOf(bytes)).toEqual([
    'NotoSans-Bold',
    'NotoSans-Regular',
    'Vazirmatn-Bold',
    'Vazirmatn-Regular',
  ]);
});

test('bold is switched while typing, by its keys and by its button, and typing goes on', async ({
  page,
}) => {
  const { frame, ui } = await open(page, 'ar');
  await clickPage(page, ui, 0.7, 0.2);
  await page.keyboard.type('محمد');
  await page.keyboard.press('ControlOrMeta+b');
  await expect(ui.bold).toHaveAttribute('aria-pressed', 'true');
  await expect(ui.typing).toBeFocused();
  await expect(ui.typing).toHaveCSS('font-weight', '700');
  await press(ui.bold);
  await expect(ui.bold).toHaveAttribute('aria-pressed', 'false');
  await expect(ui.typing).toBeFocused();
  await press(ui.bold);
  await page.keyboard.type(' علي');
  await expect(ui.typing).toHaveValue('محمد علي');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toBeFocused();
  // By keyboard on the button too, for the box that is chosen.
  await ui.bold.focus();
  await page.keyboard.press('Space');
  await expect(ui.bold).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Enter');
  await expect(ui.bold).toHaveAttribute('aria-pressed', 'true');
  const { bytes } = await save(page, frame, ui);
  expect(added(bytes)).toEqual(['محمد علي']);
  expect(fontsOf(bytes).every((font) => font.endsWith('-Bold'))).toBe(true);
});

test('text is added, moved, changed and removed with the keyboard alone @cross', async ({
  page,
}) => {
  const { frame, ui } = await open(page);
  await ui.scroller.focus();
  await page.keyboard.press('Enter');
  await expect(ui.typing).toBeFocused();
  await page.keyboard.type('One');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toBeFocused();
  const before = await boxOf(ui.placed);
  // A pixel at 100 %, and ten with Shift.
  for (let step = 0; step < 3; step++) await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('ArrowUp');
  const moved = await boxOf(ui.placed);
  expect(moved.x).toBeLessThan(before.x - 10);
  expect(moved.y).toBeLessThan(before.y);
  await page.keyboard.press('Enter');
  await expect(ui.typing).toBeFocused();
  await page.keyboard.type(' two');
  await page.keyboard.press('Escape');
  await expect(ui.placed).toBeFocused();
  await page.keyboard.press('Delete');
  await expect(ui.placed).toHaveCount(0);
  await page.keyboard.press('ControlOrMeta+z');
  await expect(ui.placed).toHaveCount(1);
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect(ui.placed).toHaveCount(0);
  await page.keyboard.press('ControlOrMeta+z');
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeFocused(WORK);
  expect(added((await download(page, resultLink(frame))).bytes)).toEqual(['One two']);
});

test('long text breaks at the edge of the page, and an empty box is not kept', async ({ page }) => {
  const { ui } = await open(page);
  await clickPage(page, ui, 0.5, 0.2);
  await page.keyboard.press('Escape');
  await expect(ui.typing).toHaveCount(0);
  await expect(ui.placed).toHaveCount(0);
  await expect(ui.undo).toBeDisabled();
  await clickPage(page, ui, 0.7, 0.2);
  await page.keyboard.type('Every word of this has to stay on the page, whatever its length is.');
  await page.keyboard.press('Escape');
  await expect(ui.placed.locator('canvas')).toBeVisible();
  const [stage, text] = [await boxOf(ui.stage), await boxOf(ui.placed)];
  expect(text.x + text.width).toBeLessThanOrEqual(stage.x + stage.width + 1);
});

test('lines of long bold text break where they broke while it was typed', async ({ page }) => {
  const { ui } = await open(page);
  await press(ui.bold);
  for (const [down, text] of [
    [0.2, 'Every word of this has to stay on the page, whatever its length is.'],
    [0.6, 'كل كلمة في هذا النص تبقى داخل الصفحة مع PDF و Chrome مهما كان طوله اليوم وغدًا.'],
  ] as const) {
    await clickPage(page, ui, 0.55, down);
    await page.keyboard.type(text);
    const typed = await boxOf(ui.typing);
    await page.keyboard.press('Escape');
    const drawn = ui.placed.last();
    await expect(drawn.locator('canvas')).toBeVisible();
    const box = await boxOf(drawn);
    // As many lines, and as wide as the longest of them.
    expect(Math.abs(box.height - typed.height)).toBeLessThan(4);
    expect(box.height).toBeGreaterThan(box.width / 10);
    // Forget the choice, so that the next click begins a new box.
    await page.keyboard.press('Tab');
  }
});

test('letters that no font has are said, and can be corrected', async ({ page }) => {
  const { frame, ui } = await open(page);
  await clickPage(page, ui, 0.3, 0.2);
  await page.keyboard.type('漢字');
  await page.keyboard.press('Escape');
  await expect(frame.getByText(ui.t('sign.noLetters'))).toBeVisible();
  await act(ui, 'edit');
  await ui.typing.fill('Kanji');
  await page.keyboard.press('Escape');
  await expect(frame.getByText(ui.t('sign.noLetters'))).toHaveCount(0);
});

test('both limits are said, and nothing is added beyond them', async ({ page }) => {
  const { frame, ui } = await open(page);
  await putOnPage(frame);
  await ui.typing.fill('a'.repeat(1000));
  await expect(frame.getByText(ui.t('text.full', { count: 1000 }))).toBeVisible();
  await page.keyboard.type('b');
  await expect(ui.typing).toHaveValue('a'.repeat(1000));
  await page.keyboard.press('Escape');
  await expect(ui.placed).toHaveCount(1);

  await tick(ui.choice(ui.t('text.dot')));
  // Without the mouse, which would take a minute for so many. One at a time, as people click.
  await ui.scroller.evaluate(async (scroller: HTMLElement) => {
    for (let count = 0; count < 500; count++) {
      scroller.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve));
    }
  });
  await expect(frame.getByText(ui.t('text.tooMany', { count: 500 }))).toBeVisible();
  await expect(ui.placed).toHaveCount(500);
  await act(ui, 'delete');
  await expect(ui.placed).toHaveCount(499);
  await expect(frame.getByText(ui.t('text.tooMany', { count: 500 }))).toHaveCount(0);
});

/** The rule of D-043: whatever needed a password still needs the same one. */
test('the result of a file that needs a password needs the same one, and keeps its fields', async ({
  page,
}) => {
  const pdf = openPdf(fixture('forms').make());
  const locked = pdf.saveToBuffer('encrypt=aes-256,user-password=secret,owner-password=other');
  const path = toolPages.find(({ id, locale }) => id === 'add-text' && locale === 'en')?.path;
  const frame = await openTool(page, path);
  const ui = controls(frame, 'en');
  await chooseFiles(frame, [
    { name: 'locked.pdf', mimeType: 'application/pdf', buffer: Buffer.from(locked.asUint8Array()) },
  ]);
  await frame.getByLabel(ui.t('password.label', { name: 'locked.pdf' })).fill('secret');
  await press(frame.getByRole('button', { name: ui.t('password.submit'), exact: true }));
  await tick(ui.choice(ui.t('text.dot')));
  await putOnPage(frame);
  const { bytes } = await save(page, frame, ui);
  const after = openPdf(bytes);
  expect(after.needsPassword()).toBe(true);
  expect(after.authenticatePassword('wrong')).toBe(0);
  expect(after.authenticatePassword('secret')).not.toBe(0);
  const fields = (one: mupdf.PDFDocument) =>
    one
      .loadPage(0)
      .getWidgets()
      .map((widget) => [widget.getName(), widget.getValue()]);
  expect(fields(after)).toEqual(fields(pdf));
});

test('the height of the tool does not say whether a file has a form', async ({ page }) => {
  const heightWith = async (name: 'form-detailed' | 'plain') => {
    const { frame } = await open(page, 'en', fixtureFile(name, 'a.pdf'));
    await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
    // The shell sizes the frame from what the frame reports.
    await page.waitForTimeout(300);
    return page.locator('#tool-frame iframe').evaluate((element) => element.clientHeight);
  };
  expect(await heightWith('plain')).toBe(await heightWith('form-detailed'));
});
