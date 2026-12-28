import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { idPhotoWords, locales, type Locale } from '@pdf-tools/i18n';
import { photoChoices } from '@pdf-tools/tools';
import { photoJpeg } from '../fixtures/pictures.ts';
import { chooseFiles, resultLink, toolOrigin } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { press } from './pages-ui.ts';
import {
  both,
  decoded,
  notOpenYet,
  open,
  pathOf,
  picture,
  result,
  sizeOf,
  WORK,
} from './picture-ui.ts';
import { pages, siteLocales } from './site.ts';

/** Photos for documents and forms, see docs/tools/id-photos.md. */
const MAIN = 'crop-image/id-photo';
const FORM = 'crop-image/photo-signature';
const SIZES = 'crop-image/photo-sizes';
const photo = () =>
  picture(
    'me.jpeg',
    photoJpeg({ size: [1200, 1000], orientation: 6, place: 'SECRET' }),
    'image/jpeg',
  );

const parts = (frame: Frame) => ({
  box: frame.locator('[data-box]'),
  country: frame.locator('[data-select=country]'),
  document: frame.locator('[data-select=document]'),
  size: frame.locator('[data-photo-size]'),
  alternates: frame.locator('[data-alternates]'),
  lines: frame.locator('.head-lines > span'),
  notice: frame.locator('.photo-notice'),
  more: frame.locator('details[data-fold=more] > summary'),
  field: (name: string) => frame.getByLabel(name, { exact: true }),
  made: frame.locator('[data-photo-made]'),
  limits: frame.locator('[data-photo-limits]'),
  sheet: frame.locator('details[data-fold=sheet] > summary'),
  sheetLink: frame.locator('[data-sheet=ready]'),
});

async function withPhoto(page: Page, id = MAIN, locale: Locale = 'en', file = photo()) {
  const { frame, ui } = await open(page, id, locale);
  await chooseFiles(frame, [file]);
  const own = parts(frame);
  await expect(own.box).toBeVisible(WORK);
  return { frame, ui, own, words: idPhotoWords[locale].tool };
}

/** What a JPG says about its size on paper. */
const dpiOf = (bytes: Buffer) => [bytes[13], bytes.readUInt16BE(14), bytes.readUInt16BE(16)];

