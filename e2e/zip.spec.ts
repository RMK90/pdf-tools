import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test, type Download, type Frame, type Page } from '@playwright/test';
import {
  createSays,
  createTranslator,
  isolate,
  locales,
  toolContent,
  type Locale,
} from '@pdf-tools/i18n';
import { decodeName } from '@pdf-tools/pdf-core/zip/names';
import { readZip, takeOut } from '@pdf-tools/pdf-core/zip/read';
import { unzipSync } from 'fflate';
import * as mupdf from 'mupdf';
import { HIDDEN, manyHiddenPdf, signedPdf } from '../fixtures/hidden.ts';
import { heicStub, photoJpeg } from '../fixtures/pictures.ts';
import { photograph, scan } from '../fixtures/quality.ts';
import { chooseFiles, download, openTool, pdfFile, press, resultLink } from './frame.ts';
import { MOST_GAP, widestGap } from './gaps.ts';
import { expectNoNetwork } from './no-network.ts';
import { picture } from './picture-ui.ts';
import { pages, toolLocales } from './site.ts';

/** Any files into one ZIP, see docs/tools/zip.md. */
const WORK = { timeout: 60_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const PASSWORD = 'Open Sesame 7!';

const file = (name: string, bytes: Uint8Array | string, mimeType = '') =>
  picture(name, typeof bytes === 'string' ? Buffer.from(bytes) : bytes, mimeType);
const notes = file('ملاحظات.txt', 'one\ntwo\n'.repeat(500), 'text/plain');
const photo = file('photo.jpg', photoJpeg({ place: 'SECRET-PLACE' }), 'image/jpeg');
const everyday = () => [pdfFile('report.pdf', 3), photo, notes, file('data.qqq', 'no known kind')];

/** A photograph as a camera writes it, of about "bytes". */
function cameraJpeg(width: number, height: number): Uint8Array {
  const { pixels } = photograph(width, height);
  const all = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, width, height], false);
  all.getPixels().set(pixels.filter((_, at) => at % 4 !== 3));
  return all.asJPEG(97, false);
}

function controls(frame: Frame, locale: Locale) {
  const labels = toolContent['zip']?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  const t = createTranslator(locale);
  const option = (name: string) => labels.options[name];
  return {
    t,
    labels,
    says: createSays(locale, labels.says),
    start: frame.locator('[data-action=start]'),
    done: frame.getByRole('heading', { name: labels.done }),
    kind: (value: string) =>
      frame.locator('label', { has: frame.locator(`input[type=radio][value=${value}]`) }),
    first: frame.getByLabel(t('newPassword.label'), { exact: true }),
    again: frame.getByLabel(t('newPassword.again'), { exact: true }),
    more: frame.locator('summary', { hasText: t('options.more') }),
    email: frame.getByRole('group', { name: option('email')?.label ?? '', exact: true }),
    megabytes: frame.getByLabel(option('megabytes')?.label ?? '', { exact: true }),
    thin: frame.getByRole('checkbox', { name: option('thinScans')?.label ?? '', exact: true }),
    hideNames: frame.getByRole('checkbox', { name: option('hideNames')?.label ?? '', exact: true }),
    clean: frame.getByRole('checkbox', { name: option('clean')?.label ?? '', exact: true }),
    report: frame.locator('.zip-report'),
  };
}

/** Its page in every language of the site: its words are longer in some of them. */
const own = pages.filter(({ id, variant }) => id === 'zip' && !variant);

