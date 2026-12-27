import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, isolate, toolContent, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { fixture } from '../fixtures/index.ts';
import {
  chooseFiles,
  fixtureFile,
  openTool,
  pdfFile,
  resultLink,
  toolPages,
  unfold,
} from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, pull, tick } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Cropping and properties, see docs/tools/edit.md. */
const both = toolLocales;
const WORK = { timeout: 30_000 };

function controls(frame: Frame, locale: Locale, id: string) {
  const t = createTranslator(locale);
  const labels = toolContent[id]?.labels[locale];
  if (labels === undefined) throw new Error(`The tool "${id}" has no texts`);
  return {
    t,
    labels,
    start: frame.locator('[data-action=start]'),
    stage: frame.locator('.stage'),
    kept: frame.locator('[data-box]'),
    property: (name: string) => frame.locator(`[data-property=${name}]`),
    field: (name: string) => frame.getByLabel(labels.options[name]?.label ?? '', { exact: true }),
    choice: (name: string, choice: string) =>
      frame.getByRole('radio', {
        name: labels.options[name]?.choices?.[choice] ?? '',
        exact: true,
      }),
  };
}
type Ui = ReturnType<typeof controls>;

async function open(page: Page, id: string, locale: Locale, file: ReturnType<typeof pdfFile>) {
  const path = toolPages.find((item) => item.id === id && item.locale === locale)?.path;
  const frame = await openTool(page, path);
  await chooseFiles(frame, [file]);
  const ui = controls(frame, locale, id);
  if (id === 'crop') {
    await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
    await unfold(frame);
  } else await expect(ui.property('title')).toBeVisible(WORK);
  return { frame, ui };
}

async function save(page: Page, frame: Frame, ui: Ui) {
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  const { name, bytes } = await download(page, resultLink(frame));
  return { name, bytes, pdf: openPdf(bytes) };
}

/** Width and height of a page as it is shown. */
function sizeOf(pdf: ReturnType<typeof openPdf>, page: number) {
  const [x0, y0, x1, y1] = pdf.loadPage(page).getBounds();
  return [x1 - x0, y1 - y0] as const;
}

for (const locale of both) {
  test(`crop, ${locale}: by a box drawn on the page, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale, 'crop');
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, 'crop', locale, pdfFile('report.pdf', 3)));
      },
      async operate() {
        await expect(ui.start).toBeDisabled();
        await ui.stage.hover({ position: { x: 20, y: 20 } });
        const area = await ui.stage.boundingBox();
        if (area === null) throw new Error('No page');
        const at = (x: number, y: number) => ({ x: area.x + area.width * x, y: area.y + y });
        await pull(page, at(0.25, 40), at(0.75, 200));
        await expect(ui.start).toBeEnabled();
        const { name, pdf } = await save(page, frame, ui);
        expect(name).toBe('report-cropped.pdf');
        const [before] = sizeOf(openPdf(pdfFile('report.pdf', 3).buffer), 0);
        for (const number of [0, 1, 2]) {
          expect(Math.abs(sizeOf(pdf, number)[0] - before / 2)).toBeLessThan(6);
        }
        // The page says that nothing was deleted.
        await expect(frame.locator('.job')).toContainText(ui.labels.done);
      },
    });
  });

  test(`metadata, ${locale}: changed, then removed, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale, 'metadata');
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, 'metadata', locale, fixtureFile('properties')));
        await expect(ui.start).toBeEnabled();
      },
      async operate() {
        await expect(ui.property('title')).toHaveValue('Quarterly report');
        await expect(ui.property('author')).toHaveValue('Ann Example');
        await ui.property('title').fill('تقرير جديد');
        const { name, pdf } = await save(page, frame, ui);
        expect(name).toBe('properties-properties.pdf');
        expect(pdf.getMetaData('info:Title')).toBe('تقرير جديد');
        expect(pdf.getMetaData('info:Author')).toBe('Ann Example');

        await press(frame.getByRole('button', { name: ui.t('result.change') }));
        await tick(ui.choice('what', 'remove'));
        await expect(ui.property('title')).toHaveCount(0);
        const removed = (await save(page, frame, ui)).pdf;
        expect(removed.getTrailer().get('Info').isNull()).toBe(true);
        expect(removed.getTrailer().get('Root', 'Metadata').isNull()).toBe(true);
      },
    });
  });

  for (const id of ['crop', 'metadata']) {
    test(`${id}, ${locale}: no accessibility problems, and fits the narrowest phone`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const { frame } = await open(page, id, locale, fixtureFile('properties'));
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map(({ id: rule, nodes }) => [rule, nodes.map((node) => node.html)]),
      ).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
    });
  }
}

