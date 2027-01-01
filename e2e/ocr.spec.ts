import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Route } from '@playwright/test';
import { fixture } from '../fixtures/index.ts';
import { collect, generatePdf } from '../fixtures/pdf.ts';
import { speckledPdf } from '../fixtures/scans.ts';
import { download, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { openPdf, press } from './pages-ui.ts';
import { controls, loaded, open, READ, scan, scanFile, scanPhoto } from './scan-ui.ts';
import { toolLocales } from './site.ts';

/** Reads scans in the browser, see docs/tools/ocr.md. How well it reads is tested in recognise.spec.ts. */
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const LANGUAGE = /\/(\w+)\.traineddata[^/]*\.gz$/;

test.describe.configure({ timeout: 180_000 });

const textPdf = (label: string) =>
  new Blob([collect(generatePdf({ kind: 'text', pages: 1, bytes: 5000, label }))]);
const textOf = (bytes: Uint8Array, page = 0) =>
  openPdf(bytes).loadPage(page).toStructuredText('').asText();

/** Words that each scan has, and that are read right. */
const sample = { en: ['english', 'library'], ar: ['arabic', 'المكتبة'] } as const;
const sampleOf = (locale: string) => sample[locale === 'ar' ? 'ar' : 'en'];

const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => [
    id,
    nodes.map(({ html }) => html),
  ]);

for (const locale of toolLocales) {
  const [kind, word] = sampleOf(locale);

  test(`${locale}: reads a scan by itself, twice, without any network activity @cross`, async ({
    page,
  }) => {
    const file = await scanFile([scan(kind)]);
    const asked: string[] = [];
    page.on('request', (request) => asked.push(new URL(request.url()).pathname));
    let frame = page.mainFrame();
    let ui = controls(frame, locale);
    let bytes: Buffer = Buffer.from([]);
    await expectNoNetwork(page, {
      async load() {
        const engine = page.waitForResponse(/\/mupdf-wasm[^/]*\.wasm$/, READ);
        ({ frame, ui } = await open(page, locale));
        await loaded(frame);
        await (await engine).finished();
        // That of the page, and for Arabic the small one that reads numbers.
        const languages = asked.flatMap((path) => LANGUAGE.exec(path)?.[1]?.split('-')[0] ?? []);
        expect(languages.sort()).toEqual(locale === 'ar' ? ['ara', 'fra'] : ['eng']);
      },
      async operate() {
        // Nobody clicks anything.
        await ui.file.setInputFiles([file]);
        await expect(ui.done).toBeFocused(READ);
        await expect(ui.text).toContainText(word);
        bytes = await download(page, frame);

        // The second file needs nothing either.
        await press(frame.getByRole('button', { name: ui.t('result.restart') }));
        await loaded(frame);
        await ui.file.setInputFiles([file]);
        await expect(ui.done).toBeFocused(READ);
      },
    });
    await expect(resultLink(frame)).toHaveAttribute('download', 'scan-searchable.pdf');
    expect(textOf(bytes)).toContain(word);
    await expect(ui.pages('added')).toHaveText(ui.says('added', { count: 1 }));
    await expect(frame.getByText(ui.says('check'))).toBeVisible();

    const event = page.waitForEvent('download');
    await press(ui.saved);
    const saved = await event;
    expect(saved.suggestedFilename()).toBe('scan.txt');
    expect(readFileSync(await saved.path(), 'utf8')).toContain(word);
  });

  for (const size of [WIDE, PHONE]) {
    test(`first visit, ${locale}, ${String(size.width)}: a file and nothing else`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await loaded(frame);
      await expect(ui.language).toContainText(ui.says('ready'));
      // The language with its size, the way to add another one, and the field for the file: all in view.
      await expect(ui.language).toContainText(
        ui.t('size.megabytes', { value: locale === 'ar' ? '1.7' : '3' }),
      );
      // Arabic brings the one that reads its numbers, and says so.
      await expect(frame.locator('[data-with=fr]')).toHaveCount(locale === 'ar' ? 1 : 0);
      await expect(ui.second).toBeInViewport();
      await expect(frame.locator('.picker .button')).toBeInViewport();
      await expect(frame.locator('[data-digits]')).toHaveCount(locale === 'ar' ? 1 : 0);
      // Nothing is cut off below, whatever the language says.
      const { room, end } = await frame.evaluate(() => ({
        room: innerHeight,
        end: document.querySelector('.picker')?.getBoundingClientRect().bottom ?? Infinity,
      }));
      expect(end).toBeLessThanOrEqual(room);
      expect(await violations(page)).toEqual([]);

      await ui.file.setInputFiles([await scanFile([scan(kind)])]);
      await expect(ui.done).toBeFocused(READ);
      await expect(ui.text).toBeInViewport();
      await expect(resultLink(frame)).toBeInViewport();
      expect(await violations(page)).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
      await press(frame.getByRole('button', { name: ui.t('text.copy') }));
      await expect(frame.getByText(ui.t('text.copied'), { exact: true })).toBeVisible();
    });
  }

  test(`${locale}: a file that is chosen first waits for the language, and says so`, async ({
    page,
  }) => {
    const held: Route[] = [];
    let isSlow = true;
    await page.route(LANGUAGE, async (route) => {
      if (isSlow) held.push(route);
      else await route.continue();
    });
    const { ui } = await open(page, locale);
    await expect(ui.language).toHaveAttribute('data-language', 'loading', READ);
    await expect(ui.language).toContainText(ui.says('loading'));
    await ui.file.setInputFiles([await scanFile([scan(kind)])]);
    await expect(ui.waiting).toHaveText(ui.says('waiting'));
    await expect(ui.second).toHaveCount(0);

    // The line breaks, also for the second try. The file stays, and nothing goes on by itself.
    await expect(async () => {
      for (const route of held.splice(0)) await route.abort();
      await expect(ui.waiting).toContainText(ui.says('lost'), { timeout: 200 });
    }).toPass(READ);
    isSlow = false;
    await press(ui.retry);
    await expect(ui.done).toBeFocused(READ);
    await expect(ui.text).toContainText(word);
  });
}

