import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, locales, toolContent, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { fixture } from '../fixtures/index.ts';
import { formatBytes, formatSaving } from '../packages/ui/src/format.ts';
import { chooseFiles, fixtureFile, openTool, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { press, tick } from './pages-ui.ts';
import { pages, toolLocales } from './site.ts';

const toolPages = pages.filter(({ id }) => id === 'compress' || id === 'compress-to-size');
const pageOf = (id: string, locale: Locale = 'en') => {
  const found = toolPages.find((page) => page.id === id && page.locale === locale && !page.variant);
  if (found === undefined) throw new Error(`No page for ${id}`);
  return found.path;
};

const openPdf = (bytes: Uint8Array, password?: string): mupdf.PDFDocument => {
  const pdf = mupdf.Document.openDocument(new Uint8Array(bytes), 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  if (password !== undefined) pdf.authenticatePassword(password);
  return pdf;
};
const textOf = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, index) =>
    pdf.loadPage(index).toStructuredText('').asText(),
  );

/** The controls of a compression tool, by the names that people see or hear. */
function controls(frame: Frame, locale: Locale, id: string) {
  const t = createTranslator(locale);
  const labels = toolContent[id]?.labels[locale];
  if (labels === undefined) throw new Error(`The tool "${id}" has no texts`);
  const { options } = labels;
  const button = (name: string) => frame.getByRole('button', { name, exact: true });
  const choice = (option: string, value: string) =>
    frame.getByRole('radio', { name: options[option]?.choices?.[value] ?? '', exact: true });
  return {
    start: button(labels.start),
    preset: (value: string) => choice('preset', value),
    unit: (value: string) => choice('unit', value),
    target: frame.getByRole('spinbutton', { name: options['target']?.label ?? '' }),
    grayscale: frame.getByRole('checkbox', { name: options['grayscale']?.label ?? '' }),
    asPictures: button(t('size.asPictures')),
    report: frame.locator('.size-text'),
    pictures: frame.locator('.size-frame :is(canvas, img:not([hidden]))'),
    done: frame.getByRole('heading', { name: labels.done }),
    labels,
    t,
  };
}

async function open(page: Page, path: string, locale: Locale, id: string, name = 'photos') {
  const frame = await openTool(page, path);
  const ui = controls(frame, locale, id);
  await chooseFiles(frame, [fixtureFile(name)]);
  return { frame, ui };
}

/**
 * Starts by keyboard, right after a row of the list changed. In the phone profile, the field that
 * had the focus going away moves the visible part of the page, like a phone's keyboard closing,
 * after a tap is aimed and before it lands. A person taps later; a test would miss.
 */
async function startByKeyboard(page: Page, ui: ReturnType<typeof controls>) {
  await expect(ui.start).toBeEnabled(WORK);
  await ui.start.focus();
  await page.keyboard.press('Enter');
}

async function download(page: Page, frame: Frame) {
  const event = page.waitForEvent('download');
  await press(resultLink(frame));
  const done = await event;
  return { name: done.suggestedFilename(), bytes: readFileSync(await done.path()) };
}

const photos = fixture('photos').make();

/** Searching for a size makes several versions, which takes a while in a busy browser. */
const WORK = { timeout: 30_000 };

