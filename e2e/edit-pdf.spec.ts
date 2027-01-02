import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import { writtenLines } from '../fixtures/written-text.ts';
import {
  chooseFiles,
  expectTool,
  expectWork,
  fixtureFile,
  openTool,
  pdfFile,
  pressSave,
  resultLink,
  saveButton,
  saveFile,
  toolPages,
  useTool,
} from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { act, orderOf, organise, organiser } from './organise-ui.ts';
import { download, openPdf, pageNumbers, press, tool } from './pages-ui.ts';
import { expectNothingMoves, expectPageHeight, expectTargets } from './screen-measures.ts';
import { pages, siteLocales, toolLocales } from './site.ts';

/** Several kinds of work in one window, see docs/tools/edit-pdf.md. Its edges are in "edit-pdf-window.spec.ts". */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
/** The font is that of the computer. Some have a wide one, as Linux has on GitHub. */
const FONTS = ['', "Verdana, 'DejaVu Sans'"];

function editor(frame: Frame, locale: Locale) {
  const t = createTranslator(locale);
  return {
    ...organiser(frame, locale),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    placed: frame.locator('[data-placed]'),
    layer: frame.locator('.placed-layer').first(),
    stage: frame.locator('.stage-scroller'),
    at: frame.locator('.stage-at'),
    undo: frame.locator('[data-history=undo]').first(),
    redo: frame.locator('[data-history=redo]').first(),
  };
}
type Editor = ReturnType<typeof editor>;

async function open(page: Page, locale: Locale = 'en', file = pdfFile('report.pdf', 4)) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = editor(frame, locale);
  await chooseFiles(frame, [file]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return { frame, ui };
}

/** Chooses "Add text", presses the open page at a share of its width and height, and types there. */
async function write(
  page: Page,
  { frame, ui }: { frame: Frame; ui: Editor },
  text: string,
  y = 0.4,
) {
  await useTool(frame, 'text');
  const [box, view] = [await ui.layer.boundingBox(), await ui.stage.boundingBox()];
  if (box === null || view === null) throw new Error('There is no page to write on');
  await page.mouse.click(box.x + box.width * 0.4, Math.max(box.y, view.y) + view.height * y);
  await expect(ui.typing).toBeFocused();
  await page.keyboard.insertText(text);
  await page.keyboard.press('Escape');
  await expect(ui.typing).toHaveCount(0);
}

/** What was typed, by the page of the result that it is on. It may stand on the line of a printed text. */
const typedOn = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, page) =>
    writtenLines(pdf.loadPage(page))
      .map((line) => line.replace(/^.*synthetic text/, ''))
      .filter((line) => line !== ''),
  );
const violationsOf = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)]);
};

for (const locale of own) {
  test(`${locale}: text and pages are changed together and saved once, without any network activity @cross`, async ({
    page,
  }) => {
    const words = locale === 'ar' ? ['مرحبا', 'شكرا'] : ['Hello', 'Thanks'];
    let opened = { frame: page.mainFrame(), ui: editor(page.mainFrame(), locale) };
    await expectNoNetwork(page, {
      async load() {
        opened = await open(page, locale);
      },
      async operate() {
        const { frame, ui } = opened;
        await write(page, opened, words[0] ?? '');
        await expect(ui.placed).toHaveCount(1);
        await organise(ui);
        await press(ui.tile(1));
        await page.keyboard.press('Alt+ArrowRight');
        await expect.poll(() => orderOf(ui)).toEqual(locale === 'ar' ? [0, 1, 2, 3] : [1, 0, 2, 3]);
        // In Arabic the next place is on the left.
        if (locale === 'ar') await page.keyboard.press('Alt+ArrowLeft');
        await expect.poll(() => orderOf(ui)).toEqual([1, 0, 2, 3]);
        await ui.tile(1).dblclick();
        await expect(ui.at).toHaveText(ui.t('stage.page', { page: 1, total: 4 }));
        await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible();
        await write(page, opened, words[1] ?? '');
        await saveFile(frame);
      },
    });
    const { name, bytes } = await download(page, resultLink(opened.frame));
    expect(name).toBe('report-edited.pdf');
    const pdf = openPdf(bytes);
    expect(pageNumbers(pdf)).toEqual([2, 1, 3, 4]);
    expect(typedOn(pdf)).toEqual([[words[1]], [words[0]], [], []]);
  });

  for (const size of [WIDE, PHONE])
    test(`${locale}, ${String(size.width)}: nothing moves, everything can be hit and heard, whatever is open`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      const bars = frame.locator(
        '.editor-window > :is(.part-app-bar, .part-tool-bar, .part-bottom-bar)',
      );
      const reading = size === PHONE ? 700 : 760;
      for (const font of FONTS) {
        await frame.locator(':root').evaluate((root, wide) => {
          root.style.setProperty('--font-body', wide);
        }, font);
        await useTool(frame, 'select');
        await expectPageHeight(ui.stage, reading);
        for (const bar of await bars.all()) await expectTargets(bar);
        const sheet = frame.locator('.stage').first();
        await expectNothingMoves(sheet, () => useTool(frame, 'text'));
        await expectPageHeight(ui.stage, size === PHONE ? 640 : 700);
      }
      await expect(saveButton(frame)).toBeInViewport({ ratio: 1 });
      expect(await violationsOf(page)).toEqual([]);
    });

  for (const size of [WIDE, PHONE])
    test(`${locale}, ${String(size.width)}: a first visit takes a tool, a place, a text and "Save"`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const opened = await open(page, locale);
      const { frame, ui } = opened;
      await expectWork(frame, false);
      // The button can be pressed, and says what is missing.
      await pressSave(frame);
      await expect(frame.locator('.editor-notice')).toContainText(ui.says('needsOne'));
      await expect(resultLink(frame)).toHaveCount(0);
      // On a phone the sheet stays open, since what can be done at the save is in it.
      if (size === PHONE) await page.keyboard.press('Escape');
      await write(page, opened, 'Hello');
      // The text is there and chosen, and the tool has ended.
      await expectTool(frame, 'select');
      await expectWork(frame);
      await saveFile(frame);
      const pdf = openPdf((await download(page, resultLink(frame))).bytes);
      expect(typedOn(pdf)).toEqual([['Hello'], [], [], []]);
      expect(pageNumbers(pdf)).toEqual([1, 2, 3, 4]);
    });
}