const open = async (page: Page, locale: Locale = 'en') => {
  const path = own.find((one) => one.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
};

/** What is in it, by a reader that the tool does not have. */
const inside = (zip: Uint8Array) => unzipSync(new Uint8Array(zip));

async function insideLocked(zip: Uint8Array, password: string) {
  const blob = new Blob([new Uint8Array(zip)]);
  const entries = await readZip(blob);
  return Promise.all(
    entries.map(async (entry) => ({
      name: decodeName(entry.name, 'utf-8'),
      kind: entry.locked?.kind,
      size: (await takeOut(blob, entry, { password, limit: 1e8 })).size,
    })),
  );
}

for (const locale of toolLocales) {
  test(`${locale}: any files become one ZIP, without any network activity @cross`, async ({
    page,
  }) => {
    const files = everyday();
    let frame = page.mainFrame();
    let ui = controls(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
        await chooseFiles(frame, files);
        await expect(ui.start).toBeEnabled(WORK);
      },
      async operate() {
        await press(ui.start);
        await expect(ui.done).toBeFocused(WORK);
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    await expect(resultLink(frame)).toHaveAttribute('download', 'files.zip');
    const out = inside(await download(page, frame));
    expect(Object.keys(out)).toEqual(files.map(({ name }) => name));
    for (const { name, buffer } of files) expect(Buffer.from(out[name] ?? [])).toEqual(buffer);
  });
}

for (const { locale } of own) {
  for (const size of [WIDE, PHONE]) {
    test(`first visit, ${locale}, ${String(size.width)}: files, one button, a ZIP`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      const check = async () => {
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
        const sideways = await frame.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(sideways).toBe(0);
      };
      await chooseFiles(frame, everyday());
      await expect(ui.start).toBeEnabled(WORK);
      await expect(ui.start).toBeInViewport();
      // One decision is in view, and it is made. The rest is folded away.
      await expect(ui.kind('none')).toBeVisible();
      await expect(ui.kind('none').locator('input')).toBeChecked();
      await expect(ui.email).toBeHidden();
      await expect(ui.first).toBeHidden();
      await check();
      await press(ui.start);
      await expect(ui.done).toBeFocused(WORK);
      await expect(ui.report).toContainText(ui.says('opens-none'));
      await expect(resultLink(frame)).toBeInViewport();
      expect(await widestGap(frame, '.zip-report')).toBeLessThan(MOST_GAP);
      await check();
    });
  }
}

for (const locale of toolLocales) {
  test(`${locale}: each kind of password says where it opens, before and after @cross`, async ({
    page,
  }) => {
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [notes]);
    for (const kind of ['strong', 'weak'] as const) {
      await press(ui.kind(kind));
      const hint = ui.labels.options['password']?.hints?.[kind] ?? '';
      await expect(frame.getByText(hint)).toBeVisible();
      await ui.first.fill(PASSWORD);
      await ui.again.fill(PASSWORD);
      await press(ui.start);
      await expect(ui.done).toBeFocused(WORK);
      await expect(ui.report).toContainText(ui.says(`opens-${kind}`));
      const zip = await download(page, frame);
      expect(await insideLocked(zip, PASSWORD)).toEqual([
        { name: notes.name, kind, size: notes.buffer.length },
      ]);
      await expect(insideLocked(zip, 'open sesame 7!')).rejects.toThrow();
      expect(await frame.evaluate(() => document.documentElement.outerHTML)).not.toContain(
        PASSWORD,
      );
      await press(frame.getByRole('button', { name: ui.t('result.change') }));
      await expect(ui.first).toHaveValue('');
    }
  });
}

test('a password that other programs could not type again is refused @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [notes]);
  await press(ui.kind('strong'));
  await press(ui.start);
  await expect(frame.getByText(ui.t('newPassword.empty'))).toBeVisible();
  for (const [first, again, problem] of [
    ['كلمة', 'كلمة', ui.says('letters')],
    ['Käse', 'Käse', ui.says('letters')],
    ['one', 'two', ui.t('newPassword.different')],
  ] as const) {
    await ui.first.fill(first);
    await ui.again.fill(again);
    await press(ui.start);
    await expect(frame.getByText(problem)).toBeVisible();
    await expect(ui.start).toBeVisible();
  }
});