for (const locale of toolLocales) {
  test.describe(`compress, in ${locale}`, () => {
    const path = pageOf('compress', locale);

    test('works without any network activity, and shows the saving and both first pages @cross', async ({
      page,
    }) => {
      let frame = page.mainFrame();
      let ui = controls(frame, locale, 'compress');
      let after = 0;
      await expectNoNetwork(page, {
        async load() {
          ({ frame, ui } = await open(page, path, locale, 'compress'));
        },
        async operate() {
          await press(ui.start);
          await expect(ui.done).toBeFocused(WORK);
          after = (await download(page, frame)).bytes.length;
        },
      });
      await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
      await expect(ui.pictures).toHaveCount(2, WORK);
      const before = photos.length;
      await expect(ui.report).toContainText(
        ui.t('size.saved', {
          before: formatBytes(locale, before),
          after: formatBytes(locale, after),
          saving: formatSaving(locale, before, after),
        }),
      );
    });

    for (const preset of ['light', 'balanced', 'strong'] as const) {
      test(`the ${preset} preset makes the pictures smaller and keeps the text`, async ({
        page,
      }) => {
        const { frame, ui } = await open(page, path, locale, 'compress', 'mixed');
        await tick(ui.preset(preset));
        await press(ui.start);
        const { name, bytes } = await download(page, frame);
        expect(name).toBe('mixed-compressed.pdf');
        const before = fixture('mixed').make();
        expect(bytes.length).toBeLessThan(before.length);
        expect(textOf(openPdf(bytes))).toEqual(textOf(openPdf(before)));
      });
    }

    test('has no accessibility problems before and after, and fits the narrowest phone', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const { frame, ui } = await open(page, path, locale, 'compress');
      const check = async () => {
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
        const sideways = await frame.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(sideways).toBe(0);
      };
      await check();
      await press(ui.start);
      await expect(ui.pictures).toHaveCount(2, WORK);
      await check();
    });
  });

  test.describe(`compress to size, in ${locale}`, () => {
    const path = pageOf('compress-to-size', locale);

    test('reaches a target without any network activity, and says so @cross', async ({ page }) => {
      let frame = page.mainFrame();
      let ui = controls(frame, locale, 'compress-to-size');
      await expectNoNetwork(page, {
        async load() {
          ({ frame, ui } = await open(page, path, locale, 'compress-to-size'));
        },
        async operate() {
          await tick(ui.unit('kb'));
          await ui.target.fill('200');
          await ui.target.blur();
          await press(ui.start);
          const { bytes } = await download(page, frame);
          expect(bytes.length).toBeLessThanOrEqual(200_000);
        },
      });
      const target = formatBytes(locale, 200_000);
      await expect(ui.report).toContainText(ui.t('size.reached', { target }));
      await expect(ui.asPictures).toHaveCount(0);
    });

    test('says when a target is out of reach, and turns pages into pictures only when asked', async ({
      page,
    }) => {
      const { frame, ui } = await open(page, path, locale, 'compress-to-size', 'scan-colour');
      await tick(ui.unit('kb'));
      await ui.target.fill('12');
      await ui.target.blur();
      await press(ui.start);
      await expect(ui.done).toBeVisible(WORK);
      await expect(ui.asPictures).toBeVisible(WORK);
      await expect(ui.asPictures).toHaveAccessibleDescription(ui.t('size.asPicturesLoses'));
      const kept = await download(page, frame);
      // The smallest version that keeps the pages as they are.
      expect(kept.bytes.length).toBeGreaterThan(12_000);
      await expect(ui.report).not.toContainText(ui.t('size.pictures'));

      await press(ui.asPictures);
      await expect(ui.report).toContainText(ui.t('size.pictures'), WORK);
      const pictures = await download(page, frame);
      expect(pictures.bytes.length).toBeLessThanOrEqual(12_000);
    });

    test('has no accessibility problems, and fits the narrowest phone', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const { frame, ui } = await open(page, path, locale, 'compress-to-size', 'scan-colour');
      await tick(ui.unit('kb'));
      await ui.target.fill('12');
      await ui.target.blur();
      await press(ui.start);
      await expect(ui.asPictures).toBeVisible(WORK);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
    });
  });
}

/** Every exact-need page, from the registry: it starts at its size and keeps within it. */
for (const { path, locale, variant } of toolPages.filter((page) => page.variant !== undefined)) {
  test(`${path} starts at its size and keeps within it, without any network activity @cross`, async ({
    page,
  }) => {
    const { options } = variant as unknown as { options: { target: number; unit: 'kb' | 'mb' } };
    const limit = options.target * (options.unit === 'kb' ? 1000 : 1_000_000);
    let frame = page.mainFrame();
    let ui = controls(frame, locale, 'compress-to-size');
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, path, locale, 'compress-to-size'));
      },
      async operate() {
        await expect(ui.target).toHaveValue(String(options.target));
        await expect(ui.unit(options.unit)).toBeChecked();
        await press(ui.start);
        await expect(ui.done).toBeVisible(WORK);
        const { bytes } = await download(page, frame);
        expect(bytes.length).toBeLessThanOrEqual(limit);
        // A file that is small enough already may come back as it was.
        if (limit < photos.length) expect(bytes.length).toBeLessThan(photos.length);
        else expect(bytes.length).toBeLessThanOrEqual(photos.length);
      },
    });
  });
}