for (const locale of both) {
  test(`${locale}: a photo, one press and a sheet to print, without any network activity @cross`, async ({
    page,
  }) => {
    const first = photoChoices(locale).countries[0];
    let { frame, ui } = notOpenYet(page, locale, MAIN);
    await expectNoNetwork(page, {
      withoutEngine: true,
      async load() {
        ({ frame, ui } = await open(page, MAIN, locale));
        await chooseFiles(frame, [photo()]);
        await expect(parts(frame).box).toBeVisible(WORK);
      },
      async operate() {
        const own = parts(frame);
        await expect(own.country).toHaveValue(first?.id ?? '');
        await expect(own.document).toHaveValue(first?.documents[0]?.id ?? '');
        await press(ui.start);
        const { name, bytes } = await result(page, resultLink(frame));
        expect(name).toBe('me-cropped.jpg');
        expect(sizeOf(bytes)).toEqual(locale === 'en' ? [600, 600] : [472, 709]);
        expect(dpiOf(bytes)).toEqual([1, 300, 300]);
        expect(bytes.toString('latin1')).not.toContain('SECRET');
        await press(own.sheet);
        const sheet = await result(page, own.sheetLink);
        expect(sheet.name).toBe('me-cropped-sheet.jpg');
        // Six photos of 2 x 2 inches on a print of 4 x 6, where people count in inches.
        expect(sizeOf(sheet.bytes)).toEqual(locale === 'en' ? [1200, 1800] : [1181, 1772]);
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
  });

  test(`${locale}: no accessibility problems, and fits the narrowest phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const { frame, ui, own } = await withPhoto(page, MAIN, locale);
    const isFine = async () => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      for (const place of [frame, page.mainFrame()]) {
        const sideways = await place.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(sideways).toBe(0);
      }
    };
    await press(own.more);
    await press(own.field(idPhotoWords[locale].tool.form));
    await isFine();
    await press(ui.start);
    await press(own.sheet);
    await expect(own.sheetLink).toBeVisible(WORK);
    await isFine();
  });
}

test('the country brings its documents, and a document its lines and its notice', async ({
  page,
}) => {
  const { own, ui, words } = await withPhoto(page);
  await expect(own.lines).toHaveCount(2);
  await expect(own.notice).toBeEmpty();
  await own.country.selectOption('CA');
  await expect(own.document).toHaveValue('passport');
  await expect(own.size).toContainText('591 × 827'.replaceAll(' ', '\u00A0'));
  await expect(own.notice).toHaveText(idPhotoWords.en.notices['ca-passport']);
  // Says it, and still lets people make one for something else.
  await expect(ui.start).toBeEnabled();
  await own.document.selectOption('pr-card-online');
  await expect(own.size).toContainText('1200\u00A0×\u00A01680');
  await expect(own.size).toContainText(words.usual);
  await expect(own.notice).toBeEmpty();
  await expect(own.lines).toHaveCount(0);
});

test('a plain size takes the place of the document', async ({ page }) => {
  const { frame, own, ui, words } = await withPhoto(page);
  await press(frame.locator('.photo-sizes label', { hasText: '3\u00A0×\u00A04' }));
  await expect(own.document.locator('option:checked')).toHaveText(words.otherSize);
  await expect(own.lines).toHaveCount(0);
  await press(ui.start);
  const { bytes } = await result(page, resultLink(frame));
  expect(sizeOf(bytes)).toEqual([354, 472]);
});

test('where the lines stand, the head has the height that the office asks for', async ({
  page,
}) => {
  const { own } = await withPhoto(page);
  await own.country.selectOption('FR');
  await own.document.selectOption('passport');
  const [top, chin, box] = await Promise.all([
    own.lines.nth(0).boundingBox(),
    own.lines.nth(1).boundingBox(),
    own.box.boundingBox(),
  ]);
  const millimetres = (((chin?.y ?? 0) - (top?.y ?? 0)) / (box?.height ?? 1)) * 45;
  expect(millimetres).toBeGreaterThan(32);
  expect(millimetres).toBeLessThan(36);
});

for (const locale of both) {
  test(`${locale}: a size on the page of sizes opens the tool with that document @cross`, async ({
    page,
  }) => {
    const sizes = pages.find((one) => one.id === SIZES && one.locale === locale);
    await page.goto(encodeURI(sizes?.path ?? 'missing'));
    // In both tables, and in every language: a document of the second one, too.
    await page
      .locator('a[href$="#photo=BH.id-card"], a[href$="#photo=GB.passport-online"]')
      .first()
      .click();
    await expect(page).toHaveURL(new RegExp(`${encodeURI(pathOf(MAIN, locale))}#photo=`));
    await page.waitForLoadState();
    const frame = page.frames().find((one) => one.url().startsWith(toolOrigin));
    if (frame === undefined) throw new Error('No tool');
    await chooseFiles(frame, [photo()]);
    const [country, document] = new URL(page.url()).hash.replace('#photo=', '').split('.');
    await expect(parts(frame).country).toHaveValue(country ?? '');
    await expect(parts(frame).document).toHaveValue(document ?? '');
  });
}

for (const locale of siteLocales) {
  for (const size of [
    { width: 1280, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`${locale}, ${String(size.width)}: the page of sizes is one press away, in a tab of its own`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto(encodeURI(pathOf(MAIN, locale)));
      const link = page.locator('a[data-tables]');
      await expect(link).toBeInViewport({ ratio: 1 });
      await expect(link).toHaveAttribute('rel', 'noopener');
      const { byCountry, newTab } = idPhotoWords[locale].tables;
      await expect(link).toHaveAccessibleName(`${byCountry} (${newTab})`);
      await expect(page.locator('[data-photo-tables]')).toHaveCount(0);
      const opened = page.waitForEvent('popup');
      await link.click();
      const tab = await opened;
      await expect(tab.getByRole('heading', { level: 1 })).toHaveText(idPhotoWords[locale].page.h1);
      await expect(tab.locator('[data-photo-tables] table')).toHaveCount(2);
      await expect(tab.locator('iframe')).toHaveCount(0);
      const sideways = await tab.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
    });
  }
}

for (const locale of siteLocales) {
  test(`${locale}: the page of sizes finds a country by typing, and asks nobody @cross`, async ({
    page,
    context,
  }) => {
    const sizes = pages.find((one) => one.id === SIZES && one.locale === locale);
    await page.goto(encodeURI(sizes?.path ?? 'missing'));
    const { filter } = idPhotoWords[locale].tables;
    const { found, none } = filter;
    const rows = page.locator('[data-row]:visible');
    const status = page.locator('[data-photo-filter] [role=status]');
    const all = await rows.count();
    const asked: string[] = [];
    context.on('request', (request) => asked.push(request.url()));

    const field = page.getByLabel(filter.label);
    const japan = new Intl.DisplayNames(locale, { type: 'region' }).of('JP') ?? '';
    await field.fill(japan);
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('th')).toHaveText(japan);
    await expect(status).toHaveText(found.replace('{count}', '1'));
    // The second table has no row left, so its heading goes too.
    await expect(page.locator('[data-photo-tables]:visible')).toHaveCount(1);
    await field.fill('zzz');
    await expect(rows).toHaveCount(0);
    await expect(status).toHaveText(none);

    // A link at the top leads to its row, whatever was typed.
    const jump = page.locator('[data-jump] a').last();
    const name = (await jump.textContent()) ?? '';
    await jump.click();
    await expect(rows).toHaveCount(all);
    await expect(page.locator('th:target')).toHaveText(name.trim());
    await expect(page.locator('th:target')).toBeInViewport();
    expect(asked).toEqual([]);
  });
}

test('without scripts the page of sizes has every row, and no field', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(encodeURI(pages.find((one) => one.id === SIZES)?.path ?? 'missing'));
  await expect(page.locator('input')).toHaveCount(0);
  const tables = page.locator('[data-photo-tables] table');
  await expect(tables).toHaveCount(2);
  for (const table of await tables.all()) {
    await expect(table.locator('caption')).toBeVisible();
    await expect(table.locator('thead th[scope=col]').first()).toBeVisible();
  }
  await expect(page.locator('#us')).toBeVisible();
  await expect(page.locator('#zw')).toBeVisible();
  await context.close();
});