test('a second language is loaded before there is a file, and read', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (request) => {
    const name = LANGUAGE.exec(new URL(request.url()).pathname)?.[1];
    if (name !== undefined) asked.push(name.split('-')[0] ?? '');
  });
  const { frame, ui } = await open(page, 'en');
  await loaded(frame);
  await expect(ui.second.locator('option')).toHaveCount(7);
  await expect(ui.second.locator('option[value=en]')).toHaveCount(0);
  await ui.second.selectOption('ar');
  await expect(frame.locator('[data-digits]')).toHaveText(ui.says('digits'));
  await expect.poll(() => asked.toSorted()).toEqual(['ara', 'eng']);
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([scan('mixed')])]);
  await expect(ui.done).toBeFocused(READ);
  await expect(ui.text).toContainText('المكتبة');
  await expect(ui.text).toContainText('open to everyone');
  // Still chosen for the next file.
  await press(frame.getByRole('button', { name: ui.t('result.restart') }));
  await expect(ui.second).toHaveValue('ar');
});

test('stopping keeps the pages that were read, and names the others', async ({ page }) => {
  const { ui, frame } = await open(page, 'en');
  await loaded(frame);
  const count = 30;
  const file = await scanFile(Array.from({ length: count }, () => scan('english')));
  await ui.file.setInputFiles([file]);
  await ui.stop.click(READ);
  await expect(ui.done).toBeFocused(READ);
  await expect(ui.pages('notReached')).toBeVisible();
  const said = (await ui.pages('added').textContent()) ?? '';
  const added = Number(/\d+/.exec(said)?.[0]);
  expect(added).toBeGreaterThan(0);
  expect(added).toBeLessThan(count);
  const pdf = openPdf(await download(page, frame));
  expect(pdf.countPages()).toBe(count);
  const read = Array.from({ length: count }, (_, at) =>
    pdf.loadPage(at).toStructuredText('').asText().includes('library'),
  );
  expect(read.filter(Boolean)).toHaveLength(added);
});

