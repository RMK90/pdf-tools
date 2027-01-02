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
import { writeZip } from '@pdf-tools/pdf-core/zip/write';
import { everydayZip, hostileZip, lockedZip, makeZip, oldArabicName } from '../fixtures/zips.ts';
import { chooseFiles, download, openTool, press, resultLink, toolPages } from './frame.ts';
import { MOST_GAP, widestGap } from './gaps.ts';
import { expectNoNetwork } from './no-network.ts';
import { picture } from './picture-ui.ts';

/** What is in a ZIP, and out of it what is needed, see docs/tools/unzip.md. */
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
/** It is written in some languages alone. */
const written = toolPages.filter(({ id }) => id === 'unzip').map(({ locale }) => locale);

const zipFile = (bytes: Uint8Array, name = 'project.zip') =>
  picture(name, bytes, 'application/zip');

function controls(frame: Frame, locale: Locale) {
  const labels = toolContent['unzip']?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  const says = createSays(locale, labels.says);
  return {
    t: createTranslator(locale),
    says,
    start: frame.locator('[data-action=start]'),
    done: frame.getByRole('heading', { name: labels.done }),
    rows: frame.locator('[data-entry]'),
    names: frame.locator('[data-entry] .zip-name'),
    all: frame.locator('[data-all]'),
    password: frame.getByLabel(says('password'), { exact: true }),
    letters: frame.getByLabel(says('nameLetters'), { exact: true }),
    taken: frame.locator('.zip-taken a'),
    saveAll: frame.locator('[data-save-all]'),
  };
}