test('the card on the home page has a line that leads to the page of sizes', async ({ page }) => {
  await page.goto('/en/');
  const card = page.locator(`[data-tool-card="${MAIN}"]`);
  await card.locator('a[data-tables]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(idPhotoWords.en.page.h1);
});

test('the countries stand in two groups, and the second one has them all', async ({ page }) => {
  const { own, words } = await withPhoto(page);
  const groups = own.country.locator('optgroup');
  await expect(groups).toHaveCount(2);
  await expect(groups.nth(0)).toHaveAttribute('label', words.searched);
  await expect(groups.nth(1)).toHaveAttribute('label', words.everyCountry);
  for (const id of ['US', 'FR', 'ZW'])
    await expect(groups.nth(1).locator(`option[value=${id}]`)).toHaveCount(1);
});

test('a document with several sizes shows them, says why, and makes the chosen one', async ({
  page,
}) => {
  const { frame, own, ui, words } = await withPhoto(page);
  await expect(own.alternates).toHaveCount(0);
  await own.country.selectOption('CM');
  await expect(own.document.locator('option')).toHaveCount(1);
  await expect(own.alternates).toContainText(words.alternates);
  await expect(own.alternates.locator('input')).toHaveCount(4);
  await press(own.alternates.locator('label').last());
  await press(ui.start);
  expect(sizeOf((await result(page, resultLink(frame))).bytes)).toEqual([600, 600]);
});

for (const locale of siteLocales) {
  test(`${locale}: every document is shown whole at 1280`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const { own } = await withPhoto(page, MAIN, locale);
    // The box is as wide for every country, so every name of the list has to fit into it.
    const names = photoChoices(locale).countries.flatMap(({ documents }) =>
      documents.map(({ name }) => name),
    );
    const cut = await own.document.evaluate(
      (select, texts) => {
        const style = getComputedStyle(select);
        const context = document.createElement('canvas').getContext('2d');
        if (context === null) throw new Error('No canvas');
        context.font = style.font;
        // Room for the arrow of the browser, which stands inside.
        const arrow = 20;
        const room =
          select.clientWidth -
          parseFloat(style.paddingInlineStart) -
          parseFloat(style.paddingInlineEnd) -
          arrow;
        return texts
          .map((text) => ({ text, over: Math.ceil(context.measureText(text).width - room) }))
          .filter(({ over }) => over > 0);
      },
      [...new Set(names)],
    );
    expect(cut).toEqual([]);
  });
}

