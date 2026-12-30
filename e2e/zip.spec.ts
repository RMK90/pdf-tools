import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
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
import { photograph } from '../fixtures/quality.ts';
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

test('says when it cannot fit, and still gives the ZIP', async ({ page }) => {
  const { frame, ui } = await open(page);
  let seed = 7;
  const noise = Uint8Array.from(
    { length: 1_500_000 },
    () => (seed = (seed * 48271) % 2147483647) & 255,
  );
  await chooseFiles(frame, [file('film.bin', noise)]);
  await press(ui.more);
  await press(ui.kind('other'));
  await ui.megabytes.fill('1');
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  await expect(frame.locator('[data-fits=false]')).toContainText(isolate('1.5 MB'));
  await expect(ui.report).toContainText(ui.says('nothingToShrink'));
  expect(inside(await download(page, frame))['film.bin']?.length).toBe(noise.length);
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