test('fits in an email, and says what was made smaller @cross', async ({ page }) => {
  test.slow();
  const { frame, ui } = await open(page);
  const big = file('camera.jpg', cameraJpeg(2000, 1500), 'image/jpeg');
  expect(big.buffer.length).toBeGreaterThan(900_000);
  await chooseFiles(frame, [big, notes]);
  await press(ui.more);
  await press(ui.kind('other'));
  await ui.megabytes.fill('1');
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  await expect(frame.locator('[data-fits=true]')).toHaveText(
    ui.says('fits', { limit: isolate('1 MB') }),
  );
  const smaller = frame.locator('[data-names=smaller]');
  await expect(smaller).toContainText('camera.jpg');
  await expect(smaller).toContainText('smaller');
  const zip = await download(page, frame);
  // Mail writes three bytes as four letters, with an end of line after every 76.
  expect(Math.ceil(zip.length / 3) * 4 * (78 / 76)).toBeLessThan(1_000_000);
  const out = inside(zip);
  expect(Buffer.from(out[notes.name] ?? [])).toEqual(notes.buffer);
  expect(out['camera.jpg']?.length).toBeLessThan(big.buffer.length);
  expect([...(out['camera.jpg']?.slice(0, 2) ?? [])]).toEqual([0xff, 0xd8]);
});

/** What no ZIP makes smaller, and no tool. */
function film(name: string, size: number) {
  let seed = 7 + size;
  return file(
    name,
    Uint8Array.from({ length: size }, () => (seed = (seed * 48271) % 2147483647) & 255),
  );
}

/** A page of A4 from a scanner, 200 pixels to the inch: 1.9 MB, 0.5 MB at 120 and 0.1 MB at 72. */
let scanned: Uint8Array | undefined;
function scanPdf(name: string) {
  scanned ??= (() => {
    const { pixels, width, height } = scan(1654, 2339);
    const all = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, width, height], false);
    all.getPixels().set(pixels.filter((_, at) => at % 4 !== 3));
    const pdf = new mupdf.PDFDocument();
    const resources = pdf.addObject(pdf.newDictionary());
    resources.put('XObject', pdf.newDictionary());
    resources.get('XObject').put('Im', pdf.addImage(new mupdf.Image(all.asJPEG(90, false))));
    const contents = 'q 595 0 0 842 0 0 cm /Im Do Q';
    pdf.insertPage(-1, pdf.addPage([0, 0, 595, 842], 0, resources, contents));
    return new Uint8Array(pdf.saveToBuffer('').asUint8Array());
  })();
  return file(name, scanned, 'application/pdf');
}
/** How many pixels its one page is wide. At 120 to the inch these are 992. */
const pixelsAcross = (pdf: Uint8Array | undefined) => {
  let width = 0;
  mupdf.Document.openDocument(pdf ?? new Uint8Array(), 'application/pdf')
    .loadPage(0)
    .toStructuredText('preserve-images')
    .walk({ onImageBlock: (_box, _matrix, image) => (width = image.getWidth()) });
  return width;
};

/** An email of so many MB, and what a ZIP can have in it. */
async function forEmail(ui: ReturnType<typeof controls>, megabytes: number): Promise<number> {
  await press(ui.more);
  await press(ui.kind('other'));
  await ui.megabytes.fill(String(megabytes));
  return Math.floor((megabytes * 1_000_000) / 1.37);
}

/** Every ZIP of several, by its name. */
async function downloadAll(page: Page, frame: Frame): Promise<[string, Buffer][]> {
  const count = await frame.locator('[data-made] a[download]').count();
  const events: Download[] = [];
  page.on('download', (event) => events.push(event));
  await press(frame.locator('[data-save-all]'));
  await expect.poll(() => events.length, WORK).toBe(count);
  return Promise.all(
    events.map(async (one) => [one.suggestedFilename(), readFileSync(await one.path())] as const),
  ).then((all) => all.map(([name, bytes]) => [name, bytes]));
}

const several = (frame: Frame) => frame.locator('[data-send=several]');

