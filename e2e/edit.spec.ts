import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, locales, toolContent, type Locale } from '@pdf-tools/i18n';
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

/** Cropping and properties, see docs/tools/edit.md. */
const both = Object.keys(locales) as Locale[];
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
    kept: frame.locator('[data-kept]'),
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
  test(`crop, ${locale}: by a box drawn on the page, without any network activity`, async ({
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

  test(`metadata, ${locale}: changed, then removed, without any network activity`, async ({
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
  await tick(ui.choice('how', 'trim'));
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
  const corner = frame.locator('[data-corner=top-left]');
  await ui.stage.hover({ position: { x: 20, y: 20 } });
  const box = await corner.boundingBox();
  if (box === null) throw new Error('No corner');
  const from = { x: box.x + box.width / 2 + 4, y: box.y + box.height / 2 + 4 };
  await pull(page, from, { x: from.x + 50, y: from.y + 60 });
  await expect(ui.field('right')).toHaveValue('0');
  expect(Number(await ui.field('left').inputValue())).toBeGreaterThan(5);
  expect(Number(await ui.field('top').inputValue())).toBeGreaterThan(5);
});

test('margins that leave nothing are explained', async ({ page }) => {
  const { frame, ui } = await open(page, 'crop', 'en', pdfFile('report.pdf', 1));
  await expect(frame.getByText(ui.t('crop.needsSome'))).toBeVisible();
  await ui.field('left').fill('900');
  await ui.field('left').blur();
  await expect(frame.getByText(ui.t('crop.nothingLeft'))).toBeVisible();
  await expect(ui.start).toBeDisabled();
});

test('both work with the keyboard alone', async ({ page }) => {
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
