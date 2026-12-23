import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, locales, toolContent, type Locale } from '@pdf-tools/i18n';
import { unzipSync } from 'fflate';
import * as mupdf from 'mupdf';
import {
  animatedGif,
  FIELDS,
  fieldsBmp,
  fieldsPng,
  fieldsWebp,
  heicStub,
  photoJpeg,
} from '../fixtures/pictures.ts';
import { formatBytes, formatPixels } from '../packages/ui/src/format.ts';
import { chooseFiles, openTool, pdfFile, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { openPdf, press } from './pages-ui.ts';
import { pages } from './site.ts';

/** The tools of docs/tools/images.md. */
const pathOf = (id: string, locale: Locale = 'en') => {
  const found = pages.find((page) => page.id === id && page.locale === locale);
  if (found === undefined) throw new Error(`No page for ${id}`);
  return found.path;
};
const both = Object.keys(locales) as Locale[];
/** Encoding a photograph many times takes a while on a slow computer. */
const WORK = { timeout: 30_000 };

const picture = (name: string, bytes: Uint8Array, mimeType = '') => ({
  name,
  mimeType,
  buffer: Buffer.from(bytes),
});
const photo = () =>
  picture('photo.jpg', photoJpeg({ orientation: 6, place: 'SECRET-PLACE' }), 'image/jpeg');

function controls(frame: Frame, locale: Locale, id: string) {
  const labels = toolContent[id]?.labels[locale];
  if (labels === undefined) throw new Error(`The tool "${id}" has no texts`);
  const label = (option: string) => labels.options[option]?.label ?? '';
  return {
    t: createTranslator(locale),
    start: frame.locator('[data-action=start]'),
    choice: (option: string, value: string) =>
      frame
        .getByRole('group', { name: label(option), exact: true })
        .getByRole('radio', { name: labels.options[option]?.choices?.[value] ?? '', exact: true }),
    number: (option: string) => frame.getByRole('spinbutton', { name: label(option) }),
    report: frame.locator('.size-text'),
    rows: frame.locator('[data-file]'),
  };
}

async function open(page: Page, id: string, locale: Locale = 'en') {
  const frame = await openTool(page, pathOf(id, locale));
  return { frame, ui: controls(frame, locale, id.split('/')[0] ?? id) };
}

/** Stands in until the page is opened, which "expectNoNetwork" has to see. */
const notOpenYet = (page: Page, locale: Locale, id: string) => ({
  frame: page.mainFrame(),
  ui: controls(page.mainFrame(), locale, id.split('/')[0] ?? id),
});

async function result(page: Page, link: Locator) {
  await expect(link).toBeVisible(WORK);
  const event = page.waitForEvent('download');
  await press(link);
  const done = await event;
  return { name: done.suggestedFilename(), bytes: readFileSync(await done.path()) };
}

type Pixels = Pick<mupdf.Pixmap, 'getWidth' | 'getHeight' | 'getStride' | 'getPixels'>;

/** Red, green, blue at a place of a picture, from 0 to 1. */
function colourAt(pixmap: Pixels, x: number, y: number): number[] {
  const samples = pixmap.getStride() / pixmap.getWidth();
  const column = Math.floor(x * pixmap.getWidth()) * samples;
  const from = Math.floor(y * pixmap.getHeight()) * pixmap.getStride() + column;
  return [...pixmap.getPixels().slice(from, from + 3)];
}

function expectNear(
  found: readonly number[],
  wanted: readonly number[],
  what: string,
  tolerance = 16,
) {
  const isNear = found.every((value, at) => Math.abs(value - (wanted[at] ?? 0)) <= tolerance);
  expect(isNear, `${what}: ${found.join()} instead of ${wanted.join()}`).toBe(true);
}

function expectUpright(pixmap: Pixels, what: string, tolerance?: number) {
  expectNear(colourAt(pixmap, 0.2, 0.2), FIELDS.topLeft, `${what}, top left`, tolerance);
  expectNear(colourAt(pixmap, 0.8, 0.2), FIELDS.topRight, `${what}, top right`, tolerance);
  expectNear(colourAt(pixmap, 0.2, 0.8), FIELDS.bottomLeft, `${what}, bottom left`, tolerance);
  expectNear(colourAt(pixmap, 0.8, 0.8), FIELDS.bottomRight, `${what}, bottom right`, tolerance);
}

const drawn = (pdf: mupdf.PDFDocument, index: number) =>
  pdf.loadPage(index).toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB, false);