test('one undo goes back through text and pages in turn @cross', async ({ page }) => {
  const opened = await open(page);
  const { frame, ui } = opened;
  await expect(ui.undo).toHaveAttribute('aria-disabled', 'true');
  await write(page, opened, 'First');
  await organise(ui);
  await press(ui.tile(1));
  await page.keyboard.press('Alt+ArrowRight');
  await expect.poll(() => orderOf(ui)).toEqual([1, 0, 2, 3]);
  await press(ui.act('done'));
  await write(page, opened, 'Second', 0.6);
  await expect(ui.placed).toHaveCount(2);

  await press(ui.undo);
  await expect(ui.placed).toHaveCount(1);
  await press(ui.undo);
  await expect(ui.placed).toHaveCount(1);
  await press(ui.undo);
  await expect(ui.placed).toHaveCount(0);
  await expect(ui.undo).toHaveAttribute('aria-disabled', 'true');
  await expectWork(frame, false);

  for (let step = 0; step < 3; step++) await press(ui.redo);
  await expect(ui.placed).toHaveCount(2);
  await expect(ui.redo).toHaveAttribute('aria-disabled', 'true');
  await organise(ui);
  expect(await orderOf(ui)).toEqual([1, 0, 2, 3]);
});

test('a page that was moved back counts as unchanged', async ({ page }) => {
  const { frame, ui } = await open(page);
  await organise(ui);
  await press(ui.tile(1));
  await page.keyboard.press('Alt+ArrowRight');
  await expect.poll(() => orderOf(ui)).toEqual([1, 0, 2, 3]);
  await expectWork(frame);
  await page.keyboard.press('Alt+ArrowLeft');
  await expect.poll(() => orderOf(ui)).toEqual([0, 1, 2, 3]);
  await expectWork(frame, false);
});

test('the keys undo once, wherever the focus is @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const { ui } = await open(page);
  await organise(ui);
  await press(ui.tile(1));
  await page.keyboard.press('Alt+ArrowRight');
  await page.keyboard.press('Alt+ArrowRight');
  await expect.poll(() => orderOf(ui)).toEqual([1, 2, 0, 3]);
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(() => orderOf(ui)).toEqual([1, 0, 2, 3]);
  await ui.undo.focus();
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(() => orderOf(ui)).toEqual([0, 1, 2, 3]);
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect.poll(() => orderOf(ui)).toEqual([1, 0, 2, 3]);
});

test('the tools have their keys, which mean nothing while something is typed @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const opened = await open(page);
  const { frame, ui } = opened;
  await ui.stage.focus();
  for (const [key, name] of [
    ...[['t', 'text'] as const, ['h', 'highlight'] as const, ['d', 'draw'] as const],
    ...[['n', 'note'] as const, ['v', 'select'] as const],
  ]) {
    await page.keyboard.press(key);
    await expectTool(frame, name);
  }
  await page.keyboard.press('h');
  await page.keyboard.press('Escape');
  await expectTool(frame, 'select');
  await write(page, opened, 'this hat');
  await expectTool(frame, 'select');
  await expect(ui.placed).toHaveCount(1);
  await page.keyboard.press('ControlOrMeta+d');
  await expect(ui.placed).toHaveCount(2);
  await page.keyboard.press('Delete');
  await expect(ui.placed).toHaveCount(1);
  await page.keyboard.press('ControlOrMeta+s');
  await expect(resultLink(frame)).toBeVisible(WORK);
});

