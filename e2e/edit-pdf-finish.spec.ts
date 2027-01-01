import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createSays, createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { PdfBuilder } from '../fixtures/builder.ts';
import { manyHiddenPdf } from '../fixtures/hidden.ts';
import { draw } from './draw.ts';
import { chooseFiles, openTab, openTool, pdfFile, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { controls, download, openPdf, press, pull, tick, tool } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** What becomes of the finished file in the editor, and cropping its pages. See docs/tools/edit-pdf-finish.md. */
const ID = 'edit-pdf';
const WORK = { timeout: 30_000 };
const SIZES = [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
];
const PASSWORD = 'a new one, "quoted"';
const NOTE = 'Ask about the price first';

const made = (name: string, bytes: Uint8Array) => ({
  ...{ name, mimeType: 'application/pdf' },
  buffer: Buffer.from(bytes),
});
const hiding = () => made('offer.pdf', manyHiddenPdf());

function editor(frame: Frame, locale: Locale) {
  const ui = controls(frame, locale, ID);
  const t = createTranslator(locale);
  const option = (name: string) => frame.locator(`[data-option="${name}"]`);
  const size = (name: string) => frame.locator(`.finish-panel input[value="${name}"]`);
  return {
    ...ui,
    says: createSays(locale, ui.labels.says),
    kind: (name: string) => toolContent['inspect']?.labels[locale].options[name]?.label ?? '',
    frame,
    more: frame.locator('[data-action=finish]'),
    panel: frame.locator('.finish-panel'),
    ...{ option, size },
    first: frame.getByLabel(t('newPassword.label'), { exact: true }),
    again: frame.getByLabel(t('newPassword.again'), { exact: true }),
    note: frame.locator('.new-password [aria-live]'),
    stage: frame.locator('.stage-scroller'),
    done: frame.locator('.finish-done > li'),
    count: frame.locator('.finish-count'),
    removed: frame.locator('[data-removed]'),
    stays: frame.locator('[data-stays]'),
  };
}
type Editor = ReturnType<typeof editor>;

/** One page, and a megabyte that no work on pictures makes smaller. */
function incompressible(): Uint8Array {
  const pdf = new PdfBuilder();
  const contents = pdf.add('', Buffer.from('BT /F 14 Tf 60 700 Td (Plans) Tj ET'));
  const noise = new Uint8Array(1_000_000);
  for (let at = 0, value = 7; at < noise.length; at++) {
    value = (value * 48_271) % 2_147_483_647;
    noise[at] = value >> 8;
  }
  pdf.setPages([
    pdf.add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contents} /Resources << /Font << /F ${pdf.font} >> >> >>`,
    ),
  ]);
  const file = pdf.add('/Type /EmbeddedFile', Buffer.from(noise));
  const named = pdf.add(`<< /Type /Filespec /F (plan.bin) /EF << /F ${file} >> >>`);
  pdf.catalogue.push(`/Names << /EmbeddedFiles << /Names [(plan.bin) ${named}] >> >>`);
  return pdf.build();
}

async function open(page: Page, locale: Locale = 'en', file = pdfFile('report.pdf', 3)) {
  const frame = await openTool(page, tool(ID, locale));
  const ui = editor(frame, locale);
  await chooseFiles(frame, [file]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return ui;
}
const openMore = async (ui: Editor) => {
  await press(ui.more);
  await expect(ui.panel).toBeVisible();
};
async function setPassword(ui: Editor, password = PASSWORD) {
  for (const field of [ui.first, ui.again]) await field.fill(password);
}
async function save(page: Page, ui: Editor) {
  await press(ui.start);
  await expect(resultLink(ui.frame)).toBeVisible(WORK);
  return download(page, resultLink(ui.frame));
}
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};

/** In "Draw". On a phone the options fold away by themselves then, a moment later. */
async function chooseBox(ui: Editor) {
  const strip = ui.frame.locator('.editor-strip');
  const isOver = (await strip.locator('[data-close]').count()) > 0;
  await press(strip.locator('label:has(input[value=box])'));
  if (isOver) await expect(strip).toHaveCount(0);
}

/** On a phone the options lie over the page until they are closed. */
async function putAway(ui: Editor) {
  const close = ui.frame.locator('.editor-strip [data-close]');
  if ((await close.count()) > 0) await press(close);
  await draw(ui.stage);
}

/** As another program sees it. */
function opened(bytes: Uint8Array, password = '') {
  const pdf = mupdf.Document.openDocument(new Uint8Array(bytes), 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  const needsPassword = pdf.needsPassword();
  return { needsPassword, opens: !needsPassword || pdf.authenticatePassword(password) > 0, pdf };
}
const rawOf = (pdf: mupdf.PDFDocument) => pdf.saveToBuffer('decompress,encrypt=none').asString();

for (const locale of toolLocales) {
  test(`${locale}: a password, a smaller file and no hidden data in one save, without any network activity @cross`, async ({
    page,
  }) => {
    let ui = editor(page.mainFrame(), locale);
    await expectNoNetwork(page, {
      async load() {
        ui = await open(page, locale, hiding());
      },
      async operate() {
        await openMore(ui);
        await tick(ui.option('password'));
        await setPassword(ui);
        await tick(ui.size('smaller'));
        await tick(ui.option('hidden'));
        await expect(ui.count).toHaveText('3');
        await press(ui.start);
        await expect(resultLink(ui.frame)).toBeVisible(WORK);
      },
    });
    await expect(ui.done).toHaveCount(3);
    await expect(ui.done.first()).toHaveText(ui.says('finishLocked'));
    await expect(ui.done.last()).toHaveText(ui.says('finishCleaned'));
    await expect(ui.removed).toContainText(ui.kind('comments'));
    await expect(ui.stays).toContainText(ui.kind('web-links'));
    const { name, bytes } = await download(page, resultLink(ui.frame));
    expect(name).toBe('offer-edited.pdf');
    expect(opened(bytes)).toMatchObject({ needsPassword: true, opens: false });
    const { opens, pdf } = opened(bytes, PASSWORD);
    expect(opens).toBe(true);
    expect(rawOf(pdf)).not.toContain(NOTE);
  });

  for (const size of SIZES) {
    test(`${locale}, ${String(size.width)}: a first visit finds more options below the button, and uses one`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const ui = await open(page, locale, hiding());
      // One button as before, and nothing to decide.
      await expect(ui.panel).toBeHidden();
      await expect(ui.start).toBeDisabled();
      await expect(ui.more).toBeInViewport({ ratio: 1 });
      await openMore(ui);
      await expect(ui.panel).toBeInViewport({ ratio: 1 });
      await expect(ui.start).toBeInViewport({ ratio: 1 });
      await tick(ui.option('password'));
      await tick(ui.size('email'));
      await tick(ui.option('hidden'));
      // It never covers the button, however much it holds.
      const [panel, button] = [await boxOf(ui.panel), await boxOf(ui.start)];
      expect(
        panel.y >= button.y + button.height ||
          panel.y + panel.height <= button.y ||
          panel.x >= button.x + button.width ||
          panel.x + panel.width <= button.x,
      ).toBe(true);
      expect(await ui.panel.evaluate((one) => one.scrollWidth <= one.clientWidth)).toBe(true);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      await ui.option('password').uncheck();
      await tick(ui.size('same'));
      await expect(ui.start).toBeEnabled();
      const { bytes } = await save(page, ui);
      // Only what was done is said.
      await expect(ui.done).toHaveText([ui.says('finishCleaned')]);
      expect(rawOf(openPdf(bytes))).not.toContain(NOTE);
    });
  }
}

test('a password that was typed stays while the options are folded away, and says there what is wrong', async ({
  page,
}) => {
  const ui = await open(page);
  await openMore(ui);
  await tick(ui.option('password'));
  await press(ui.start);
  await expect(ui.note).toHaveText(ui.t('newPassword.empty'));
  await expect(ui.first).toBeFocused();
  await ui.first.fill('secret');
  await ui.again.fill('Secret');
  await page.keyboard.press('Escape');
  await expect(ui.panel).toBeHidden();
  await expect(ui.more).toBeFocused();
  await press(ui.start);
  await expect(ui.panel).toBeVisible();
  await expect(ui.note).toHaveText(ui.t('newPassword.different'));
  await expect(ui.again).toBeFocused();
  await ui.again.fill('secret');
  const { bytes } = await save(page, ui);
  expect(opened(bytes, 'secret')).toMatchObject({ needsPassword: true, opens: true });
});

test('the next save begins with the same options, and asks for the password again', async ({
  page,
}) => {
  const ui = await open(page);
  await openMore(ui);
  await tick(ui.option('password'));
  await setPassword(ui);
  await tick(ui.size('smaller'));
  await save(page, ui);
  await press(ui.change);
  await expect(ui.count).toHaveText('2');
  await expect(ui.panel).toBeHidden();
  await press(ui.start);
  await expect(ui.first).toBeFocused();
  await expect(ui.first).toHaveValue('');
  await expect(ui.size('smaller')).toBeChecked();
  await setPassword(ui, 'another');
  const { bytes } = await save(page, ui);
  expect(opened(bytes, 'another').opens).toBe(true);
});

test('some pages saved as a file of their own get the same, and the password is asked for there too', async ({
  page,
}) => {
  const ui = await open(page);
  await openMore(ui);
  await tick(ui.option('password'));
  await page.keyboard.press('Escape');
  await openTab(ui.frame, 'pages');
  await press(ui.frame.locator('[data-panel=save]'));
  await ui.frame.locator('.page-ranges input').fill('2');
  await press(ui.frame.locator('[data-action=save-pages]'));
  await expect(ui.first).toBeFocused();
  await setPassword(ui);
  // On a phone the options lie over the pages, and have to go first.
  await page.keyboard.press('Escape');
  await openTab(ui.frame, 'pages');
  await press(ui.frame.locator('[data-action=save-pages]'));
  await expect(resultLink(ui.frame)).toBeVisible(WORK);
  const { name, bytes } = await download(page, resultLink(ui.frame));
  expect(name).toBe('report-page-2.pdf');
  const { opens, pdf } = opened(bytes, PASSWORD);
  expect(opens).toBe(true);
  expect(pdf.countPages()).toBe(1);
});

test('what somebody has drawn stays when hidden data goes, unless they say otherwise', async ({
  page,
}) => {
  const ui = await open(page, 'en', hiding());
  await openTab(ui.frame, 'draw');
  await chooseBox(ui);
  await putAway(ui);
  const { x, y } = await boxOf(ui.frame.locator('.stage'));
  // The comment that the file has is there already, and can be chosen like a drawing.
  await expect(ui.frame.locator('[data-placed]')).toHaveCount(1);
  await pull(page, { x: x + 60, y: y + 120 }, { x: x + 160, y: y + 180 });
  await expect(ui.frame.locator('[data-placed]')).toHaveCount(2);
  await openMore(ui);
  await tick(ui.option('hidden'));
  await expect(ui.option('notes')).toBeChecked();
  await expect(ui.panel).toContainText(ui.says('finishNotesStay'));
  const kinds = (bytes: Uint8Array) =>
    openPdf(bytes)
      .loadPage(0)
      .getAnnotations()
      .map((one) => one.getType())
      .sort();
  const { bytes } = await save(page, ui);
  expect(kinds(bytes)).toEqual(['Square', 'Text']);
  await expect(ui.stays).toContainText(ui.kind('comments'));

  await press(ui.change);
  await openMore(ui);
  await ui.option('notes').uncheck();
  await expect(ui.panel).toContainText(ui.says('finishNotesGo'));
  expect(kinds((await save(page, ui)).bytes)).toEqual([]);
});

test('a file that cannot fit in one email is the smallest there is, and says so', async ({
  page,
}) => {
  const ui = await open(page, 'en', made('plans.pdf', incompressible()));
  await openMore(ui);
  await tick(ui.size('email'));
  await tick(ui.size('other'));
  const number = ui.panel.locator('.number input');
  await number.fill('1');
  await number.blur();
  await save(page, ui);
  await expect(ui.done).toHaveCount(1);
  await expect(ui.done).toContainText('1 MB');
});

test('without any of it a file is saved as before, and the result says nothing of it', async ({
  page,
}) => {
  const ui = await open(page);
  await openTab(ui.frame, 'pages');
  await press(ui.button(ui.t('pages.rotateRight')));
  const { bytes } = await save(page, ui);
  expect(opened(bytes).needsPassword).toBe(false);
  await expect(ui.frame.locator('.finish-done')).toHaveCount(0);
});

/** Pulls a handle of the box by shares of the page. */
async function pullGrip(page: Page, ui: Editor, name: string, by: readonly [number, number]) {
  await putAway(ui);
  const [grip, paper] = [
    await boxOf(ui.frame.locator(`.grip[data-grip="${name}"]`)),
    await boxOf(ui.frame.locator('.stage')),
  ];
  const from = { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 };
  await pull(page, from, { x: from.x + by[0] * paper.width, y: from.y + by[1] * paper.height });
  await openTab(ui.frame, 'pages');
}
const sizeOf = (bytes: Uint8Array) => {
  const pdf = openPdf(bytes);
  return Array.from({ length: pdf.countPages() }, (_, at) => {
    const [x0, y0, x1, y1] = pdf.loadPage(at).getBounds();
    return [x1 - x0, y1 - y0] as const;
  });
};
async function openCrop(ui: Editor) {
  await openTab(ui.frame, 'pages');
  await press(ui.frame.locator('[data-panel=crop]'));
  // All of its edges are in view.
  await expect(ui.frame.locator('.box-kept')).toBeVisible();
  await expect
    .poll(async () => {
      const [paper, view] = [await boxOf(ui.frame.locator('.stage')), await boxOf(ui.stage)];
      return paper.height <= view.height && paper.y >= view.y;
    })
    .toBe(true);
}

for (const locale of toolLocales) {
  test(`${locale}: a page is cropped at its handles, then others like it, with one undo, without any network activity @cross`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    let ui = editor(page.mainFrame(), locale);
    await expectNoNetwork(page, {
      async load() {
        ui = await open(page, locale);
      },
      async operate() {
        await openCrop(ui);
        await expect(ui.frame.locator('.grip')).toHaveCount(8);
        await expect(ui.start).toBeDisabled();
        await pullGrip(page, ui, 'left', [0.25, 0]);
        await expect(ui.start).toBeEnabled();
        await press(ui.frame.locator('[data-action=crop-all]'));
        // The other pages are shown as they will be, and so are all small ones.
        await expect(ui.frame.locator('.page-cell [data-cropped]')).toHaveCount(3);
        await page.keyboard.press('Control+z');
        await expect(ui.frame.locator('.page-cell [data-cropped]')).toHaveCount(1);
        await ui.frame.locator('.page-ranges input').fill('3');
        await press(ui.frame.locator('[data-action=crop-chosen]'));
        await expect(ui.frame.locator('.page-cell [data-cropped]')).toHaveCount(2);
        // Folded away, the open page is shown as it will be too.
        await press(ui.frame.locator('[data-panel=crop]'));
        await expect(ui.frame.locator('.stage [data-cropped]')).toBeVisible();
        await press(ui.start);
        await expect(resultLink(ui.frame)).toBeVisible(WORK);
      },
    });
    const { bytes } = await download(page, resultLink(ui.frame));
    const [first, second, third] = sizeOf(bytes);
    expect(Math.abs((first?.[0] ?? 0) / (second?.[0] ?? 1) - 0.75)).toBeLessThan(0.02);
    expect(first?.[1]).toBeCloseTo(second?.[1] ?? 0, 0);
    expect(third).toEqual(first);
  });
}

test('on a phone, a finger pulls a handle, and a page that was cropped can be shown whole again', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const ui = await open(page);
  await openCrop(ui);
  await expect(ui.start).toBeInViewport({ ratio: 1 });
  await pullGrip(page, ui, 'right', [-0.3, 0]);
  const none = ui.frame.locator('[data-action=crop-none]');
  await expect(none).toHaveAttribute('aria-disabled', 'false');
  await press(none);
  await expect(none).toHaveAttribute('aria-disabled', 'true');
  await expect(ui.start).toBeDisabled();
});

test('what is added to a cropped page lies on the part that stays', async ({ page }) => {
  const ui = await open(page);
  await openCrop(ui);
  await pullGrip(page, ui, 'left', [0.6, 0]);
  const kept = await boxOf(ui.frame.locator('.box-kept'));
  const paper = await boxOf(ui.frame.locator('.stage'));
  const share = (kept.x - paper.x) / paper.width;
  expect(share).toBeGreaterThan(0.5);
  await openTab(ui.frame, 'draw');
  await chooseBox(ui);
  // On a phone the options made room for drawing.
  await openTab(ui.frame, 'draw');
  await press(ui.frame.locator('[data-action=add-shape]'));
  const added = ui.frame.locator('[data-placed]');
  await expect(added).toHaveCount(1);
  const [box, whole] = [await boxOf(added), await boxOf(ui.frame.locator('.stage'))];
  expect((box.x - whole.x) / whole.width).toBeGreaterThan(share - 0.01);
});

test('with the keyboard, each press is one step, and a turned page keeps its crop', async ({
  page,
}) => {
  const ui = await open(page);
  await openCrop(ui);
  const box = ui.frame.locator('.box-kept');
  await box.focus();
  for (let at = 0; at < 3; at++) await page.keyboard.press('Shift+ArrowUp');
  const shares = async () => {
    const [kept, paper] = [await boxOf(box), await boxOf(ui.frame.locator('.stage'))];
    return [kept.width / paper.width, kept.height / paper.height];
  };
  const [, three = 0] = await shares();
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await shares())[1]).toBeGreaterThan(three + 0.005);
  await page.keyboard.press('Control+Shift+z');
  await expect.poll(async () => (await shares())[1]).toBeCloseTo(three, 2);
  // On a phone the button is among the options, which the box had put away.
  await openTab(ui.frame, 'pages');
  await press(ui.button(ui.t('pages.rotateRight')));
  await expect.poll(async () => (await shares())[0]).toBeCloseTo(three, 2);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  const { bytes } = await save(page, ui);
  const [first, second] = sizeOf(bytes);
  expect((first?.[0] ?? 0) / (second?.[1] ?? 1)).toBeCloseTo(three, 2);
});

for (const locale of ['en', 'ar'] as const) {
  test(`${locale}: on the narrowest phone, what stands above the page is one line, also with many pages`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const frame = await openTool(page, tool(ID, locale));
    await chooseFiles(frame, [pdfFile('report.pdf', 120)]);
    await expect(frame.locator('.stage').first()).toHaveAttribute('data-drawn', 'true', WORK);
    const row = await boxOf(frame.locator('.stage-pages'));
    const buttons = await frame.locator('.stage-pages .icon-button').all();
    expect(buttons).toHaveLength(7);
    const boxes = [await boxOf(frame.locator('.stage-at-short'))];
    for (const button of buttons) boxes.push(await boxOf(button));
    boxes.sort((a, b) => a.x - b.x);
    for (const [at, { x, y, width, height }] of boxes.entries()) {
      // Wide enough for a finger, inside of the row, and not over the one beside it.
      expect(width).toBeGreaterThanOrEqual(24);
      expect(x).toBeGreaterThanOrEqual(row.x - 0.5);
      expect(x + width).toBeLessThanOrEqual((boxes[at + 1]?.x ?? row.x + row.width) + 0.5);
      expect(Math.abs(y + height / 2 - row.y - row.height / 2)).toBeLessThan(2);
    }
  });
}