test('an address with anything else in it changes nothing', async ({ page }) => {
  for (const asked of ['US.nothing', 'XX.visa', 'US.visa.more', '<b>.visa']) {
    await page.goto('about:blank');
    await page.goto(`${encodeURI(pathOf(MAIN))}#photo=${asked}`);
    const frame = page.frames().find((one) => one.url().startsWith(toolOrigin));
    if (frame === undefined) throw new Error('No tool');
    await chooseFiles(frame, [photo()]);
    await expect(parts(frame).country, asked).toHaveValue('US');
    await expect(parts(frame).document, asked).toHaveValue('passport');
  }
});

test('the numbers of a form: exact pixels, and a file between two limits', async ({ page }) => {
  const { frame, own, ui, words } = await withPhoto(page, FORM);
  await press(frame.locator('.chips label', { hasText: words.unitPixels }));
  await own.field(words.width).fill('300');
  await own.field(words.height).fill('400');
  await own.field(words.least).fill('4');
  await own.field(words.most).fill('8');
  await press(ui.start);
  const { bytes } = await result(page, resultLink(frame));
  expect(sizeOf(bytes)).toEqual([300, 400]);
  expect(bytes.length).toBeGreaterThanOrEqual(4000);
  expect(bytes.length).toBeLessThanOrEqual(8000);
  await expect(own.limits).toHaveAttribute('data-photo-limits', 'met');
  // Pixels are on no paper, so there is no sheet.
  await expect(own.sheet).toHaveCount(0);
});

test('a lower limit that these pixels cannot reach is named, with the size reached', async ({
  page,
}) => {
  const { frame, own, ui, words } = await withPhoto(page, FORM);
  await own.field(words.least).fill('900');
  await press(ui.start);
  await expect(own.limits).toHaveAttribute('data-photo-limits', 'missed', WORK);
  await expect(own.limits).toContainText('413\u00A0×\u00A0531');
  expect(sizeOf((await result(page, resultLink(frame))).bytes)).toEqual([413, 531]);
});

test('a signature has no lines, and any shape where no form asks for one', async ({ page }) => {
  const { frame, own, ui, words } = await withPhoto(page);
  await press(own.more);
  await press(own.field(words.signature));
  await expect(own.lines).toHaveCount(0);
  await own.box.focus();
  for (let time = 0; time < 4; time++) await page.keyboard.press('Shift+ArrowUp');
  await press(ui.start);
  const [width = 0, height = 0] = sizeOf((await result(page, resultLink(frame))).bytes);
  expect(height).toBeGreaterThan(0);
  expect(width).not.toBe(height);
  await expect(own.sheet).toHaveCount(0);
});

/** How many pixels a photo takes in a row or a column of a sheet, between its two cut lines. */
function placed(bytes: Buffer, alongWidth: boolean) {
  const pixels = decoded(bytes);
  const samples = pixels.getStride() / pixels.getWidth();
  const all = pixels.getPixels();
  const length = alongWidth ? pixels.getWidth() : pixels.getHeight();
  const across = Math.round((alongWidth ? pixels.getHeight() : pixels.getWidth()) * 0.2);
  /** The fields of the photo are bright in some colours and dark in others. Paper and lines are not. */
  const isPhoto = (at: number) => {
    const [x, y] = alongWidth ? [at, across] : [across, at];
    const from = y * pixels.getStride() + x * samples;
    const colours = [...all.slice(from, from + 3)];
    return Math.max(...colours) - Math.min(...colours) > 40;
  };
  const runs: number[] = [];
  let run = 0;
  for (let at = 0; at <= length; at++) {
    if (at < length && isPhoto(at)) run++;
    else {
      if (run > 20) runs.push(run);
      run = 0;
    }
  }
  return runs;
}