const open = async (page: Page, locale: Locale = 'en') => {
  const path = toolPages.find(({ id, locale: own }) => id === 'unzip' && own === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
};

/** Presses the button for all of them and waits until each one has been saved. */
async function saveAll(page: Page, ui: ReturnType<typeof controls>, count: number) {
  const saved: Download[] = [];
  page.on('download', (one) => saved.push(one));
  await press(ui.saveAll);
  await expect.poll(() => saved.length, WORK).toBe(count);
  return Promise.all(
    saved.map(async (one) => [one.suggestedFilename(), readFileSync(await one.path(), 'utf8')]),
  );
}

for (const locale of written) {
  const isArabic = locale === 'ar';

  test(`${locale}: shows what is in it and takes it out, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale);
    await expectNoNetwork(page, {
      withoutEngine: true,
      async load() {
        ({ frame, ui } = await open(page, locale));
        await chooseFiles(frame, [zipFile(everydayZip(isArabic))]);
        await expect(ui.rows).toHaveCount(3);
      },
      async operate() {
        await press(ui.start);
        await expect(ui.done).toBeFocused(WORK);
        const names = isArabic
          ? ['خطاب.txt', 'أسعار 2026.csv', 'start.exe']
          : ['letter.txt', 'prices 2026.csv', 'start.exe'];
        const offered = await ui.taken.evaluateAll((links) =>
          links.map((link) => (link as HTMLAnchorElement).download),
        );
        expect(offered.toSorted()).toEqual(names.toSorted());
        const saved = await saveAll(page, ui, 3);
        // WebKit on Linux writes a space in the name of a download as "_".
        const spaced = (name = '') => name.replaceAll('_', ' ');
        expect(saved.map(([name]) => spaced(name)).toSorted()).toEqual(names.toSorted());
        expect(saved.map(([, text]) => text)).toContain('a;1\nb;2\n');
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
  });

  for (const size of [WIDE, PHONE]) {
    test(`first visit, ${locale}, ${String(size.width)}: a ZIP, its list, one button`, async ({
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
      await chooseFiles(frame, [zipFile(everydayZip(isArabic))]);
      await expect(ui.rows).toHaveCount(3);
      await expect(frame.locator('[data-contents]')).toContainText(
        isolate(isArabic ? '4.8 كيلوبايت' : '4.8 KB'),
      );
      // An ending that can start something is said before anything comes out.
      await expect(ui.rows.nth(2)).toContainText('start.exe');
      await expect(ui.rows.nth(2)).toContainText(ui.says('runs'));
      await expect(ui.start).toBeEnabled();
      await expect(ui.start).toBeInViewport();
      await expect(ui.letters).toHaveCount(0);
      await check();
      await press(ui.start);
      await expect(ui.done).toBeFocused(WORK);
      await expect(ui.taken).toHaveCount(3);
      await expect(ui.saveAll).toBeInViewport();
      expect(await widestGap(frame, '.zip-taken')).toBeLessThan(MOST_GAP);
      // The size stands beside the name, not above it.
      const apart = await frame.locator('.zip-taken > li').evaluateAll((rows) =>
        rows.map((row) => {
          const [name, bytes] = [...row.querySelectorAll('a > bdi, .hint > bdi')].map((text) => {
            const { top, height } = text.getBoundingClientRect();
            return top + height / 2;
          });
          return Math.abs((name ?? 0) - (bytes ?? 99));
        }),
      );
      expect(Math.max(...apart)).toBeLessThan(3);
      await check();
    });
  }

  test(`${locale}: a password is asked for, and a wrong one is said @cross`, async ({ page }) => {
    const aes = await writeZip([{ name: 'a.txt', file: new Blob(['hello']) }], {
      password: 'sesame',
    });
    // Ours, and the kind of 1990, which other programs still write.
    const old = makeZip([{ name: 'a.txt', content: 'hello', password: 'sesame' }]);
    for (const zip of [new Uint8Array(await aes.arrayBuffer()), old]) {
      const { frame, ui } = await open(page, locale);
      await chooseFiles(frame, [zipFile(zip)]);
      // The names are there without it.
      await expect(ui.names).toHaveText(['a.txt']);
      const missing = frame.getByText(ui.says('noPassword'));
      await expect(missing).toHaveCount(0);
      await press(ui.start);
      await expect(ui.password).toBeFocused();
      await expect(missing).toBeVisible();
      await expect(ui.password).toHaveAccessibleDescription(ui.says('noPassword'));
      await expect(ui.password).toHaveAttribute('aria-invalid', 'true');
      await expect(frame.locator('[aria-live=polite]', { has: missing })).toHaveCount(1);
      await ui.password.fill('Sesame');
      await press(ui.start);
      await expect(frame.getByText(ui.says('wrongPassword'))).toBeVisible(WORK);
      await expect(ui.password).toBeFocused();
      await ui.password.fill('sesame');
      await press(ui.start);
      await expect(ui.done).toBeFocused(WORK);
      await expect(resultLink(frame)).toHaveAttribute('download', 'a.txt');
    }
  });
}

/** A locked ZIP with another ZIP in it and nothing else, as "zip" makes it to hide the names of files. */
test.describe('a ZIP alone in a locked ZIP', () => {
  const locked = (inner: Uint8Array) => zipFile(lockedZip(inner, 'sesame'));

  for (const locale of written) {
    const isArabic = locale === 'ar';

    test(`${locale}: is opened too, without any network activity @cross`, async ({ page }) => {
      let frame = page.mainFrame();
      let ui = controls(frame, locale);
      await expectNoNetwork(page, {
        withoutEngine: true,
        async load() {
          ({ frame, ui } = await open(page, locale));
          await chooseFiles(frame, [locked(everydayZip(isArabic))]);
          await expect(ui.names).toHaveText(['inside.zip']);
        },
        async operate() {
          await ui.password.fill('sesame');
          await press(ui.start);
          await expect(ui.done).toBeFocused(WORK);
          await expect(ui.taken).toHaveCount(3);
          const saved = await saveAll(page, ui, 3);
          expect(saved.map(([, text]) => text)).toContain('a;1\nb;2\n');
        },
      });
      await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    });

    for (const size of [WIDE, PHONE]) {
      test(`first visit, ${locale}, ${String(size.width)}: a password, one button, the files`, async ({
        page,
      }) => {
        await page.setViewportSize(size);
        const { frame, ui } = await open(page, locale);
        const check = async () => {
          const { violations } = await new AxeBuilder({ page }).analyze();
          expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual(
            [],
          );
          const sideways = await frame.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(sideways).toBe(0);
        };
        await chooseFiles(frame, [locked(everydayZip(isArabic))]);
        await expect(ui.rows).toContainText(ui.says('isZipOpened'));
        await expect(ui.start).toBeInViewport();
        await check();
        await ui.password.fill('sesame');
        await press(ui.start);
        await expect(ui.done).toBeFocused(WORK);
        await expect(frame.locator('[data-inside]')).toHaveText(ui.says('inside-opened'));
        await expect(ui.taken).toHaveCount(3);
        // No list showed these names before, so what they say of a file stands here.
        await expect(frame.locator('.zip-taken li').nth(2)).toContainText(ui.says('runs'));
        await expect(ui.saveAll).toBeInViewport();
        await check();
      });
    }
  }

  test('is under every rule of the one around it @cross', async ({ page }) => {
    const { frame, ui } = await open(page);
    await chooseFiles(frame, [locked(hostileZip())]);
    await ui.password.fill('sesame');
    await press(ui.start);
    await expect(ui.done).toBeFocused(WORK);
    await expect(ui.taken).toHaveText(['good.txt', 'photogpj.exe', 'startup.bat', 'invoice.pdf']);
    const row = (at: number) => frame.locator('.zip-taken li').nth(at);
    await expect(row(1)).toContainText(`${ui.says('hiddenSigns')} photogpj.exe`);
    await expect(row(1)).toContainText(ui.says('runs'));
    await expect(row(2)).toContainText(`${ui.says('elsewhere')} startup.bat`);
    await expect(row(3)).toContainText(`${ui.says('otherName')} invoice.exe`);
    await expect(frame.locator('[data-names=problems] li')).toHaveText([
      `bomb.txt${ui.says('problem-larger')}`,
      `shared.txt${ui.says('problem-overlaps')}`,
      `shared too.txt${ui.says('problem-overlaps')}`,
      `rare.txt${ui.says('problem-unsupported')}`,
    ]);
  });

  const good = everydayZip();
  for (const [became, inner] of [
    ['locked', lockedZip(good, 'other')],
    ['damaged', good.slice(0, -9)],
    ['nothing', makeZip([{ name: 'a.txt', content: 'a', saysMethod: 14 }])],
  ] as const) {
    test(`can be saved as it is when it does not open: ${became}`, async ({ page }) => {
      const { frame, ui } = await open(page);
      await chooseFiles(frame, [locked(inner)]);
      await ui.password.fill('sesame');
      await press(ui.start);
      await expect(ui.done).toBeFocused(WORK);
      await expect(frame.locator('[data-inside]')).toHaveText(ui.says(`inside-${became}`));
      await expect(ui.taken).toHaveText(['inside.zip']);
      expect(await download(page, frame)).toEqual(Buffer.from(inner));
    });
  }

  test('stays closed when the ZIP around it has no password', async ({ page }) => {
    const { frame, ui } = await open(page);
    await chooseFiles(frame, [zipFile(makeZip([{ name: 'inside.zip', content: good }]))]);
    await expect(ui.rows).toContainText(ui.says('isZip'));
    await press(ui.start);
    await expect(ui.done).toBeFocused(WORK);
    await expect(ui.taken).toHaveText(['inside.zip']);
    await expect(frame.locator('.zip-taken')).toContainText(ui.says('isZip'));
    await expect(frame.locator('[data-inside]')).toHaveCount(0);
  });
});

test('takes out only what is ticked', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [zipFile(everydayZip())]);
  await press(ui.all);
  await expect(ui.rows.locator('input:checked')).toHaveCount(0);
  await press(ui.start);
  const missing = frame.getByText(ui.says('noFiles'));
  await expect(missing).toBeVisible();
  await expect(ui.all).toBeFocused();
  await press(ui.rows.nth(1).locator('label'));
  await expect(missing).toHaveCount(0);
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  await expect(ui.taken).toHaveText(['prices 2026.csv']);
});

test('a hostile ZIP shows what it tries, and gives only what is what it says @cross', async ({
  page,
}) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [zipFile(hostileZip())]);
  await expect(ui.names).toHaveText([
    'good.txt',
    'photoU+202Egpj.exe',
    '../../startup.bat',
    'invoice.pdf',
    'invoice.exe',
    'bomb.txt',
    'shared.txt',
    'shared too.txt',
    // Its place is that of the file before it, whose name stands there.
    'shared.txt',
    'rare.txt',
  ]);
  const row = (at: number) => ui.rows.nth(at);
  await expect(row(1)).toContainText(`${ui.says('hiddenSigns')} photogpj.exe`);
  await expect(row(1)).toContainText(ui.says('runs'));
  await expect(row(2)).toContainText(`${ui.says('elsewhere')} startup.bat`);
  await expect(row(3)).toContainText(`${ui.says('otherName')} invoice.exe`);
  for (const at of [5, 6]) {
    await expect(row(at)).toContainText(ui.says('problem-overlaps'));
    await expect(row(at).locator('input')).toBeDisabled();
  }
  await expect(row(7)).toContainText(ui.says('problem-unsupported'));
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  await expect(ui.taken).toHaveText(['good.txt', 'photogpj.exe', 'startup.bat', 'invoice.pdf']);
  await expect(frame.locator('[data-names=problems]')).toHaveText(
    `bomb.txt${ui.says('problem-larger')}`,
  );
});

test('letters of old names are guessed, and can be changed', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [zipFile(makeZip([{ name: oldArabicName, content: 'x' }]))]);
  await expect(ui.names).toHaveText(['خطاب.txt']);
  await expect(ui.letters).toHaveValue('windows-1256');
  await ui.letters.selectOption('cp437');
  await expect(ui.names).not.toHaveText(['خطاب.txt']);
  await ui.letters.selectOption('windows-1256');
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  await expect(resultLink(frame)).toHaveAttribute('download', 'خطاب.txt');
});

test('a file that is no ZIP says so, and the next one works', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [zipFile(Buffer.from('not a ZIP at all'), 'wrong.zip')]);
  await expect(frame.getByText(ui.says('notAZip'))).toBeVisible();
  await frame
    .locator('input[type=file]')
    .first()
    .setInputFiles([zipFile(everydayZip())]);
  await expect(ui.rows).toHaveCount(3);
});

test('nothing at all comes out of a ZIP of damage alone, and the reason is there', async ({
  page,
}) => {
  const { frame, ui } = await open(page);
  const bomb = makeZip([{ name: 'bomb.txt', content: new Uint8Array(5_000_000), saysSize: 9 }]);
  await chooseFiles(frame, [zipFile(bomb)]);
  await press(ui.start);
  await expect(frame.getByRole('heading', { name: ui.says('nothingTitle') })).toBeFocused(WORK);
  await expect(frame.locator('[data-answer]')).toContainText(ui.says('problem-larger'));
});

test('of thousands of files the first are listed, and the tool says so @cross', async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  const { frame, ui } = await open(page);
  const many = Array.from({ length: 3000 }, (_, at) => ({
    name: `${String(at)}.txt`,
    content: 'x',
  }));
  await chooseFiles(frame, [zipFile(makeZip(many))]);
  await expect(ui.rows).toHaveCount(1000);
  await expect(frame.getByText(ui.says('more', { shown: 1000, count: 3000 }))).toBeVisible();
  await expect(ui.start).toBeInViewport();
});

test('works with the keyboard alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [zipFile(everydayZip())]);
  await ui.rows.nth(2).locator('input').focus();
  await page.keyboard.press('Space');
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(ui.done).toBeFocused(WORK);
  await expect(ui.taken).toHaveCount(2);
});
