import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { PdfBuilder } from '../fixtures/builder.ts';
import { manyHiddenPdf } from '../fixtures/hidden.ts';
import {
  chooseFiles,
  expectWork,
  openTool,
  pdfFile,
  pressSave,
  resultLink,
  saveFile,
  useTool,
} from './frame.ts';
import { withPages } from './editor-ui.ts';
import { act, organise, organiser } from './organise-ui.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, pull, tick, tool } from './pages-ui.ts';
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
  const t = createTranslator(locale);
  const option = (name: string) => frame.locator(`[data-option="${name}"]`);
  return {
    ...organiser(frame, locale),
    kind: (name: string) => toolContent['inspect']?.labels[locale].options[name]?.label ?? '',
    /** The arrow beside "Save", or on a phone the button itself. */
    more: frame.locator(':is([data-split=more], [data-action=save-sheet])'),
    panel: frame.locator('.finish'),
    option,
    size: (name: string) => frame.locator(`.finish-size input[value="${name}"]`),
    password: option('new-password'),
    stage: frame.locator('.stage-scroller'),
    done: frame.locator('.finish-done > li'),
    removed: frame.locator('[data-removed]'),
    stays: frame.locator('ul[data-stays]'),
    t,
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
const setPassword = (ui: Editor, password = PASSWORD) => ui.password.fill(password);
async function save(page: Page, ui: Editor) {
  await saveFile(ui.frame);
  return download(page, resultLink(ui.frame));
}
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};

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
        await saveFile(ui.frame);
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
    test(`${locale}, ${String(size.width)}: a first visit finds what can be done at the save, and uses one`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const ui = await open(page, locale, hiding());
      // One button, and nothing to decide.
      await expect(ui.panel).toHaveCount(0);
      await expectWork(ui.frame, false);
      await expect(ui.more).toBeInViewport({ ratio: 1 });
      await openMore(ui);
      await tick(ui.option('password'));
      await tick(ui.size('email'));
      await tick(ui.option('hidden'));
      // The button stays in view, however much there is above it.
      await expect(ui.frame.locator('[data-action=start]')).toBeInViewport({ ratio: 1 });
      expect(await ui.panel.evaluate((one) => one.scrollWidth <= one.clientWidth)).toBe(true);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      await ui.option('password').uncheck();
      await tick(ui.size('same'));
      await expectWork(ui.frame);
      const { bytes } = await save(page, ui);
      // Only what was done is said.
      await expect(ui.done).toHaveText([ui.says('finishCleaned')]);
      expect(rawOf(openPdf(bytes))).not.toContain(NOTE);
    });
  }
}

test('a save without the password that was asked for says so at its field', async ({ page }) => {
  const ui = await open(page);
  await openMore(ui);
  await tick(ui.option('password'));
  await pressSave(ui.frame);
  await expect(ui.frame.getByText(ui.t('newPassword.empty'))).toBeVisible();
  await expect(ui.password).toBeFocused();
  // Folded away and opened again, what was typed is still there, and nobody else sees it.
  await ui.password.fill('secret');
  await expect(ui.password).toHaveAttribute('type', 'password');
  await page.keyboard.press('Escape');
  await expect(ui.panel).toHaveCount(0);
  await openMore(ui);
  await expect(ui.password).toHaveValue('secret');
  await ui.frame.getByRole('button', { name: ui.t('newPassword.show') }).click();
  await expect(ui.password).toHaveAttribute('type', 'text');
  const { bytes } = await save(page, ui);
  expect(opened(bytes, 'secret')).toMatchObject({ needsPassword: true, opens: true });
});

test('the next save does the same again, with one press', async ({ page }) => {
  const ui = await open(page);
  await openMore(ui);
  await tick(ui.option('password'));
  await setPassword(ui);
  await tick(ui.size('smaller'));
  await save(page, ui);
  await page.keyboard.press('Escape');
  await withPages(ui, [1], 'rotate');
  const { bytes } = await save(page, ui);
  expect(opened(bytes, PASSWORD).opens).toBe(true);
  await expect(ui.done).toHaveCount(2);
});

test('some pages saved as a file of their own get the same', async ({ page }) => {
  const ui = await open(page);
  await openMore(ui);
  await tick(ui.option('password'));
  await setPassword(ui);
  await page.keyboard.press('Escape');
  await organise(ui);
  await press(ui.tile(2));
  await act(ui, 'extract');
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
  await useTool(ui.frame, 'shape');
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

  await page.keyboard.press('Escape');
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
  await ui.option('megabytes').fill('1');
  await ui.option('megabytes').blur();
  await save(page, ui);
  await expect(ui.done).toHaveCount(1);
  await expect(ui.done).toContainText('1 MB');
});

test('without any of it a file is saved as before, and the result says nothing of it', async ({
  page,
}) => {
  const ui = await open(page);
  await withPages(ui, [1], 'rotate');
  const { bytes } = await save(page, ui);
  expect(opened(bytes).needsPassword).toBe(false);
  await expect(ui.frame.locator('.finish-done')).toHaveCount(0);
});