const decoded = (bytes: Uint8Array) => new mupdf.Image(new Uint8Array(bytes)).toPixmap();
const sizeOf = (bytes: Uint8Array) => {
  const image = new mupdf.Image(new Uint8Array(bytes));
  return [image.getWidth(), image.getHeight()];
};

for (const locale of both) {
  test.describe(`pictures, in ${locale}`, () => {
    test('become a PDF, each kind the right way up, without any network activity', async ({
      page,
    }) => {
      let { frame, ui } = {
        frame: page.mainFrame(),
        ui: controls(page.mainFrame(), locale, 'merge'),
      };
      const kinds = [
        photo(),
        picture('drawing.png', fieldsPng(true), 'image/png'),
        picture('site.webp', fieldsWebp(), 'image/webp'),
        picture('moving.gif', animatedGif(), 'image/gif'),
        // As it arrives on a system that does not know the type.
        picture('old.bmp', fieldsBmp()),
      ];
      await expectNoNetwork(page, {
        async load() {
          ({ frame, ui } = await open(page, 'images-to-pdf', locale));
          await chooseFiles(frame, [photo()]);
          await press(ui.start);
          await expect(resultLink(frame)).toBeVisible();
          await press(frame.getByRole('button', { name: ui.t('result.restart') }));
        },
        async operate() {
          await chooseFiles(frame, kinds);
          await expect(ui.rows.first()).toContainText('96\u00A0×\u00A064');
          await expect(frame.locator('.preview canvas')).toHaveCount(kinds.length);
          await press(ui.start);
          const { name, bytes } = await result(page, resultLink(frame));
          expect(name).toBe('images.pdf');
          expect(bytes.toString('latin1')).not.toContain('SECRET');
          const pdf = openPdf(bytes);
          expect(pdf.countPages()).toBe(kinds.length);
          for (const [index, kind] of kinds.entries()) expectUpright(drawn(pdf, index), kind.name);
          expectNear(colourAt(drawn(pdf, 1), 0.5, 0.5), [255, 255, 255], 'the hole');
        },
      });
      await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    });

    test('get another size and fit a limit, without the engine or any network activity', async ({
      page,
    }) => {
      let { frame, ui } = {
        frame: page.mainFrame(),
        ui: controls(page.mainFrame(), locale, 'merge'),
      };
      const large = photoJpeg({ size: [1200, 800], noise: 60, place: 'SECRET-PLACE' });
      expect(large.length).toBeGreaterThan(200_000);
      await expectNoNetwork(page, {
        withoutEngine: true,
        async load() {
          ({ frame, ui } = await open(page, 'resize-image/50kb', locale));
          await chooseFiles(frame, [picture('IMG 1.jpeg', large, 'image/jpeg')]);
        },
        async operate() {
          await expect(ui.number('kilobytes')).toHaveValue('50');
          await press(ui.start);
          const { bytes } = await result(page, resultLink(frame));
          // WebKit on Linux saves a space as "_", so this is the name the tool asks for.
          await expect(resultLink(frame)).toHaveAttribute('download', 'IMG 1-resized.jpg');
          expect(bytes.length).toBeLessThanOrEqual(50_000);
          expect(bytes.toString('latin1')).not.toContain('SECRET');
          // The noise that makes the photograph large changes its colours by up to 30.
          expectUpright(decoded(bytes), 'resized', 45);
          const target = formatBytes(locale, 50_000);
          await expect(ui.report).toContainText(ui.t('size.reached', { target }));
          const [width = 0, height = 0] = sizeOf(bytes);
          await expect(ui.report).toContainText(formatPixels({ width, height }));
          await expect(frame.locator('.size-frame canvas')).toHaveCount(2);
        },
      });
    });

    test('are made from the pages of a PDF, without any network activity', async ({ page }) => {
      let { frame, ui } = {
        frame: page.mainFrame(),
        ui: controls(page.mainFrame(), locale, 'merge'),
      };
      await expectNoNetwork(page, {
        async load() {
          ({ frame, ui } = await open(page, 'pdf-to-images', locale));
          await chooseFiles(frame, [pdfFile('report.pdf', 3)]);
          await expect(frame.locator('.page-cell img').first()).toBeVisible();
        },
        async operate() {
          // None is chosen, so all of them.
          await expect(frame.locator('.pages')).toContainText(ui.t('pages.actsOnAll'));
          await press(ui.start);
          const all = await result(page, resultLink(frame));
          expect(all.name).toBe('report-images.zip');
          const files = unzipSync(new Uint8Array(all.bytes));
          const names = ['report-page-1.jpg', 'report-page-2.jpg', 'report-page-3.jpg'];
          expect(Object.keys(files)).toEqual(names);
          // Letter paper at 150 dots per inch.
          expect(sizeOf(files['report-page-1.jpg'] ?? new Uint8Array())[0]).toBe(1275);

          await press(frame.getByRole('button', { name: ui.t('result.change') }));
          await press(frame.locator('[data-position="1"]'));
          await press(ui.choice('format', 'png'));
          await press(ui.choice('dpi', '72'));
          await press(ui.start);
          const one = await result(page, resultLink(frame));
          expect(one.name).toBe('report-page-2.png');
          expect(one.bytes.subarray(1, 4).toString()).toBe('PNG');
          expect(sizeOf(one.bytes)[0]).toBe(612);
        },
      });
    });

    for (const id of ['images-to-pdf', 'resize-image', 'pdf-to-images']) {
      test(`${id} has no accessibility problems, and fits the narrowest phone`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        const { frame, ui } = await open(page, id, locale);
        const file = id === 'pdf-to-images' ? pdfFile('a.pdf', 2) : photo();
        await chooseFiles(frame, [file]);
        const check = async () => {
          const { violations } = await new AxeBuilder({ page }).analyze();
          expect(
            violations.map(({ id: rule, nodes }) => [rule, nodes.map((node) => node.html)]),
          ).toEqual([]);
          const sideways = await frame.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(sideways).toBe(0);
        };
        await check();
        await press(ui.start);
        await expect(resultLink(frame)).toBeVisible(WORK);
        await check();
      });
    }
  });
}

