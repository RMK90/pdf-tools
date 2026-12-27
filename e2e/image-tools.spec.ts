import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { locales } from '@pdf-tools/i18n';
import { unzipSync } from 'fflate';
import {
  animatedGif,
  fieldsAvif,
  fieldsBmp,
  fieldsPng,
  fieldsWebp,
  photoJpeg,
} from '../fixtures/pictures.ts';
import { formatBytes, formatPixels } from '../packages/ui/src/format.ts';
import { chooseFiles, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { press } from './pages-ui.ts';
import {
  both,
  colourAt,
  decoded,
  expectNear,
  expectUpright,
  notOpenYet,
  open,
  photo,
  picture,
  result,
  sizeOf,
  WORK,
} from './picture-ui.ts';
import { pages, toolLocales } from './site.ts';

/** Converting and compressing pictures, see docs/tools/images.md. */
const inside = (zip: Uint8Array) => unzipSync(new Uint8Array(zip));
const kindOf = (bytes: Uint8Array) => {
  const text = Buffer.from(bytes.subarray(0, 12)).toString('latin1');
  if (text.startsWith('\u00ff\u00d8\u00ff')) return 'jpg';
  if (text.startsWith('\u0089PNG')) return 'png';
  return text.startsWith('RIFF') && text.endsWith('WEBP') ? 'webp' : 'other';
};
const large = (options = {}) => photoJpeg({ size: [1200, 800], noise: 60, ...options });

for (const locale of both) {
  test(`${locale}: pictures of any kind become JPG, without the engine or any network activity @cross @smoke`, async ({
    page,
  }) => {
    let { frame, ui } = notOpenYet(page, locale, 'convert-image');
    // A JFIF is a JPG with another ending, so its data must not change.
    const jfif = photo();
    await expectNoNetwork(page, {
      withoutEngine: true,
      async load() {
        ({ frame, ui } = await open(page, 'convert-image', locale));
        await chooseFiles(frame, [
          picture('drawing.png', fieldsPng(true), 'image/png'),
          picture('site.webp', fieldsWebp(), 'image/webp'),
          picture('moving.gif', animatedGif(), 'image/gif'),
          picture('old.bmp', fieldsBmp()),
          { ...jfif, name: 'saved.jfif' },
          // Two results must not take the same name.
          picture('site.png', fieldsPng(false), 'image/png'),
        ]);
      },
      async operate() {
        await press(ui.start);
        const { name, bytes } = await result(page, resultLink(frame));
        expect(name).toBe('converted-images.zip');
        const files = inside(bytes);
        expect(Object.keys(files)).toEqual([
          'drawing.jpg',
          'site.jpg',
          'moving.jpg',
          'old.jpg',
          'saved.jpg',
          'site (2).jpg',
        ]);
        for (const [file, made] of Object.entries(files)) {
          expect([file, kindOf(made)]).toEqual([file, 'jpg']);
          if (file === 'saved.jpg') expect(Buffer.from(made).equals(jfif.buffer)).toBe(true);
          else {
            expectUpright(decoded(made), file);
            expect(Buffer.from(made).toString('latin1')).not.toContain('SECRET');
          }
        }
        const hole = files['drawing.jpg'] ?? new Uint8Array();
        expectNear(colourAt(decoded(hole), 0.5, 0.5), [255, 255, 255], 'the hole');
        await expect(frame.locator('.results li').nth(4)).toContainText(
          ui.t('picture.same-format'),
        );
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
  });

  test(`${locale}: compressing keeps the pixels and shows both sizes, without any network activity @cross`, async ({
    page,
  }) => {
    let { frame, ui } = notOpenYet(page, locale, 'compress-image');
    const before = large({ place: 'SECRET-PLACE', orientation: 6 });
    await expectNoNetwork(page, {
      withoutEngine: true,
      async load() {
        ({ frame, ui } = await open(page, 'compress-image', locale));
        await chooseFiles(frame, [picture('IMG_1.jpeg', before, 'image/jpeg')]);
      },
      async operate() {
        const sizes: number[] = [];
        for (const quality of ['high', 'medium', 'low']) {
          await press(ui.choice('quality', quality));
          await press(ui.start);
          const { name, bytes } = await result(page, resultLink(frame));
          expect(name).toBe('IMG_1-compressed.jpg');
          expect(sizeOf(bytes)).toEqual([1200, 800]);
          expectUpright(decoded(bytes), quality, 45);
          expect(bytes.toString('latin1')).not.toContain('SECRET');
          await expect(ui.report).toContainText(formatBytes(locale, before.length));
          await expect(ui.report).toContainText(formatBytes(locale, bytes.length));
          await expect(ui.report).toContainText(formatPixels({ width: 1200, height: 800 }));
          await expect(frame.locator('.size-frame :is(canvas, img:not([hidden]))')).toHaveCount(2);
          sizes.push(bytes.length);
          await press(frame.getByRole('button', { name: ui.t('result.change') }));
        }
        expect(sizes).toEqual(sizes.toSorted((one, other) => other - one));
        expect(sizes[0]).toBeLessThan(before.length);
      },
    });
  });

  for (const id of ['convert-image', 'compress-image']) {
    test(`${locale}: ${id} has no accessibility problems, and fits the narrowest phone`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const { frame, ui } = await open(page, id, locale);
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
      await chooseFiles(frame, [
        photo(),
        picture('a drawing with a rather long name.png', fieldsPng(true), 'image/png'),
      ]);
      await check();
      await press(ui.start);
      await expect(resultLink(frame)).toBeVisible(WORK);
      await check();
    });
  }
}

/** Every page for a pair of formats, in both languages. */
const sources: Readonly<Record<string, () => Uint8Array>> = {
  png: () => fieldsPng(true),
  jpg: () => photoJpeg({ orientation: 6 }),
  webp: () => fieldsWebp(),
  jfif: () => photoJpeg({}),
};
for (const { id, path, locale, variant } of pages.filter(
  (one) =>
    one.tool?.id === 'convert-image' &&
    one.variant &&
    toolLocales.some((locale) => locale === one.locale),
)) {
  test(`${path} makes its format of its format, without any network activity @cross`, async ({
    page,
  }) => {
    const [from = '', to = ''] = (variant?.id ?? '').split('-to-');
    let { frame, ui } = notOpenYet(page, locale, id);
    await expectNoNetwork(page, {
      withoutEngine: true,
      async load() {
        ({ frame, ui } = await open(page, id, locale));
        await chooseFiles(frame, [picture(`a.${from}`, sources[from]?.() ?? new Uint8Array())]);
      },
      async operate() {
        await expect(ui.choice('format', to)).toBeChecked();
        await press(ui.start);
        const { name, bytes } = await result(page, resultLink(frame));
        expect(name).toBe(`a.${to}`);
        expect(kindOf(bytes)).toBe(to);
        expectUpright(decoded(bytes), path);
      },
    });
  });
}

test('see-through parts stay so in PNG and WebP', async ({ page }) => {
  const { frame, ui } = await open(page, 'convert-image');
  await chooseFiles(frame, [picture('drawing.png', fieldsPng(true), 'image/png')]);
  await press(ui.choice('format', 'webp'));
  await press(ui.start);
  const webp = await result(page, resultLink(frame));
  expect([webp.name, kindOf(webp.bytes)]).toEqual(['drawing.webp', 'webp']);

  await press(frame.getByRole('button', { name: ui.t('result.restart') }));
  await chooseFiles(frame, [picture('drawing.webp', webp.bytes, 'image/webp')]);
  await press(ui.choice('format', 'png'));
  await press(ui.start);
  const png = decoded((await result(page, resultLink(frame))).bytes);
  expect(png.getAlpha()).toBe(1);
  const middle = (32 * png.getWidth() + 48) * 4;
  expect(png.getPixels()[middle + 3]).toBe(0);
});

test('a browser that gives another format than asked for is noticed @cross', async ({ page }) => {
  await page.addInitScript(() => {
    // As in a browser whose workers cannot draw, and that cannot write WebP.
    Object.defineProperty(globalThis, 'OffscreenCanvas', { value: undefined });
    const { prototype } = HTMLCanvasElement;
    const native = Object.getOwnPropertyDescriptor(prototype, 'toDataURL')?.value as (
      ...given: unknown[]
    ) => string;
    prototype.toDataURL = function (type, quality) {
      return native.call(this, type === 'image/webp' ? 'image/png' : type, quality);
    };
  });
  const { frame, ui } = await open(page, 'convert-image');
  await chooseFiles(frame, [photo()]);
  await press(ui.choice('format', 'webp'));
  await press(ui.start);
  await expect(frame.getByRole('alert')).toContainText(ui.t('error.unwritable-format'), WORK);
  await press(ui.choice('format', 'png'));
  await press(ui.start);
  const { bytes } = await result(page, resultLink(frame));
  expect(kindOf(bytes)).toBe('png');
  expectUpright(decoded(bytes), 'on the page');
});

test('AVIF is read where the browser can, and named where it cannot @cross', async ({
  page,
  browserName,
}) => {
  const { frame, ui } = await open(page, 'convert-image');
  await chooseFiles(frame, [picture('new.avif', fieldsAvif(), 'image/avif')]);
  if (browserName === 'webkit') {
    // Playwright's WebKit reads it on some systems only. Safari does.
    const row = ui.rows.first();
    if ((await row.textContent())?.includes(ui.t('error.unsupported-file')) === true) return;
  }
  await press(ui.start);
  const { name, bytes } = await result(page, resultLink(frame));
  expect(name).toBe('new.jpg');
  expectUpright(decoded(bytes), 'AVIF');
});

const noisyPng = async (page: Page) => {
  const { frame, ui } = await open(page, 'convert-image');
  await chooseFiles(frame, [picture('photo.jpg', large(), 'image/jpeg')]);
  await press(ui.choice('format', 'png'));
  await press(ui.start);
  return result(page, resultLink(frame));
};

test('a PNG stays a PNG when it is compressed, with fewer colours', async ({ page }) => {
  const made = await noisyPng(page);
  const { frame, ui } = await open(page, 'compress-image');
  await chooseFiles(frame, [
    picture('photo.png', made.bytes, 'image/png'),
    picture('drawing.png', fieldsPng(true), 'image/png'),
    picture('photo.jpg', large(), 'image/jpeg'),
  ]);
  await press(ui.start);
  const { name, bytes } = await result(page, resultLink(frame));
  expect(name).toBe('compressed-images.zip');
  const files = inside(bytes);
  const small = files['photo-compressed.png'] ?? new Uint8Array();
  expect(kindOf(small)).toBe('png');
  expect(small.length).toBeLessThan(made.bytes.length * 0.6);
  expect(sizeOf(small)).toEqual([1200, 800]);
  expectUpright(decoded(small), 'fewer colours', 45);
  const drawing = decoded(files['drawing-compressed.png'] ?? new Uint8Array());
  expectNear(colourAt(drawing, 0.2, 0.2), [220, 40, 40], 'few colours stay exact', 0);
  // Each file with both sizes, and all together.
  const row = frame.locator('.results li').first();
  await expect(row).toContainText(formatBytes('en', made.bytes.length));
  await expect(row).toContainText(formatBytes('en', small.length));
  await expect(frame.locator('.job')).toContainText('smaller');
});

test('a picture that cannot get smaller comes back as it was, with a word', async ({ page }) => {
  const { frame, ui } = await open(page, 'compress-image');
  await chooseFiles(frame, [picture('small.jpg', photoJpeg({ noise: 90 }), 'image/jpeg')]);
  await press(ui.choice('quality', 'low'));
  await press(ui.start);
  const first = await result(page, resultLink(frame));
  await press(frame.getByRole('button', { name: ui.t('result.restart') }));
  await chooseFiles(frame, [picture('small.jpg', first.bytes, 'image/jpeg')]);
  await press(ui.choice('quality', 'high'));
  await press(ui.start);
  const second = await result(page, resultLink(frame));
  expect(second.bytes.equals(first.bytes)).toBe(true);
  await expect(ui.report).toContainText(ui.t('picture.not-smaller'));
});

test('work that is cancelled stops, and can be started again', async ({ page }) => {
  const { frame, ui } = await open(page, 'compress-image');
  const many = Array.from({ length: 6 }, (_, at) =>
    picture(`${String(at)}.jpg`, large(), 'image/jpeg'),
  );
  await chooseFiles(frame, many);
  // Both at once: a click takes longer than the work.
  await frame.evaluate(() => {
    document.querySelector<HTMLButtonElement>('[data-action=start]')?.click();
    requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>('.job .button')?.click();
    });
  });
  await expect(ui.start).toBeEnabled();
  await expect(resultLink(frame)).toHaveCount(0);
  await press(ui.start);
  const { bytes } = await result(page, resultLink(frame));
  expect(Object.keys(inside(bytes))).toHaveLength(6);
});