for (const { locale } of own) {
  for (const size of [WIDE, PHONE]) {
    test(`first visit, ${locale}, ${String(size.width)}: too much for one email, so three ZIPs`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      const check = async () => {
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
        const sideways = await frame.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(sideways).toBe(0);
      };
      const films = [1, 2, 3].map((at) => film(`part ${String(at)}.bin`, 500_000 + at));
      await chooseFiles(frame, [...films, notes, film('long.bin', 900_000)]);
      const room = await forEmail(ui, 1);
      await press(ui.start);
      await expect(frame.getByRole('heading', { name: ui.says('sizeTitle') })).toBeFocused(WORK);
      // Nothing is made, and what no number of ZIPs helps is named.
      await expect(resultLink(frame)).toHaveCount(0);
      await expect(frame.locator('[data-names=too-large]')).toContainText('long.bin');
      await expect(several(frame)).toHaveText(ui.says('sendSeveral', { count: 3 }));
      await expect(several(frame)).toBeInViewport();
      await check();
      await press(several(frame));
      const done = frame.getByRole('heading', { name: ui.says('severalDone', { count: 3 }) });
      await expect(done).toBeFocused(WORK);
      await expect(frame.locator('[data-save-all]')).toBeInViewport();
      await expect(frame.locator('[data-names=too-large]')).toContainText('long.bin');
      expect(await widestGap(frame, '.zip-report')).toBeLessThan(MOST_GAP);
      await check();
      const zips = await downloadAll(page, frame);
      // WebKit on Linux writes a space in the name of a download as "_".
      expect(zips.map(([name]) => name.replaceAll('_', ' ')).toSorted()).toEqual(
        ['1', '2', '3'].map((number) => ui.says('oneOf', { number, total: '3' })),
      );
      for (const [, zip] of zips) expect(zip.length).toBeLessThanOrEqual(room);
      const out = Object.assign({}, ...zips.map(([, zip]) => inside(zip))) as Record<
        string,
        Uint8Array
      >;
      expect(Object.keys(out).toSorted()).toEqual(
        [...films, notes].map(({ name }) => name).toSorted(),
      );
      for (const { name, buffer } of films) expect(Buffer.from(out[name] ?? [])).toEqual(buffer);
    });
  }
}

test('says that a single file cannot fit, and still gives the ZIP', async ({ page }) => {
  const { frame, ui } = await open(page);
  const long = film('film.bin', 1_500_000);
  await chooseFiles(frame, [long]);
  await forEmail(ui, 1);
  await press(ui.start);
  await expect(frame.locator('[data-names=too-large]')).toContainText(isolate('1.5 MB'), WORK);
  await expect(several(frame)).toHaveCount(0);
  await press(frame.locator('[data-send=one]'));
  await expect(ui.done).toBeFocused(WORK);
  await expect(frame.locator('[data-fits=false]')).toContainText(isolate('1.5 MB'));
  await expect(ui.report).toContainText(ui.says('noneSmaller'));
  expect(inside(await download(page, frame))['film.bin']?.length).toBe(long.buffer.length);
});