/** Every exact-need page of these tools, from the registry, in both languages. */
const variantsOf = (id: string) => pages.filter((page) => page.tool?.id === id && page.variant);

for (const { id, path, locale, variant } of variantsOf('resize-image')) {
  test(`${path} starts at its size and gives it, without any network activity`, async ({
    page,
  }) => {
    const options = variant?.options as { kilobytes?: number; width?: number; height?: number };
    const { kilobytes, width, height } = options;
    let { frame, ui } = notOpenYet(page, locale, id);
    // Larger than most of the sizes, and of another shape than the one in pixels.
    const large = photoJpeg({ size: [1200, 800], noise: 60 });
    await expectNoNetwork(page, {
      withoutEngine: true,
      async load() {
        ({ frame, ui } = await open(page, id, locale));
        await chooseFiles(frame, [picture('photo.jpg', large, 'image/jpeg')]);
      },
      async operate() {
        for (const [name, value] of Object.entries({ kilobytes, width, height })) {
          if (value !== undefined) await expect(ui.number(name)).toHaveValue(String(value));
        }
        await press(ui.start);
        const { bytes } = await result(page, resultLink(frame));
        if (kilobytes !== undefined) expect(bytes.length).toBeLessThanOrEqual(kilobytes * 1000);
        if (width !== undefined) expect(sizeOf(bytes)).toEqual([width, height]);
      },
    });
  });
}

/** Chromium answers "toBlob" in an idle moment, or after 1 to 7 seconds, for each of many tries. */
test('resizing does not wait for a moment in which the browser is idle', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = () => undefined;
  });
  const { frame, ui } = await open(page, 'resize-image/100kb');
  const large = photoJpeg({ size: [1200, 800], noise: 60 });
  await chooseFiles(frame, [picture('photo.jpg', large, 'image/jpeg')]);
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible();
});