test('cancelling before a page is read gives the file back, to start again @cross', async ({
  page,
}) => {
  const { ui, frame } = await open(page, 'en');
  await loaded(frame);
  // More pages than there are readers. The button says something else once a page is read.
  const file = await scanFile(Array.from({ length: 12 }, () => scan('english')));
  await ui.file.setInputFiles([file]);
  await frame.locator('[data-action=cancel]').dispatchEvent('click');
  await expect(frame.getByText(ui.t('progress.cancelled'))).toBeVisible();
  await press(frame.locator('[data-action=start]'));
  await expect(ui.done).toBeFocused(READ);
});

test('pages that have text stay as they are, and their text comes along', async ({ page }) => {
  const { ui, frame } = await open(page, 'en');
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([textPdf('minutes'), scan('english')])]);
  await expect(ui.done).toBeFocused(READ);
  await expect(ui.pages('hadText')).toHaveText(/^Page .?1.? already had text/);
  await expect(ui.pages('added')).toHaveText(ui.says('added', { count: 1 }));
  await expect(ui.text).toContainText('minutes');
  await expect(ui.text).toContainText('public library');
});

for (const [locale, size] of [
  ['en', WIDE],
  ['ar', PHONE],
] as const)
  test(`${locale}: a page full of specks is named and stays as it is, and the others are read, ${String(size.width)} @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const [kind, word] = sampleOf(locale);
    const file = await scanFile([scan(kind), speckledPdf(), scan(kind)]);
    let bytes: Buffer = Buffer.from([]);
    let frame = page.mainFrame();
    let ui = controls(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        const engine = page.waitForResponse(/\/mupdf-wasm[^/]*\.wasm$/, READ);
        ({ frame, ui } = await open(page, locale));
        await loaded(frame);
        await (await engine).finished();
      },
      async operate() {
        await ui.file.setInputFiles([file]);
        await expect(ui.done).toBeFocused(READ);
        bytes = await download(page, frame);
      },
    });
    await expect(ui.pages('added')).toHaveText(ui.says('added', { count: 2 }));
    await expect(ui.pages('givenUp')).toBeVisible();
    await expect(ui.pages('givenUp')).toContainText('2');
    // It is named once.
    await expect(ui.pages('unread')).toHaveCount(0);
    await expect(ui.pages('withoutWords')).toHaveCount(0);
    expect(await violations(page)).toEqual([]);
    expect(textOf(bytes, 0)).toContain(word);
    expect(textOf(bytes, 1).trim()).toBe('');
    expect(textOf(bytes, 2)).toContain(word);
  });

test('a file with nothing but such a page says why there is no copy', async ({ page }) => {
  const { ui, frame } = await open(page, 'en');
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([speckledPdf()])]);
  await expect(ui.answer).toContainText(ui.says('noWords'), READ);
  await expect(ui.pages('givenUp')).toBeVisible();
  await expect(resultLink(frame)).toHaveCount(0);
});

test('a file with text on every page has nothing to read, and says so', async ({ page }) => {
  const { ui, frame } = await open(page, 'en');
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([textPdf('one'), textPdf('two')])]);
  await expect(ui.answer).toContainText(ui.says('hasText'), READ);
  await expect(frame.getByRole('heading', { name: ui.says('hasTextTitle') })).toBeFocused();
  await expect(resultLink(frame)).toHaveCount(0);
});

test('pages without a word give no copy', async ({ page }) => {
  const { ui, frame } = await open(page, 'en');
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([{ name: 'empty', languages: ['en'], text: [] }])]);
  await expect(ui.answer).toContainText(ui.says('noWords'), READ);
  await expect(ui.pages('withoutWords')).toBeVisible();
  // Nothing on an empty page looks like another language.
  await expect(frame.locator('[data-action=language]')).toHaveCount(0);
  await expect(resultLink(frame)).toHaveCount(0);
});

test('a page on its head: the tool that turns it is named', async ({ page }) => {
  const { ui, frame } = await open(page, 'ar');
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([{ ...scan('arabic'), slant: 180 }])]);
  await expect(ui.answer).toContainText(ui.says('turned'), READ);
  await expect(frame.locator('[data-action=language]')).toHaveCount(0);
});

test('no text found: a button leads back to the languages, by the keyboard alone @cross', async ({
  page,
}) => {
  const { ui, frame } = await open(page, 'en');
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([scan('arabic')])]);
  await expect(ui.answer).toContainText(ui.says('otherLetters'), READ);
  await expect(frame.getByRole('heading', { name: ui.says('noWordsTitle') })).toBeFocused();
  // Nothing is loaded while a file is open, so the choice is not here yet.
  await expect(ui.second).toHaveCount(0);
  const back = frame.getByRole('button', { name: ui.says('addLanguage') });
  await back.focus();
  await page.keyboard.press('Enter');
  await expect(ui.second).toBeFocused();
  await expect(ui.second).toBeInViewport();
  await ui.second.selectOption('ar');
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([scan('arabic')])]);
  await expect(ui.done).toBeFocused(READ);
  await expect(ui.text).toContainText('المكتبة');
});

test('a language has one size, whatever the language of the page', async ({ page }) => {
  const sizes = [];
  for (const locale of toolLocales) {
    const { frame, ui } = await open(page, locale);
    await loaded(frame);
    const options = await ui.second
      .locator('option')
      .evaluateAll((all) =>
        all.map((one) => [
          (one as HTMLOptionElement).value,
          /[\d٠-٩][\d.,٫]*/.exec(one.textContent)?.[0].replace(',', '.'),
        ]),
      );
    sizes.push(
      Object.fromEntries(options.filter(([value]) => value !== '')) as Record<string, string>,
    );
  }
  const all = Object.assign({}, ...sizes) as Record<string, string>;
  expect(Object.keys(all)).toHaveLength(7);
  for (const some of sizes) expect(all).toMatchObject(some);
});

test('several images become one PDF, and a PDF goes alone', async ({ page }) => {
  const { ui, frame } = await open(page, 'en');
  await loaded(frame);
  const images = [await scanPhoto('one.jpg', 'english'), await scanPhoto('two.jpg', 'arabic')];
  await ui.file.setInputFiles(images);
  await expect(ui.done).toBeFocused(READ);
  await expect(resultLink(frame)).toHaveAttribute('download', 'images-searchable.pdf');
  const bytes = await download(page, frame);
  expect(openPdf(bytes).countPages()).toBe(2);
  expect(textOf(bytes)).toContain('library');

  await press(frame.getByRole('button', { name: ui.t('result.restart') }));
  const file = await scanFile([scan('english')]);
  await ui.file.setInputFiles([file, ...images]);
  await expect(frame.getByText(ui.says('firstOnly'))).toBeVisible();
  await expect(ui.done).toBeFocused(READ);
  await expect(resultLink(frame)).toHaveAttribute('download', 'scan-searchable.pdf');
});

test('a locked file asks for its password, and starts with it, by the keyboard alone @cross', async ({
  page,
}) => {
  const { ui, frame } = await open(page, 'en');
  await loaded(frame);
  const { make, password = '' } = fixture('encrypted-aes-256');
  await ui.file.setInputFiles([
    { name: 'locked.pdf', mimeType: 'application/pdf', buffer: Buffer.from(make()) },
  ]);
  const field = frame.locator('input[type=password]');
  await field.focus();
  await page.keyboard.type(password);
  await page.keyboard.press('Enter');
  // Its pages have text, so this is as far as it goes.
  await expect(ui.answer).toContainText(ui.says('hasText'), READ);
});

test('goes on with the result in another tool', async ({ page }) => {
  const { ui, frame } = await open(page, 'en');
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([scan('english')])]);
  await expect(ui.done).toBeFocused(READ);
  await press(frame.locator('[data-next=pdf-to-text]'));
  await expect(frame.locator('[data-file=ready]')).toHaveCount(1, READ);
  await press(frame.locator('[data-action=start]'));
  await expect(ui.text).toContainText('library', READ);
});