test.describe('scans for an email', () => {
  const scans = (count: number) =>
    Array.from({ length: count }, (_, at) => scanPdf(`scan ${String(at + 1)}.pdf`));

  test('that fit get smaller together, and keep 120 pixels per inch', async ({ page }) => {
    test.slow();
    const { frame, ui } = await open(page);
    await chooseFiles(frame, scans(2));
    const room = await forEmail(ui, 1.5);
    await press(ui.start);
    await expect(ui.done).toBeFocused(WORK);
    await expect(frame.locator('[data-names=smaller] li')).toHaveCount(2);
    await expect(ui.report).not.toContainText('pixels');
    const zip = await download(page, frame);
    expect(zip.length).toBeLessThanOrEqual(room);
    for (const pdf of Object.values(inside(zip))) expect(pixelsAcross(pdf)).toBe(992);
  });

  test('that do not fit stay as they are until several ZIPs are asked for @cross', async ({
    page,
  }) => {
    test.slow();
    const { frame, ui } = await open(page);
    await chooseFiles(frame, [...scans(3), notes]);
    const room = await forEmail(ui, 1);
    await press(ui.start);
    await expect(frame.locator('[data-names=shrinks] li')).toHaveCount(3, WORK);
    await expect(frame.getByText(ui.says('scansKept'))).toBeVisible();
    await press(several(frame));
    await expect(frame.locator('[data-made] li a')).toHaveCount(3, WORK);
    const zips = await downloadAll(page, frame);
    const out = zips.flatMap(([, zip]) => Object.entries(inside(zip)));
    // The note goes with a scan, and each scan is as good as its email allows.
    expect(out.map(([name]) => name).toSorted()).toEqual(
      ['scan 1.pdf', 'scan 2.pdf', 'scan 3.pdf', notes.name].toSorted(),
    );
    for (const [, zip] of zips) expect(zip.length).toBeLessThanOrEqual(room);
    for (const [name, bytes] of out)
      if (name !== notes.name) expect(pixelsAcross(bytes)).toBeGreaterThanOrEqual(992);
  });

  test('get fewer pixels only when that is ticked, and the result says so', async ({ page }) => {
    test.slow();
    const { frame, ui } = await open(page);
    await chooseFiles(frame, scans(5));
    const room = await forEmail(ui, 1);
    await press(ui.thin);
    await press(ui.start);
    await expect(ui.done).toBeFocused(WORK);
    const rows = frame.locator('[data-fold=smaller]');
    await press(rows.locator('summary'));
    await expect(rows.locator('li').first()).toContainText(/scans now have \d+ pixels per inch/);
    const zip = await download(page, frame);
    expect(zip.length).toBeLessThanOrEqual(room);
    for (const pdf of Object.values(inside(zip))) expect(pixelsAcross(pdf)).toBeLessThan(992);
  });
});