for (const { id, path, locale, variant } of variantsOf('images-to-pdf')) {
  test(`${path} makes a PDF of its kind of picture, without any network activity`, async ({
    page,
  }) => {
    const kinds: Record<string, ReturnType<typeof picture>> = {
      jpg: photo(),
      png: picture('drawing.png', fieldsPng(true), 'image/png'),
      webp: picture('site.webp', fieldsWebp(), 'image/webp'),
    };
    const file = kinds[variant?.id ?? ''];
    if (file === undefined) throw new Error(`No picture for ${id}`);
    let { frame, ui } = notOpenYet(page, locale, id);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, id, locale));
        await chooseFiles(frame, [file]);
        await press(ui.start);
        await expect(resultLink(frame)).toBeVisible();
        await press(frame.getByRole('button', { name: ui.t('result.restart') }));
      },
      async operate() {
        await chooseFiles(frame, [file, file]);
        await press(ui.start);
        const pdf = openPdf((await result(page, resultLink(frame))).bytes);
        expect(pdf.countPages()).toBe(2);
        expectUpright(drawn(pdf, 0), file.name);
      },
    });
  });
}

for (const { id, path, locale, variant } of variantsOf('pdf-to-images')) {
  test(`${path} makes pictures of its kind, without any network activity`, async ({ page }) => {
    const format = variant?.id ?? '';
    let { frame, ui } = notOpenYet(page, locale, id);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, id, locale));
        await chooseFiles(frame, [pdfFile('report.pdf', 1)]);
        await expect(frame.locator('.page-cell img').first()).toBeVisible();
      },
      async operate() {
        await expect(ui.choice('format', format)).toBeChecked();
        await press(ui.start);
        const { name, bytes } = await result(page, resultLink(frame));
        expect(name).toBe(`report-page-1.${format}`);
        expect(bytes.subarray(0, 4).toString('latin1')).toBe(
          format === 'png' ? '\u0089PNG' : '\u00ff\u00d8\u00ff\u00e0',
        );
      },
    });
  });
}

test('pictures go into the PDF in the order of the list, on the paper chosen', async ({ page }) => {
  const { frame, ui } = await open(page, 'images-to-pdf/jpg');
  await expect(ui.start).toHaveCount(0);
  const tall = picture('tall.jpg', photoJpeg({ size: [40, 90] }), 'image/jpeg');
  await chooseFiles(frame, [photo(), tall]);
  await expect(ui.choice('orientation', 'auto')).toHaveCount(0);
  await press(ui.choice('page', 'a4'));
  await expect(ui.choice('orientation', 'auto')).toBeChecked();
  await press(frame.locator('[data-by="1"]').first());
  await expect(frame.locator('[data-name]')).toHaveText(['tall.jpg', 'photo.jpg']);
  await press(ui.start);
  const pdf = openPdf((await result(page, resultLink(frame))).bytes);
  expect([0, 1].map((index) => pdf.loadPage(index).getBounds())).toEqual([
    [0, 0, 595, 842],
    [0, 0, 842, 595],
  ]);
});

test('one picture gives a PDF with its name', async ({ page }) => {
  const { frame, ui } = await open(page, 'images-to-pdf');
  await chooseFiles(frame, [photo()]);
  await press(ui.start);
  expect((await result(page, resultLink(frame))).name).toBe('photo.pdf');
});

test('what is no picture, or a damaged one, is explained and can be removed', async ({ page }) => {
  const { frame, ui } = await open(page, 'images-to-pdf');
  await chooseFiles(frame, [
    photo(),
    // A drawing that a browser could show, but that is no picture of a kind the tool takes.
    picture(
      'drawing.svg',
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      'image/svg+xml',
    ),
    picture('phone.heic', heicStub(), 'image/heic'),
    picture('broken.png', fieldsPng(false).slice(0, 60), 'image/png'),
  ]);
  await expect(ui.rows.nth(1)).toContainText(ui.t('error.unsupported-file'));
  await expect(ui.rows.nth(2)).toContainText(ui.t('error.unsupported-file'));
  await expect(ui.rows.nth(3)).toContainText(ui.t('error.corrupt'));
  await expect(ui.start).toBeDisabled();
  for (let left = 3; left > 0; left--) await press(frame.locator('[data-remove]').last());
  await expect(ui.start).toBeEnabled();
});