test('trimming goes by the content of each page, and only on the chosen ones', async ({ page }) => {
  const { frame, ui } = await open(page, 'crop', 'en', pdfFile('report.pdf', 2));
  await press(frame.getByRole('button', { name: ui.t('crop.trim') }));
  await press(frame.getByRole('gridcell').nth(0));
  const whole = await ui.stage.boundingBox();
  await expect
    .poll(async () => ((await ui.kept.boundingBox())?.width ?? 0) < (whole?.width ?? 0) - 10)
    .toBe(true);
  const { pdf } = await save(page, frame, ui);
  const before = sizeOf(openPdf(pdfFile('report.pdf', 2).buffer), 0);
  expect(sizeOf(pdf, 0)[0]).toBeLessThan(before[0] - 10);
  expect(sizeOf(pdf, 1)).toEqual(before);
});

test('a corner of the box can be dragged, and the fields follow', async ({ page }) => {
  const { frame, ui } = await open(page, 'crop', 'ar', pdfFile('report.pdf', 1));
  const corner = frame.locator('[data-grip=top-left]');
  await ui.stage.hover({ position: { x: 20, y: 20 } });
  const box = await corner.boundingBox();
  if (box === null) throw new Error('No corner');
  const from = { x: box.x + box.width / 2 + 4, y: box.y + box.height / 2 + 4 };
  await pull(page, from, { x: from.x + 50, y: from.y + 60 });
  await expect(ui.field('right')).toHaveValue('0');
  expect(Number(await ui.field('left').inputValue())).toBeGreaterThan(5);
  expect(Number(await ui.field('top').inputValue())).toBeGreaterThan(5);
});

/** A4, A4 on its side, and Letter. */
function mixedSizes() {
  const pdf = new mupdf.PDFDocument();
  for (const [width, height] of [
    [595, 842],
    [842, 595],
    [612, 792],
  ] as const) {
    pdf.insertPage(-1, pdf.addPage([0, 0, width, height], 0, {}, ''));
  }
  const buffer = Buffer.from(pdf.saveToBuffer('').asUint8Array().slice());
  return { name: 'mixed.pdf', mimeType: 'application/pdf', buffer };
}
/** Draws a box between two places, in shares of the page. */
async function drawBox(page: Page, ui: Ui, from: readonly number[], to: readonly number[]) {
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  const area = await ui.stage.boundingBox();
  if (area === null) throw new Error('No page');
  const at = ([x = 0, y = 0]: readonly number[]) => ({
    x: area.x + x * area.width,
    y: area.y + y * area.height,
  });
  await pull(page, at(from), at(to));
}
/** The size of every page, as shares of what it was. */
const sharesOf = (pdf: mupdf.PDFDocument) =>
  (
    [
      [595, 842],
      [842, 595],
      [612, 792],
    ] as const
  ).map(([width, height], at) => {
    const [wide, high] = sizeOf(pdf, at);
    return [wide / width, high / height];
  });

for (const locale of both) {
  test(`${locale}: one box fits pages of any size, and a page can have its own`, async ({
    page,
  }) => {
    const { frame, ui } = await open(page, 'crop', locale, mixedSizes());
    await drawBox(page, ui, [0.1, 0.1], [0.6, 0.9]);
    await expect(ui.start).toBeEnabled();
    const first = await save(page, frame, ui);
    for (const [wide = 0, high = 0] of sharesOf(first.pdf)) {
      expect(Math.abs(wide - 0.5)).toBeLessThan(0.02);
      expect(Math.abs(high - 0.8)).toBeLessThan(0.02);
    }
    await expect(
      frame.getByText(ui.t('crop.cropped', { count: 3, pages: isolate('1-3') })),
    ).toBeVisible();

    await press(frame.getByRole('button', { name: ui.t('result.change') }));
    await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
    await press(frame.getByRole('button', { name: ui.t('stage.next') }));
    // The box is there on a page of another size, too.
    const [stage, kept] = [await ui.stage.boundingBox(), await ui.kept.boundingBox()];
    expect((kept?.width ?? 0) / (stage?.width ?? 1)).toBeCloseTo(0.5, 1);
    await tick(frame.getByRole('radio', { name: ui.t('crop.onlyThis') }));
    await drawBox(page, ui, [0.95, 0.5], [0.7, 0.05]);
    const second = sharesOf((await save(page, frame, ui)).pdf);
    expect(second[0]?.[0]).toBeCloseTo(0.5, 1);
    expect(second[1]?.[0]).toBeCloseTo(0.25, 1);
    expect(second[2]?.[0]).toBeCloseTo(0.5, 1);

    await press(frame.getByRole('button', { name: ui.t('result.change') }));
    await press(frame.getByRole('button', { name: ui.t('stage.next') }));
    await press(frame.getByRole('button', { name: ui.t('crop.useOnAll') }));
    const third = sharesOf((await save(page, frame, ui)).pdf);
    for (const [wide = 0] of third) expect(wide).toBeCloseTo(0.25, 1);
  });
}

