import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { OLD_SECRET } from '../fixtures/form-looks.ts';
import { fixture } from '../fixtures/index.ts';
import { chooseFiles, fixtureFile, openTool, pdfFile, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, pull, tick } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Signatures and forms, see docs/tools/signing.md. */
const both = toolLocales;
const WORK = { timeout: 30_000 };
const ids = ['sign', 'fill-form', 'flatten'] as const;

function controls(frame: Frame, locale: Locale, id: string) {
  const t = createTranslator(locale);
  const labels = toolContent[id]?.labels[locale];
  if (labels === undefined) throw new Error(`The tool "${id}" has no texts`);
  const way = (name: string) => frame.getByRole('radio', { name, exact: true });
  return {
    t,
    labels,
    way,
    start: frame.locator('[data-action=start]'),
    pad: frame.locator('.sign-pad'),
    addDrawing: frame.locator('[data-action=add-drawing]'),
    name: frame.getByLabel(t('sign.name'), { exact: true }),
    addName: frame.locator('[data-action=add-name]'),
    date: frame.getByLabel(t('sign.date'), { exact: true }),
    addDate: frame.locator('[data-action=add-date]'),
    placed: frame.locator('[data-placed]'),
    item: (action: string) => frame.locator(`.part-floating-bar [data-action=${action}]`),
    stage: frame.locator('.stage'),
    later: frame.locator('[data-page=later]'),
    field: (name: string) => frame.locator(`[data-field="${name}"]`),
    result: frame.locator('.job'),
  };
}

async function open(page: Page, id: string, locale: Locale = 'en') {
  const path = toolPages.find((item) => item.id === id && item.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale, id) };
}

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};

async function draw(page: Page, ui: ReturnType<typeof controls>) {
  await ui.pad.hover();
  const { x, y, width, height } = await boxOf(ui.pad);
  const at = (across: number, down: number) => ({ x: x + width * across, y: y + height * down });
  await pull(page, at(0.2, 0.7), at(0.5, 0.2));
  await pull(page, at(0.5, 0.2), at(0.8, 0.8));
}

const save = async (page: Page, frame: Frame, ui: ReturnType<typeof controls>) => {
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  return download(page, resultLink(frame));
};

const textOf = (pdf: mupdf.PDFDocument, page: number) =>
  pdf.loadPage(page).toStructuredText('').asText();

/** How many pixels of a page differ from the same page of another file. */
function changedPixels(before: mupdf.PDFDocument, after: mupdf.PDFDocument, page: number) {
  const [one, other] = [before, after].map((pdf) =>
    pdf
      .loadPage(page)
      .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false, true)
      .getPixels(),
  );
  return Array.from(one ?? []).filter((value, at) => Math.abs(value - (other?.[at] ?? 0)) > 64)
    .length;
}

const widgets = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, page) => pdf.loadPage(page))
    .flatMap((page) => page.getWidgets())
    .map((widget) => [widget.getName(), widget.getValue()] as const);