test('on the sheet every photo has the millimetres that were chosen', async ({ page }) => {
  const { frame, own, ui } = await withPhoto(page);
  // A country that prints on 10 x 15 cm.
  await own.country.selectOption('FR');
  await press(frame.locator('.photo-sizes label', { hasText: '35\u00A0×\u00A045' }));
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  await press(own.sheet);
  const { bytes } = await result(page, own.sheetLink);
  expect(sizeOf(bytes)).toEqual([1772, 1181]);
  expect(dpiOf(bytes)).toEqual([1, 300, 300]);
  const millimetres = (run: number) => (run / 300) * 25.4;
  const [across, down] = [placed(bytes, true), placed(bytes, false)];
  expect([across.length, down.length]).toEqual([4, 2]);
  // A fifth of a millimetre for the soft edge of a JPG.
  for (const run of across) expect(Math.abs(millimetres(run) - 35)).toBeLessThan(0.2);
  for (const run of down) expect(Math.abs(millimetres(run) - 45)).toBeLessThan(0.2);

  await press(frame.locator('.chips label', { hasText: 'PDF' }));
  const pdf = await result(page, frame.locator('[data-sheet=ready][download$=".pdf"]'));
  expect(pdf.name).toBe('me-cropped-sheet.pdf');
  expect(pdf.bytes.subarray(0, 5).toString()).toBe('%PDF-');
});

test('from the country to the result with the keyboard alone, from right to left @cross', async ({
  page,
}) => {
  const { frame, own } = await withPhoto(page, MAIN, 'ar');
  await own.country.focus();
  await own.country.selectOption('AE');
  await own.box.focus();
  const before = await own.box.boundingBox();
  await page.keyboard.press('Shift+ArrowUp');
  for (let time = 0; time < 3; time++) await page.keyboard.press('ArrowLeft');
  const after = await own.box.boundingBox();
  expect(after?.x).toBeLessThan((before?.x ?? 0) + (before?.width ?? 0));
  await frame.locator('[data-action=start]').focus();
  await page.keyboard.press('Enter');
  const { bytes } = await result(page, resultLink(frame));
  expect(sizeOf(bytes)).toEqual([413, 531]);
});

test('the result goes on to a smaller file and to another format', async ({ page }) => {
  const { frame, ui, own } = await withPhoto(page);
  await press(ui.start);
  await expect(own.made).toContainText('600\u00A0×\u00A0600', WORK);
  for (const next of ['resize-image', 'convert-image'])
    await expect(frame.locator(`[data-next="${next}"]`)).toBeVisible();
});

/** The owner's rule for a first visit: one decision, a photo and one press. */
for (const locale of siteLocales) {
  for (const size of [
    { width: 1280, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`first visit, ${locale}, ${String(size.width)}: a photo and one press`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, own, ui } = await withPhoto(page, MAIN, locale);
      const [first] = photoChoices(locale).countries;
      await expect(own.country).toHaveValue(first?.id ?? '');
      await expect(own.document).toHaveValue(first?.documents[0]?.id ?? '');
      for (const needed of [own.country, own.document, own.box, ui.start])
        await expect(needed).toBeInViewport({ ratio: 1 });
      await expect(frame.locator('details[data-fold=more]')).not.toHaveAttribute('open');
      await expect(own.sheet).toHaveCount(0);
      const nested = await frame.evaluate(() =>
        [...document.querySelectorAll('.workspace-side, .workspace-side *')]
          .filter((box) => /auto|scroll/.test(getComputedStyle(box).overflowY))
          .filter((box) => box.scrollHeight > box.clientHeight + 1)
          .map((box) => box.className),
      );
      expect(nested).toEqual([]);
      await press(ui.start);
      await expect(own.made).toBeVisible(WORK);
      await expect(resultLink(frame)).toBeInViewport({ ratio: 1 });
    });
  }
}