test('an exact size shows all of the picture, or is filled by it', async ({ page }) => {
  const { frame, ui } = await open(page, 'resize-image');
  await chooseFiles(frame, [photo()]);
  await expect(ui.number('width')).toHaveCount(0);
  await press(ui.choice('size', 'exact'));
  await ui.number('width').fill('300');
  await ui.number('height').fill('300');
  await press(ui.start);
  const fitted = decoded((await result(page, resultLink(frame))).bytes);
  expect([fitted.getWidth(), fitted.getHeight()]).toEqual([300, 300]);
  expectNear(colourAt(fitted, 0.5, 0.05), [255, 255, 255], 'above the picture');
  expectNear(colourAt(fitted, 0.2, 0.3), FIELDS.topLeft, 'the picture');

  await press(frame.getByRole('button', { name: ui.t('result.change') }));
  await press(ui.choice('fit', 'crop'));
  await press(ui.choice('format', 'png'));
  await press(ui.start);
  const filled = await result(page, resultLink(frame));
  expect(filled.name).toBe('photo-resized.png');
  expect(sizeOf(filled.bytes)).toEqual([300, 300]);
  expectUpright(decoded(filled.bytes), 'filled');
});

test('says so when a picture cannot be made as small as asked', async ({ page }) => {
  const { frame, ui } = await open(page, 'resize-image');
  const noisy = photoJpeg({ size: [3000, 2000], noise: 200 });
  await chooseFiles(frame, [picture('noise.jpg', noisy, 'image/jpeg')]);
  await press(ui.choice('limit', 'most'));
  await ui.number('kilobytes').fill('5');
  await press(ui.choice('format', 'png'));
  await press(ui.start);
  const { bytes } = await result(page, resultLink(frame));
  const target = formatBytes('en', 5000);
  if (bytes.length > 5000) {
    const after = formatBytes('en', bytes.length);
    await expect(ui.report).toContainText(ui.t('picture.unreached', { target, after }));
  } else {
    await expect(ui.report).toContainText(ui.t('picture.scaled'));
  }
});

test('a page too large for a picture is refused, and works at a lower resolution', async ({
  page,
}) => {
  const poster = new mupdf.PDFDocument();
  poster.insertPage(-1, poster.addPage([0, 0, 3000, 3000], 0, {}, ''));
  const { frame, ui } = await open(page, 'pdf-to-images/png');
  await chooseFiles(frame, [
    {
      name: 'poster.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from(poster.saveToBuffer('').asUint8Array()),
    },
  ]);
  await expect(ui.choice('format', 'png')).toBeChecked();
  await press(ui.choice('dpi', '300'));
  await press(ui.start);
  await expect(frame.getByRole('alert')).toHaveText(ui.t('error.too-large'));
  await press(ui.choice('dpi', '72'));
  await press(ui.start);
  const { name, bytes } = await result(page, resultLink(frame));
  expect(name).toBe('poster-page-1.png');
  expect(sizeOf(bytes)).toEqual([3000, 3000]);
});

test('the picture tools work with the keyboard alone', async ({ page }) => {
  const { frame, ui } = await open(page, 'resize-image');
  await chooseFiles(frame, [photo()]);
  await ui.choice('size', 'keep').focus();
  await page.keyboard.press('ArrowDown');
  await expect(ui.choice('size', 'exact')).toBeChecked();
  await ui.number('width').focus();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('120');
  await ui.start.focus();
  await page.keyboard.press('Enter');
  const heading = frame.getByRole('heading', {
    name: toolContent['resize-image']?.labels.en.done ?? '',
  });
  await expect(heading).toBeFocused();
  await resultLink(frame).focus();
  const event = page.waitForEvent('download');
  await page.keyboard.press('Enter');
  expect(sizeOf(readFileSync(await (await event).path()))).toEqual([120, 800]);
});