for (const locale of both) {
  test(`${locale}: a page is signed by drawing and typing, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale, 'sign');
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, 'sign', locale));
        await chooseFiles(frame, [pdfFile('report.pdf', 2)]);
        await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
      },
      async operate() {
        await expect(ui.start).toBeDisabled();
        await draw(page, ui);
        await press(ui.addDrawing);
        await expect(ui.placed).toHaveCount(1);
        await expect(ui.start).toBeEnabled();
        await press(ui.later);
        await tick(ui.way(ui.t('sign.type')));
        await ui.name.fill(locale === 'ar' ? 'محمد علي' : 'Ann Example');
        await press(ui.addName);
        await expect(ui.placed).toHaveCount(1);
        await ui.date.fill('2026-12-22');
        await press(ui.addDate);
        await expect(ui.placed).toHaveCount(2);
        const { name, bytes } = await save(page, frame, ui);
        expect(name).toBe('report-signed.pdf');
        const [before, after] = [openPdf(pdfFile('report.pdf', 2).buffer), openPdf(bytes)];
        expect(changedPixels(before, after, 0)).toBeGreaterThan(100);
        expect(textOf(after, 1)).toContain('2026-12-22');
        if (locale === 'en') expect(textOf(after, 1)).toContain('Ann Example');
        else for (const word of ['محمد', 'علي']) expect(textOf(after, 1)).toContain(word);
      },
    });
  });

  test(`${locale}: a form is filled in, without any network activity @cross`, async ({ page }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale, 'fill-form');
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, 'fill-form', locale));
        await chooseFiles(frame, [fixtureFile('form-detailed', 'form.pdf')]);
        await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
      },
      async operate() {
        await ui.field('notes').fill('First\nالسطر الثاني');
        await ui.field('code').fill('12345');
        await ui.field('days').selectOption(['mo', 'we']);
        await ui.field('city').first().fill('عمّان');
        // The same field in another place shows the same.
        await expect(ui.field('city').nth(1)).toHaveValue('عمّان');
        await expect(ui.field('fixed')).toHaveCount(0);
        const { name, bytes } = await save(page, frame, ui);
        expect(name).toBe('form-filled.pdf');
        const values = new Map(widgets(openPdf(bytes)));
        expect(values.get('code')).toBe('12345');
        expect(values.get('city')).toBe('عمّان');
        expect(values.get('fixed')).toBe('Do not change');
        expect(values.get('notes')).toContain('السطر الثاني');
        // Made part of the page, there are no fields any more.
        await press(frame.getByRole('button', { name: ui.t('result.change') }));
        await expect(ui.field('code')).toHaveValue('12345');
        await tick(frame.getByRole('checkbox', { name: ui.labels.options.flatten?.label ?? '' }));
        const flat = openPdf((await save(page, frame, ui)).bytes);
        expect(widgets(flat)).toEqual([]);
        expect(textOf(flat, 0)).toContain('12345');
      },
    });
  });

  test(`${locale}: fields and comments become part of the page, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale, 'flatten');
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, 'flatten', locale));
        await chooseFiles(frame, [fixtureFile('forms', 'form.pdf')]);
        await expect(ui.start).toBeEnabled(WORK);
      },
      async operate() {
        const { name, bytes } = await save(page, frame, ui);
        expect(name).toBe('form-flattened.pdf');
        expect(widgets(openPdf(bytes))).toEqual([]);
      },
    });
  });

  for (const id of ids) {
    test(`${id}, ${locale}: no accessibility problems, and fits the narrowest phone`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const { frame, ui } = await open(page, id, locale);
      await chooseFiles(frame, [fixtureFile('form-detailed', 'a.pdf')]);
      if (id === 'flatten') await expect(ui.start).toBeEnabled(WORK);
      else await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
      if (id === 'sign') {
        await press(ui.addDate);
        await expect(ui.placed).toHaveCount(1);
      }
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

test('a signature is dragged, resized, repeated and removed @cross', async ({ page }) => {
  const { frame, ui } = await open(page, 'sign', 'ar');
  await chooseFiles(frame, [pdfFile('report.pdf', 3)]);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  await tick(ui.way(ui.t('sign.type')));
  await ui.name.fill('Ann');
  await press(ui.addName);
  await expect(ui.placed).toBeFocused();
  await ui.placed.hover();
  const before = await boxOf(ui.placed);
  const middle = { x: before.x + before.width / 2, y: before.y + before.height / 2 };
  await pull(page, middle, { x: middle.x - 40, y: middle.y - 30 });
  const moved = await boxOf(ui.placed);
  expect(Math.abs(moved.x - before.x + 40)).toBeLessThan(3);
  expect(Math.abs(moved.y - before.y + 30)).toBeLessThan(3);

  const corner = { x: moved.x + moved.width + 2, y: moved.y + moved.height + 2 };
  await pull(page, corner, { x: corner.x + 30, y: corner.y });
  const larger = await boxOf(ui.placed);
  expect(larger.width).toBeGreaterThan(moved.width + 20);
  expect(Math.abs(larger.x - moved.x)).toBeLessThan(2);
  expect(larger.width / larger.height).toBeCloseTo(moved.width / moved.height, 0);

  await press(ui.item('everyPage'));
  await press(ui.later);
  await expect(ui.placed).toHaveCount(1);
  await press(ui.placed);
  await press(ui.item('delete'));
  await expect(ui.placed).toHaveCount(0);
  const after = openPdf((await save(page, frame, ui)).bytes);
  expect([0, 1, 2].map((at) => textOf(after, at).includes('Ann'))).toEqual([true, false, true]);
});

test('a picture of a signature loses its paper', async ({ page }) => {
  const { frame, ui } = await open(page, 'sign');
  await chooseFiles(frame, [pdfFile('report.pdf', 1)]);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  await tick(ui.way(ui.t('sign.image')));
  // Drawn by the browser: dark ink on pale paper.
  const bytes = await frame.evaluate(async () => {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [300, 200];
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('No canvas');
    context.fillStyle = '#eeeae0';
    context.fillRect(0, 0, 300, 200);
    context.fillStyle = '#101050';
    context.fillRect(100, 80, 100, 20);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/png');
    });
    return [...new Uint8Array((await blob?.arrayBuffer()) ?? new ArrayBuffer())];
  });
  const picture = { name: 'me.png', mimeType: 'image/png', buffer: Buffer.from(bytes) };
  const input = frame.getByLabel(ui.t('sign.choosePicture'));
  await input.setInputFiles({ ...picture, buffer: Buffer.from('no picture') });
  await expect(frame.getByText(ui.t('sign.noPicture'))).toBeVisible();
  await input.setInputFiles(picture);
  await expect(ui.placed).toHaveCount(1);
  // Cut to the ink, so five times as wide as high.
  const { width, height } = await boxOf(ui.placed);
  expect(width / height).toBeGreaterThan(4);
  const after = openPdf((await save(page, frame, ui)).bytes);
  expect(changedPixels(openPdf(pdfFile('a.pdf', 1).buffer), after, 0)).toBeGreaterThan(500);
});