test.describe('with the names hidden', () => {
  for (const locale of ['en', 'ar'] as const)
    for (const kind of ['strong', 'weak'] as const)
      test(`${locale}, ${kind}: one name shows, and unzip opens both ZIPs @cross`, async ({
        page,
      }) => {
        const { frame, ui } = await open(page, locale);
        await chooseFiles(frame, [pdfFile('divorce.pdf', 1), notes]);
        await expect(ui.hideNames).toHaveCount(0);
        await press(ui.kind(kind));
        await press(ui.hideNames);
        await ui.first.fill(PASSWORD);
        await ui.again.fill(PASSWORD);
        await press(ui.start);
        await expect(ui.done).toBeFocused(WORK);
        await expect(ui.report).toContainText(ui.says('twoSteps'));
        const zip = await download(page, frame);
        expect(zip.toString('latin1')).not.toContain('divorce');
        expect(await insideLocked(zip, PASSWORD)).toMatchObject([{ name: 'inside.zip', kind }]);

        const labels = toolContent['unzip']?.labels[locale];
        const says = createSays(locale, labels?.says);
        const path = pages.find((one) => one.id === 'unzip' && one.locale === locale)?.path;
        const other = await openTool(page, path);
        const takeOut = async (bytes: Uint8Array) => {
          await other
            .locator('input[type=file]')
            .first()
            .setInputFiles([file('got.zip', bytes, 'application/zip')]);
          await expect(other.locator('[data-entry]').first()).toBeVisible();
        };
        await takeOut(zip);
        await expect(other.locator('[data-entry] .zip-name')).toHaveText(['inside.zip']);
        await expect(other.locator('[data-entry]')).toContainText(says('isZip'));
        await other.getByLabel(says('password'), { exact: true }).fill(PASSWORD);
        await press(other.locator('[data-action=start]'));
        await expect(other.locator('.zip-taken a')).toHaveText(['inside.zip'], WORK);
        await expect(other.locator('.zip-taken')).toContainText(says('isZip'));
        const inner = await download(page, other);
        await press(other.getByRole('button', { name: ui.t('result.restart') }));
        await takeOut(inner);
        await expect(other.locator('[data-entry] .zip-name')).toHaveText([
          'divorce.pdf',
          notes.name,
        ]);
        await expect(other.getByLabel(says('password'), { exact: true })).toHaveCount(0);
      });

  test('a single file does not name the ZIP, and without a password there is no such choice', async ({
    page,
  }) => {
    const { frame, ui } = await open(page);
    await chooseFiles(frame, [pdfFile('divorce.pdf', 1)]);
    await press(ui.kind('strong'));
    await press(ui.hideNames);
    await ui.first.fill(PASSWORD);
    await ui.again.fill(PASSWORD);
    await press(ui.start);
    await expect(ui.done).toBeFocused(WORK);
    await expect(resultLink(frame)).toHaveAttribute('download', 'files.zip');
    // Ticked before, and then the password is left out: the ZIP is an ordinary one.
    await press(frame.getByRole('button', { name: ui.t('result.change') }));
    await press(ui.kind('none'));
    await expect(ui.hideNames).toHaveCount(0);
    await press(ui.start);
    await expect(ui.done).toBeFocused(WORK);
    expect(Object.keys(inside(await download(page, frame)))).toEqual(['divorce.pdf']);
  });

  test('several ZIPs are all locked and hidden, and hold no hidden data @cross', async ({
    page,
  }) => {
    test.slow();
    const { frame, ui } = await open(page);
    const signed = file('signed.pdf', signedPdf(), 'application/pdf');
    const films = [film('one.bin', 600_000), film('two.bin', 600_000)];
    await chooseFiles(frame, [films[0] ?? photo, photo, signed, films[1] ?? photo]);
    await press(ui.kind('strong'));
    await press(ui.hideNames);
    await ui.first.fill(PASSWORD);
    await ui.again.fill(PASSWORD);
    const room = await forEmail(ui, 1);
    await press(ui.clean);
    await press(ui.start);
    // Two questions, one after the other. The password holds through both.
    await press(frame.locator('[data-left=leave-out]'));
    await expect(several(frame)).toHaveText(ui.says('sendSeveral', { count: 2 }), WORK);
    await press(several(frame));
    await expect(frame.locator('[data-made] li a')).toHaveCount(2, WORK);
    await expect(ui.report).toContainText(ui.says('twoSteps'));
    await expect(frame.locator('[data-names=left-out]')).toContainText('signed.pdf');
    const names: string[] = [];
    for (const [, zip] of await downloadAll(page, frame)) {
      expect(zip.length).toBeLessThanOrEqual(room);
      const blob = new Blob([new Uint8Array(zip)]);
      const [entry, ...others] = await readZip(blob);
      if (entry === undefined) throw new Error('The ZIP is empty');
      expect(others).toEqual([]);
      expect(entry.locked?.kind).toBe('strong');
      expect(decodeName(entry.name, 'utf-8')).toMatch(/^inside [12]\.zip$/);
      const inner = await takeOut(blob, entry, { password: PASSWORD, limit: 1e8 });
      const out = inside(new Uint8Array(await inner.arrayBuffer()));
      names.push(...Object.keys(out));
      for (const bytes of Object.values(out))
        expect(Buffer.from(bytes).includes('SECRET-PLACE')).toBe(false);
    }
    expect(names.toSorted()).toEqual(['one.bin', 'photo.jpg', 'two.bin']);
  });
});