test('a page that the margins leave nothing of is named, and the rest is cropped', async ({
  page,
}) => {
  const { frame, ui } = await open(page, 'crop', 'en', mixedSizes());
  await expect(frame.getByText(ui.t('crop.needsSome'))).toBeVisible();
  // More than the 210 mm that A4 on its side is high.
  await ui.field('top').fill('220');
  await ui.field('top').blur();
  const skipped = ui.t('crop.skipped', { count: 1, pages: isolate('2') });
  await expect(frame.getByText(skipped)).toBeVisible();
  const { pdf } = await save(page, frame, ui);
  await expect(frame.getByText(skipped)).toBeVisible();
  await expect(
    frame.getByText(ui.t('crop.cropped', { count: 2, pages: isolate('1, 3') })),
  ).toBeVisible();
  expect(sizeOf(pdf, 1)).toEqual([842, 595]);
  expect(sizeOf(pdf, 0)[1]).toBeLessThan(300);

  await press(frame.getByRole('button', { name: ui.t('result.change') }));
  await unfold(frame);
  await ui.field('top').fill('900');
  await ui.field('top').blur();
  await expect(frame.getByText(ui.t('crop.nothingLeft'))).toBeVisible();
  await expect(ui.start).toBeDisabled();
});

test('the arrow keys move the box, and change its size with Shift', async ({ page }) => {
  const { frame, ui } = await open(page, 'crop', 'en', pdfFile('report.pdf', 1));
  await ui.kept.focus();
  for (let time = 0; time < 10; time++) await page.keyboard.press('Shift+ArrowUp');
  for (let time = 0; time < 4; time++) await page.keyboard.press('ArrowDown');
  expect(Number(await ui.field('top').inputValue())).toBeGreaterThan(5);
  expect(Number(await ui.field('bottom').inputValue())).toBeGreaterThan(10);
  await save(page, frame, ui);
});

test('both work with the keyboard alone @cross', async ({ page }) => {
  const crop = await open(page, 'crop', 'en', pdfFile('report.pdf', 1));
  await crop.ui.field('top').focus();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('20');
  await page.keyboard.press('Tab');
  await crop.ui.start.focus();
  await page.keyboard.press('Enter');
  const done = (ui: Ui, frame: Frame) =>
    expect(frame.getByRole('heading', { name: ui.labels.done })).toBeFocused(WORK);
  await done(crop.ui, crop.frame);

  const about = await open(page, 'metadata', 'en', fixtureFile('properties'));
  await about.ui.property('title').focus();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('New');
  await page.keyboard.press('Tab');
  await expect(about.ui.property('author')).toBeFocused();
  await about.ui.start.focus();
  await page.keyboard.press('Enter');
  await done(about.ui, about.frame);
});

for (const id of ['crop', 'metadata']) {
  test(`${id}: the result of a file that needs a password needs the same one`, async ({ page }) => {
    const locked = openPdf(fixture('plain').make())
      .saveToBuffer('encrypt=aes-256,user-password=secret,owner-password=other')
      .asUint8Array()
      .slice();
    const path = toolPages.find((item) => item.id === id && item.locale === 'en')?.path;
    const frame = await openTool(page, path);
    const ui = controls(frame, 'en', id);
    await chooseFiles(frame, [
      { name: 'locked.pdf', mimeType: 'application/pdf', buffer: Buffer.from(locked) },
    ]);
    await frame.getByLabel(ui.t('password.label', { name: 'locked.pdf' })).fill('secret');
    await press(frame.getByRole('button', { name: ui.t('password.submit'), exact: true }));
    if (id === 'crop') await unfold(frame);
    if (id === 'crop') {
      await ui.field('top').fill('10');
      await ui.field('top').blur();
    }
    await expect(ui.start).toBeEnabled(WORK);
    const { bytes } = await save(page, frame, ui);
    expect(openPdf(bytes).needsPassword()).toBe(true);
    expect(openPdf(bytes).authenticatePassword('wrong')).toBe(0);
    expect(openPdf(bytes).authenticatePassword('secret')).not.toBe(0);
  });
}