test('letters that no font has are refused, and nothing is put on the page', async ({ page }) => {
  const { frame, ui } = await open(page, 'sign');
  await chooseFiles(frame, [pdfFile('report.pdf', 1)]);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  await tick(ui.way(ui.t('sign.type')));
  await ui.name.fill('漢字');
  await press(ui.addName);
  await expect(frame.getByText(ui.t('sign.noLetters'))).toBeVisible();
  await expect(ui.placed).toHaveCount(0);
});

for (const id of ['fill-form', 'edit-pdf']) {
  const own = both.filter((locale) =>
    toolPages.some((one) => one.id === id && one.locale === locale),
  );
  for (const locale of own)
    test(`${id}, ${locale}: a password in a field is said not to be saved, and is not @cross`, async ({
      page,
    }) => {
      const { frame, ui } = await open(page, id, locale);
      await chooseFiles(frame, [fixtureFile('form-looks', 'form.pdf')]);
      await expect(ui.stage.first()).toHaveAttribute('data-drawn', 'true', WORK);
      const [field, note] = [ui.field('code word'), frame.locator('.form-note')];
      await expect(field).toHaveAttribute('type', 'password');
      await expect(field).toHaveAccessibleDescription(ui.t('form.secret'));
      // The one in the file is not saved either.
      await expect(note).toBeVisible();
      await field.fill('');
      await ui.field('solid').focus();
      await expect(note).toBeHidden();
      await field.focus();
      await expect(note).toBeVisible();
      // All of it: without its beginning or its end the sentence could say the opposite.
      const [paper, said] = [await boxOf(frame.locator('.form-layer')), await boxOf(note)];
      expect(said.x).toBeGreaterThanOrEqual(paper.x);
      expect(said.x + said.width).toBeLessThanOrEqual(paper.x + paper.width);
      await page.keyboard.type('geheim-9');
      await ui.field('solid').fill('seen');
      const { bytes } = await save(page, frame, ui);
      const pdf = openPdf(bytes);
      const values = new Map(widgets(pdf));
      expect(values.get('solid')).toBe('seen');
      expect(values.get('code word')).toBe('');
      pdf.bake(false, true);
      expect(textOf(pdf, 0)).toContain('seen');
      const plain = Buffer.from(pdf.saveToBuffer('decompress').asUint8Array()).toString('latin1');
      for (const word of ['geheim', OLD_SECRET, '***']) {
        expect(textOf(pdf, 0)).not.toContain(word);
        expect(plain).not.toContain(word);
      }
    });

  test(`${id}: what is chosen in a list is on the page, at the second save too @cross`, async ({
    page,
  }) => {
    let file = { ...fixtureFile('form-looks', 'form.pdf') };
    for (const [value, label] of [
      ['ZA', 'South Africa'],
      ['QA', 'قطر'],
    ] as const) {
      const { frame, ui } = await open(page, id);
      await chooseFiles(frame, [file]);
      await expect(ui.stage.first()).toHaveAttribute('data-drawn', 'true', WORK);
      // A word that is none of the entries is shown, and can be chosen again.
      await expect(ui.field('own country')).toHaveValue('Peru');
      await ui.field('solid list').selectOption(value);
      const { bytes } = await save(page, frame, ui);
      file = { ...file, buffer: Buffer.from(bytes) };
      const pdf = openPdf(bytes);
      expect(new Map(widgets(pdf)).get('solid list')).toBe(value);
      pdf.bake(false, true);
      expect(textOf(pdf, 0)).toContain(label);
      expect(textOf(pdf, 0)).toContain('Peru');
    }
  });
}

for (const [name, message] of [
  ['form-xfa-only', 'form.xfa'],
  ['plain', 'form.none'],
] as const) {
  test(`a file that cannot be filled in is explained: ${name}`, async ({ page }) => {
    const { frame, ui } = await open(page, 'fill-form');
    await chooseFiles(frame, [fixtureFile(name)]);
    await expect(frame.getByText(ui.t(message))).toBeVisible(WORK);
    await expect(ui.start).toBeDisabled();
  });
}