test.describe('without hidden data', () => {
  const offer = file('offer.pdf', manyHiddenPdf(), 'application/pdf');
  const texts = (out: Record<string, Uint8Array>) =>
    Object.values(out).map((bytes) => {
      const text = Buffer.from(bytes).toString('latin1');
      return text.includes(HIDDEN) || text.includes('SECRET-PLACE');
    });

  test('it is taken out of PDFs and photos, and others are named as not looked at @cross', async ({
    page,
  }) => {
    test.slow();
    const { frame, ui } = await open(page);
    await chooseFiles(frame, [offer, photo, notes]);
    await press(ui.more);
    await press(ui.clean);
    await press(ui.start);
    await expect(ui.done).toBeFocused(WORK);
    await expect(frame.locator('[data-cleaned]')).toHaveText(ui.says('cleaned', { count: 2 }));
    await expect(frame.locator('[data-others]')).toHaveText(ui.says('others', { count: 1 }));
    const out = inside(await download(page, frame));
    expect(Object.keys(out)).toEqual(['offer.pdf', 'photo.jpg', notes.name]);
    expect(texts(out)).toEqual([false, false, false]);
  });

  for (const left of ['as-is', 'leave-out'] as const) {
    test(`what cannot be done is named, and nothing is packed before the choice: ${left}`, async ({
      page,
    }) => {
      const { frame, ui } = await open(page);
      const [signed, heic] = [
        file('signed.pdf', signedPdf(), 'application/pdf'),
        file('phone.heic', heicStub(), 'image/heic'),
      ];
      await chooseFiles(frame, [signed, photo, heic]);
      await press(ui.kind('weak'));
      await ui.first.fill(PASSWORD);
      await ui.again.fill(PASSWORD);
      await press(ui.more);
      await press(ui.clean);
      await press(ui.start);
      await expect(frame.getByRole('heading', { name: ui.says('leftTitle') })).toBeFocused(WORK);
      const rows = frame.locator('[data-answer=archive] li');
      await expect(rows).toHaveText([
        `signed.pdf${ui.says('why-signed')}`,
        `phone.heic${ui.says('why-kind')}`,
      ]);
      await expect(resultLink(frame)).toHaveCount(0);
      await press(frame.locator(`[data-left=${left}]`));
      await expect(ui.done).toBeFocused(WORK);
      const list = frame.locator(`[data-names=${left === 'as-is' ? 'as-they-were' : 'left-out'}]`);
      await expect(list).toContainText('signed.pdf');
      await expect(list).toContainText('phone.heic');
      // The password was entered before the choice, and holds.
      const out = await insideLocked(await download(page, frame), PASSWORD);
      expect(out.map(({ name, kind }) => [name, kind])).toEqual(
        (left === 'as-is' ? ['signed.pdf', 'photo.jpg', 'phone.heic'] : ['photo.jpg']).map(
          (name) => [name, 'weak'],
        ),
      );
    });
  }
});

test('equal names are both kept', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [file('a.txt', 'one'), file('a.txt', 'two')]);
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  const out = inside(await download(page, frame));
  expect(Object.entries(out).map(([name, of]) => [name, Buffer.from(of).toString()])).toEqual([
    ['a.txt', 'one'],
    ['a (2).txt', 'two'],
  ]);
});

test('one file gives the ZIP its name', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [pdfFile('report.pdf', 2)]);
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  await expect(resultLink(frame)).toHaveAttribute('download', 'report.zip');
});

test('works with the keyboard alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [notes, photo]);
  await ui.kind('none').locator('input').focus();
  await page.keyboard.press('ArrowRight');
  await expect(ui.kind('strong').locator('input')).toBeChecked();
  await ui.first.focus();
  await page.keyboard.type(PASSWORD);
  await ui.again.focus();
  await page.keyboard.type(PASSWORD);
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(ui.done).toBeFocused(WORK);
});

test('a thousand files are taken, and the list scrolls beside the button @cross', async ({
  page,
}) => {
  // Playwright's WebKit on Windows is slow with so many files, and its time varies much from run to run.
  test.slow();
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  const many = Array.from({ length: 1000 }, (_, at) => file(`${String(at)}.txt`, 'x'));
  await chooseFiles(frame, many);
  await expect(ui.start).toBeEnabled(WORK);
  await expect(ui.start).toBeInViewport();
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  expect(Object.keys(inside(await download(page, frame)))).toHaveLength(1000);
});