/** Pulls a handle of the box by shares of what it has now. */
async function pullGrip(page: Page, ui: Editor, name: string, by: readonly [number, number]) {
  const [grip, paper] = [
    await boxOf(ui.frame.locator(`.grip[data-grip="${name}"]`)),
    await boxOf(ui.frame.locator('[data-box]')),
  ];
  const from = { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 };
  await pull(page, from, { x: from.x + by[0] * paper.width, y: from.y + by[1] * paper.height });
}
const sizeOf = (bytes: Uint8Array) => {
  const pdf = openPdf(bytes);
  return Array.from({ length: pdf.countPages() }, (_, at) => {
    const [x0, y0, x1, y1] = pdf.loadPage(at).getBounds();
    return [x1 - x0, y1 - y0] as const;
  });
};
/** The box for these pages, by their places from 1, with all of its handles in view. */
async function openCrop(ui: Editor, ...places: readonly number[]) {
  if ((await ui.view.count()) === 0) await organise(ui);
  const [first = 1, ...others] = places;
  await press(ui.tile(first));
  for (const place of others) await ui.tile(place).click({ modifiers: ['ControlOrMeta'] });
  await act(ui, 'crop');
  for (const grip of await ui.frame.locator('.grip').all())
    await expect(grip).toBeInViewport({ ratio: 1 });
}
const cropped = (ui: Editor) => ui.view.locator('[data-cropped]');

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
        await openCrop(ui, 1);
        await expect(ui.frame.locator('.grip')).toHaveCount(8);
        await expectWork(ui.frame, false);
        await pullGrip(page, ui, 'left', [0.25, 0]);
        await expectWork(ui.frame);
        await press(ui.act('crop-all'));
        await press(ui.act('crop-done'));
        await expect(cropped(ui)).toHaveCount(3);
        await page.keyboard.press('Control+z');
        await expect(cropped(ui)).toHaveCount(1);
        await openCrop(ui, 3);
        await pullGrip(page, ui, 'left', [0.25, 0]);
        await press(ui.act('crop-done'));
        await expect(cropped(ui)).toHaveCount(2);
        // The open page is shown as it will be too.
        await press(ui.act('done'));
        await expect(ui.frame.locator('.stage [data-cropped]')).toBeVisible();
        await saveFile(ui.frame);
      },
    });
    const { bytes } = await download(page, resultLink(ui.frame));
    const [first, second, third] = sizeOf(bytes);
    expect(Math.abs((first?.[0] ?? 0) / (second?.[0] ?? 1) - 0.75)).toBeLessThan(0.02);
    expect(first?.[1]).toBeCloseTo(second?.[1] ?? 0, 0);
    for (const at of [0, 1] as const) expect(third?.[at]).toBeCloseTo(first?.[at] ?? 0, -1);
  });
}

test('on a phone, a finger pulls a handle, and a page that was cropped can be shown whole again', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const ui = await open(page);
  await openCrop(ui, 1);
  await pullGrip(page, ui, 'right', [-0.3, 0]);
  const none = ui.act('crop-none');
  await expect(none).not.toHaveAttribute('aria-disabled', 'true');
  await press(none);
  await expect(none).toHaveAttribute('aria-disabled', 'true');
  await press(ui.act('crop-done'));
  await press(ui.act('done'));
  await expectWork(ui.frame, false);
});

test('what is added to a cropped page lies on the part that stays', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const ui = await open(page);
  await openCrop(ui, 1);
  await pullGrip(page, ui, 'left', [0.6, 0]);
  await press(ui.act('crop-done'));
  await press(ui.act('done'));
  await useTool(ui.frame, 'note');
  await ui.stage.focus();
  await page.keyboard.press('Enter');
  const added = ui.frame.locator('[data-placed]');
  await expect(added).toHaveCount(1);
  const [box, whole] = [await boxOf(added), await boxOf(ui.frame.locator('.stage'))];
  expect((box.x - whole.x) / whole.width).toBeGreaterThan(0.5);
});

test('with the keyboard, each press is one step, and a turned page keeps its crop', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const ui = await open(page);
  await openCrop(ui, 1);
  const box = ui.frame.locator('[data-box]');
  await expect(box).toBeFocused();
  const height = async () => (await boxOf(box)).height;
  const whole = await height();
  for (let at = 0; at < 3; at++) await page.keyboard.press('Shift+ArrowUp');
  const three = await height();
  expect(three).toBeLessThan(whole);
  await page.keyboard.press('Control+z');
  await expect.poll(height).toBeGreaterThan(three + 1);
  await page.keyboard.press('Control+Shift+z');
  await expect.poll(height).toBeCloseTo(three, 0);
  await press(ui.act('crop-done'));
  await act(ui, 'rotate');
  await expect(cropped(ui)).toHaveCount(1);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  const { bytes } = await save(page, ui);
  const [first, second] = sizeOf(bytes);
  expect((first?.[0] ?? 0) / (second?.[1] ?? 1)).toBeCloseTo(three / whole, 2);
});

for (const locale of ['en', 'ar'] as const) {
  test(`${locale}: on the narrowest phone, both bars are one line, also with many pages`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const frame = await openTool(page, tool(ID, locale));
    await chooseFiles(frame, [
      pdfFile('a report with a name that is longer than any phone.pdf', 120),
    ]);
    await expect(frame.locator('.stage').first()).toHaveAttribute('data-drawn', 'true', WORK);
    for (const name of ['.part-app-bar', '.part-bottom-bar']) {
      const row = await boxOf(frame.locator(name));
      const buttons = frame.locator(name).locator('button');
      expect(await buttons.count()).toBeGreaterThanOrEqual(5);
      const boxes = [];
      for (const button of await buttons.all()) boxes.push(await boxOf(button));
      boxes.sort((a, b) => a.x - b.x);
      for (const [at, { x, y, width, height }] of boxes.entries()) {
        // Wide enough for a finger, inside of the row, and not over the one beside it.
        expect(width).toBeGreaterThanOrEqual(40);
        expect(x).toBeGreaterThanOrEqual(row.x - 0.5);
        expect(x + width).toBeLessThanOrEqual((boxes[at + 1]?.x ?? row.x + row.width) + 0.5);
        expect(Math.abs(y + height / 2 - row.y - row.height / 2)).toBeLessThan(3);
      }
    }
  });
}