test('a file compressed once comes back unchanged the second time, never larger', async ({
  page,
}) => {
  const { frame, ui } = await open(page, pageOf('compress'), 'en', 'compress');
  await tick(ui.preset('strong'));
  await press(ui.start);
  const once = await download(page, frame);
  await press(frame.getByRole('button', { name: ui.t('result.restart'), exact: true }));
  await chooseFiles(frame, [{ name: once.name, mimeType: 'application/pdf', buffer: once.bytes }]);
  await startByKeyboard(page, ui);
  const twice = await download(page, frame);
  expect(twice.bytes.equals(once.bytes)).toBe(true);
  await expect(ui.report).toContainText(
    ui.t('size.unchanged', { before: formatBytes('en', once.bytes.length) }),
  );
});

test('a file that needs a password is compressed once it is given, and stays protected', async ({
  page,
}) => {
  const frame = await openTool(page, pageOf('compress'));
  const ui = controls(frame, 'en', 'compress');
  await chooseFiles(frame, [fixtureFile('encrypted-aes-256', 'locked.pdf')]);
  await frame.getByLabel(ui.t('password.label', { name: 'locked.pdf' })).fill('secret');
  await press(frame.getByRole('button', { name: ui.t('password.submit'), exact: true }));
  await startByKeyboard(page, ui);
  await expect(ui.pictures).toHaveCount(2, WORK);
  const { bytes } = await download(page, frame);
  const result = openPdf(bytes);
  expect(result.needsPassword()).toBe(true);
  expect(result.authenticatePassword('secret')).toBeGreaterThan(0);
});

test('grey pictures are only made when asked for', async ({ page }) => {
  const { frame, ui } = await open(page, pageOf('compress'), 'en', 'compress');
  await tick(ui.grayscale);
  await press(ui.start);
  const pdf = openPdf((await download(page, frame)).bytes);
  const spaces = new Set<string>();
  for (let number = 1; number < pdf.countObjects(); number++) {
    const object = pdf.newIndirect(number).resolve();
    if (object.isDictionary() && object.get('Subtype').toString() === '/Image') {
      spaces.add(object.get('ColorSpace').toString());
    }
  }
  expect([...spaces]).toEqual(['/DeviceGray']);
});

test('the height of the tool says nothing about whether a target was reached', async ({ page }) => {
  const heightFor = async (target: string) => {
    const { ui } = await open(
      page,
      pageOf('compress-to-size'),
      'en',
      'compress-to-size',
      'scan-colour',
    );
    await tick(ui.unit('kb'));
    await ui.target.fill(target);
    await ui.target.blur();
    await press(ui.start);
    await expect(ui.pictures).toHaveCount(2, WORK);
    // The shell sizes the frame from what the frame reports.
    await page.waitForTimeout(300);
    return page.locator('#tool-frame iframe').evaluate((element) => element.clientHeight);
  };
  expect(await heightFor('12')).toBe(await heightFor('300'));
});

test('two options changed in one go are both kept', async ({ page }) => {
  const { frame, ui } = await open(page, pageOf('compress-to-size'), 'en', 'compress-to-size');
  // Leaving the field and choosing a unit is one tap, and nothing is drawn in between.
  await frame.evaluate(() => {
    const field = document.querySelector<HTMLInputElement>('.options input[type=number]');
    const unit = document.querySelector<HTMLInputElement>('.options input[type=radio]');
    if (field === null || unit === null) throw new Error('No options');
    field.value = '200';
    field.dispatchEvent(new Event('change', { bubbles: true }));
    unit.click();
  });
  await expect(ui.unit('kb')).toBeChecked();
  await expect(ui.target).toHaveValue('200');
});

test('a number being typed survives whatever else is drawn', async ({ page }) => {
  const { frame, ui } = await open(page, pageOf('compress-to-size'), 'en', 'compress-to-size');
  await ui.target.fill('200');
  // A file that is left out is announced, as the picture of a file is drawn: at any moment.
  await frame.evaluate(() => {
    const dropped = new DataTransfer();
    dropped.items.add(new File(['x'], 'notes.txt', { type: 'text/plain' }));
    document.dispatchEvent(new DragEvent('drop', { dataTransfer: dropped, bubbles: true }));
  });
  await expect(frame.getByRole('status')).toContainText(ui.t('files.wrongType', { count: 1 }));
  await expect(ui.target).toHaveValue('200');
});