test('a page is signed with the keyboard alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page, 'sign');
  await chooseFiles(frame, [pdfFile('report.pdf', 1)]);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  await ui.way(ui.t('sign.draw')).focus();
  await page.keyboard.press('ArrowDown');
  await expect(ui.way(ui.t('sign.type'))).toBeChecked();
  await ui.name.focus();
  await page.keyboard.type('Ann');
  await page.keyboard.press('Enter');
  await expect(ui.placed).toBeFocused();
  const before = await boxOf(ui.placed);
  for (let step = 0; step < 3; step++) await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('ArrowUp');
  const moved = await boxOf(ui.placed);
  expect(moved.x).toBeLessThan(before.x - 10);
  expect(moved.y).toBeLessThan(before.y);
  await page.keyboard.press('+');
  expect((await boxOf(ui.placed)).width).toBeGreaterThan(moved.width);
  await page.keyboard.press('Delete');
  await expect(ui.placed).toHaveCount(0);
  await ui.date.focus();
  await page.keyboard.press('Enter');
  await expect(ui.placed).toBeFocused();
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeFocused(WORK);
});

test('a form is filled in with the keyboard alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page, 'fill-form');
  await chooseFiles(frame, [fixtureFile('forms', 'form.pdf')]);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  const fields = frame.locator('.form-control');
  await fields.first().focus();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('Ann');
  // Every field that can be changed is reached with Tab, in the order of the page.
  const seen = [await frame.evaluate(() => document.activeElement?.getAttribute('data-field'))];
  for (let at = 1; at < (await fields.count()); at++) {
    await page.keyboard.press('Tab');
    const name = await frame.evaluate(() => document.activeElement?.getAttribute('data-field'));
    if (name === null || name === undefined) break;
    seen.push(name);
  }
  const names = await fields.evaluateAll((all) => all.map((one) => one.getAttribute('data-field')));
  // Buttons of one group are one stop.
  expect(seen).toEqual(names.filter((name, at) => names.indexOf(name) === at));
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeFocused(WORK);
  const { bytes } = await download(page, resultLink(frame));
  expect(widgets(openPdf(bytes)).map(([, value]) => value)).toContain('Ann');
});

/** The rule of D-043: whatever needed a password still needs the same one. */
for (const id of ids) {
  test(`${id}: the result of a file that needs a password needs the same one`, async ({ page }) => {
    const pdf = openPdf(fixture('forms').make());
    const locked = pdf.saveToBuffer('encrypt=aes-256,user-password=secret,owner-password=other');
    const { frame, ui } = await open(page, id);
    await chooseFiles(frame, [
      {
        name: 'locked.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from(locked.asUint8Array()),
      },
    ]);
    await frame.getByLabel(ui.t('password.label', { name: 'locked.pdf' })).fill('secret');
    await press(frame.getByRole('button', { name: ui.t('password.submit'), exact: true }));
    if (id === 'sign') await press(ui.addDate);
    await expect(ui.start).toBeEnabled(WORK);
    const { bytes } = await save(page, frame, ui);
    expect(openPdf(bytes).needsPassword()).toBe(true);
    expect(openPdf(bytes).authenticatePassword('wrong')).toBe(0);
    expect(openPdf(bytes).authenticatePassword('secret')).not.toBe(0);
  });
}

test('what is being typed is not interrupted when a signature arrives on the page', async ({
  page,
}) => {
  const { frame, ui } = await open(page, 'sign');
  await chooseFiles(frame, [pdfFile('report.pdf', 1)]);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  await tick(ui.way(ui.t('sign.type')));
  await ui.name.fill('Ann Example');
  await ui.date.hover();
  // On to the date at once, while the engine still draws the name.
  await frame.evaluate(
    ([add = '', next = '']) => {
      document.querySelector<HTMLElement>(add)?.click();
      document.querySelector<HTMLElement>(next)?.focus();
    },
    ['[data-action=add-name]', `[id="${(await ui.date.getAttribute('id')) ?? ''}"]`],
  );
  await expect(ui.placed).toHaveCount(1);
  await page.waitForTimeout(300);
  await expect(ui.date).toBeFocused();

  // Without that, the focus goes to what was placed, so that the arrow keys move it.
  await press(ui.addDate);
  await expect(ui.placed).toHaveCount(2);
  await expect(ui.placed.last()).toBeFocused();
});

test('the height of the tool does not say whether a file has a form', async ({ page }) => {
  const heightWith = async (name: string) => {
    const { frame, ui } = await open(page, 'fill-form');
    await chooseFiles(frame, [fixtureFile(name)]);
    await expect(frame.locator('.stage, .notice').first()).toBeVisible(WORK);
    if (name === 'form-detailed') {
      await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
    }
    // The shell sizes the frame from what the frame reports.
    await page.waitForTimeout(300);
    return page.locator('#tool-frame iframe').evaluate((element) => element.clientHeight);
  };
  const withFields = await heightWith('form-detailed');
  expect(await heightWith('plain')).toBe(withFields);
  expect(await heightWith('form-xfa-only')).toBe(withFields);
});