test('everything is still there after the save, and the next change is a file of its own', async ({
  page,
}) => {
  const opened = await open(page);
  const { frame, ui } = opened;
  await write(page, opened, 'Hello');
  await saveFile(frame);
  await page.keyboard.press('Escape');
  await expect(resultLink(frame)).toHaveCount(0);
  await expect(ui.placed).toHaveCount(1);
  await write(page, opened, 'Again', 0.6);
  await saveFile(frame);
  const pdf = openPdf((await download(page, resultLink(frame))).bytes);
  expect(typedOn(pdf)[0]?.toSorted()).toEqual(['Again', 'Hello']);
});

test('the file gets another name before it is saved @cross', async ({ page }) => {
  const opened = await open(page);
  const { frame, ui } = opened;
  await press(frame.locator('.file-name'));
  await press(frame.locator('[data-item=rename]'));
  const name = frame.locator('[data-option=name]');
  await expect(name).toHaveValue('report');
  await name.fill('Offer: March/April.pdf');
  await name.press('Enter');
  // Without what no computer takes in a name.
  await expect(frame.locator('.file-name')).toContainText('Offer March April');
  await write(page, opened, 'Hello');
  await saveFile(frame);
  // What the browser is told. WebKit on Linux writes underscores for the spaces when it saves.
  await expect(resultLink(frame)).toHaveAttribute('download', 'Offer March April.pdf');
  await expect(ui.placed).toHaveCount(1);
});

test('another file takes the place of this one, with nothing left of it', async ({ page }) => {
  const opened = await open(page);
  const { frame, ui } = opened;
  await write(page, opened, 'Hello');
  await press(frame.locator('.file-name'));
  await press(frame.locator('[data-item=other]'));
  const chooser = page.waitForEvent('filechooser');
  await press(frame.getByRole('button', { name: ui.says('leaveGo') }));
  await (await chooser).setFiles([pdfFile('other.pdf', 2)]);
  await expect(frame.locator('.file-name')).toContainText('other');
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  await expect(ui.placed).toHaveCount(0);
  await expect(ui.undo).toHaveAttribute('aria-disabled', 'true');
  await expectWork(frame, false);
});

test('a file with a password keeps it, with text and pages changed', async ({ page }) => {
  const frame = await openTool(page, tool(ID));
  const ui = editor(frame, 'en');
  await chooseFiles(frame, [fixtureFile('encrypted-aes-256', 'locked.pdf')]);
  await frame.locator('input[type=password]').fill('secret');
  await page.keyboard.press('Enter');
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  await write(page, { frame, ui }, 'Hello');
  await organise(ui);
  await press(ui.tile(1));
  await act(ui, 'rotate');
  await press(ui.act('done'));
  await saveFile(frame);
  const pdf = openPdf((await download(page, resultLink(frame))).bytes);
  expect(pdf.needsPassword()).toBe(true);
  expect(pdf.authenticatePassword('secret')).toBeGreaterThan(0);
  expect(typedOn(pdf)[0]).toContain('Hello');
});

test('its result goes on to another tool', async ({ page }) => {
  const opened = await open(page);
  await write(page, opened, 'Hello');
  await saveFile(opened.frame);
  const name = toolContent['compress']?.name.en ?? '-';
  await press(opened.frame.locator('[data-next]', { hasText: name }));
  await expect(opened.frame.locator('[data-file] [data-name]')).toHaveText(['report-edited.pdf']);
  // The page is there again, with the tool in its place.
  await expect(page.locator('h1').first()).toBeVisible();
});

// The names of the tools are the longest in the languages that have few other tests.
for (const locale of siteLocales) {
  const found = pages.find((one) => one.id === ID && one.locale === locale && !one.variant);
  if (found === undefined) continue;
  test(`${locale}: every tool is in view or behind "More", and no name is cut off`, async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    const frame = await openTool(page, found.path);
    await chooseFiles(frame, [pdfFile('report.pdf', 2)]);
    await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
    for (const width of [360, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: PHONE.height });
      for (const font of FONTS) {
        await frame.locator(':root').evaluate((root, wide) => {
          root.style.setProperty('--font-body', wide);
        }, font);
        const tools = frame.locator('.editor-window > :is(.part-tool-bar, .part-bottom-bar)');
        await expect(tools.locator('[data-tool]').first()).toBeVisible();
        for (const one of await tools.locator('button').all()) {
          await expect(one, `${String(width)} px, ${font}`).toBeInViewport({ ratio: 1 });
        }
        const cut = await tools
          .locator('button > span')
          .evaluateAll((names) =>
            names
              .filter((one) => one.scrollWidth > one.clientWidth + 1)
              .map((one) => one.textContent),
          );
        expect(cut, `${String(width)} px, ${font}`).toEqual([]);
        await expect(saveButton(frame)).toBeInViewport({ ratio: 1 });
      }
    }
  });
}
