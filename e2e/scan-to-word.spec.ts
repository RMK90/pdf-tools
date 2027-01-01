import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page, type Route } from '@playwright/test';
import {
  createSays,
  createTranslator,
  isolate,
  locales,
  toolContent,
  type Locale,
} from '@pdf-tools/i18n';
import { readPagesOf } from '@pdf-tools/pdf-core';
import { reportPdf, reports, speckledPdf } from '../fixtures/scans.ts';
import { wordPdf } from '../fixtures/word.ts';
import { chooseFiles, download, fixtureFile, openTool, pdfFile, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { press } from './pages-ui.ts';
import { loaded, READ, scan, scanFile } from './scan-ui.ts';
import { otherLocales, pages, siteLocales, toolLocales } from './site.ts';

/** A scan as a Word file, see docs/tools/scan-to-word.md. */
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const TOOL = 'pdf-to-word';
const SCAN = 'pdf-to-word/scan';
/** What only reading needs: the languages, and the engine that reads. */
const READER = /\.traineddata|tesseract-core/;

test.describe.configure({ timeout: 180_000 });
test.skip(!pages.some(({ id }) => id === SCAN), 'This site reads no scans yet');

/** A word of each scan that is read right. */
const sampleOf = (locale: Locale) =>
  locale === 'ar' ? (['arabic', 'المكتبة'] as const) : (['english', 'library'] as const);

const report = (name: string) => {
  const found = reports.find((one) => one.name === name);
  if (found === undefined) throw new Error(`There is no report "${name}"`);
  return found;
};

function controls(frame: Frame, locale: Locale) {
  const [labels, reader] = [TOOL, 'ocr'].map((id) => toolContent[id]?.labels[locale]);
  if (labels === undefined || reader === undefined) throw new Error('The tool has no texts');
  return {
    t: createTranslator(locale),
    says: createSays(locale, labels.says),
    scans: createSays(locale, labels.scans),
    reader: createSays(locale, reader.says),
    choice: frame.locator('[data-choice=scan]'),
    languages: frame.locator('.scan-languages'),
    file: frame.locator('input[type=file]'),
    start: frame.locator('[data-action=start]'),
    again: frame.locator('[data-action=read-scan]'),
    looked: frame.locator('[data-looked=true]'),
    side: frame.locator('.word'),
    row: (name: string) => frame.locator(`[data-found=${name}]`),
    done: frame.getByRole('heading', { name: labels.done }),
    /** "Page 1", as the rows say it. */
    on: (count: number, which: string) =>
      createSays(locale, labels.says)('pages', { count, pages: isolate(which) }),
  };
}

const open = async (page: Page, locale: Locale = 'en', id = SCAN) => {
  const path = pages.find((one) => one.id === id && one.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
};
const linesIn = (bytes: Uint8Array) =>
  [...readPagesOf(bytes).values()].flat().map(({ text }) => text);

const check = async (page: Page, frame: Frame) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  const sideways = await frame.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sideways).toBe(0);
};
/** Nothing above the field for the file pushes it out of the frame. */
const expectRoom = (frame: Frame) =>
  expect(async () => {
    const { room, end } = await frame.evaluate(() => ({
      room: innerHeight,
      end: document.querySelector('.picker')?.getBoundingClientRect().bottom ?? Infinity,
    }));
    expect(end).toBeLessThanOrEqual(room);
  }).toPass({ timeout: 5000 });

for (const locale of toolLocales) {
  const [kind, word] = sampleOf(locale);

  test(`${locale}: makes a Word file of a scan, without any network activity @cross`, async ({
    page,
  }) => {
    const file = await scanFile([scan(kind)]);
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
        await press(ui.start);
        await expect(ui.done).toBeFocused(READ);
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    await expect(resultLink(frame)).toHaveAttribute('download', 'scan.docx');
    expect(linesIn(await download(page, frame)).join('\n')).toContain(word);
  });

  for (const size of [WIDE, PHONE]) {
    const at = `${locale}, ${String(size.width)}`;

    test(`first visit, ${at}: the page for scans needs a file and one button`, async ({ page }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await loaded(frame);
      // There is nothing to tick here.
      await expect(ui.choice).toHaveCount(0);
      await expectRoom(frame);
      await check(page, frame);

      await ui.file.setInputFiles([await scanFile([scan(kind)])]);
      await expect(ui.looked).toBeVisible(READ);
      await expect(ui.row('scans')).toContainText(ui.scans('willRead'));
      await expect(ui.start).toBeInViewport();
      await expect(ui.start).toBeEnabled();
      // Of a scan there is only the text, and no choice.
      await expect(ui.side).toContainText(ui.says('text'));
      await expect(frame.locator('input[value=layout]')).toHaveCount(0);
      await check(page, frame);

      await press(ui.start);
      await expect(ui.done).toBeFocused(READ);
      await expect(resultLink(frame)).toBeInViewport();
      await expect(ui.row('read')).toContainText(ui.scans('read'));
      await expect(ui.row('read')).toContainText(ui.on(1, '1'));
      await expect(ui.side).toContainText(ui.scans('compared'));
      await expect(ui.side).toContainText(ui.says('same'));
      await expect(ui.row('scans')).toHaveCount(0);
      await expect(frame.locator('[data-digits]')).toHaveCount(locale === 'ar' ? 1 : 0);
      await check(page, frame);
    });

    test(`first visit, ${at}: the choice on the page of the tool`, async ({ page }) => {
      const asked: string[] = [];
      page.on('request', (request) => asked.push(request.url()));
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale, TOOL);
      await expect(ui.choice).not.toBeChecked();
      await expect(frame.getByText(ui.scans('choice'))).toBeVisible();
      await expectRoom(frame);
      await check(page, frame);
      const heightOf = () => frame.evaluate(() => innerHeight);
      const before = await heightOf();

      // Unticked again, nothing of it stays.
      await ui.choice.check();
      await loaded(frame);
      await expectRoom(frame);
      await check(page, frame);
      await ui.choice.uncheck();
      await expect(ui.languages).toHaveCount(0);
      await expect.poll(heightOf).toBe(before);
      expect(asked.some((url) => READER.test(url))).toBe(true);
    });
  }

  test(`${locale}: a scan without the choice says what to tick, and how to go on`, async ({
    page,
  }) => {
    const asked: string[] = [];
    page.on('request', (request) => asked.push(request.url()));
    const { frame, ui } = await open(page, locale, TOOL);
    const file = await scanFile([scan(kind)]);
    await ui.file.setInputFiles([file]);
    await expect(ui.side.getByRole('status')).toHaveText(ui.says('onlyScans'), READ);
    await expect(ui.side).toContainText(ui.scans('tickFirst'));
    await expect(ui.start).toBeDisabled();
    // Who reads no scans loads nothing for them.
    expect(asked.filter((url) => READER.test(url))).toEqual([]);

    await press(ui.again);
    await expect(ui.choice).toBeChecked();
    await expect(ui.file).toBeFocused();
    await loaded(frame);
    await expectRoom(frame);
    await ui.file.setInputFiles([file]);
    await expect(ui.row('scans')).toContainText(ui.scans('willRead'), READ);
    await expect(ui.again).toHaveCount(0);
    await press(ui.start);
    await expect(ui.done).toBeFocused(READ);
    expect(linesIn(await download(page, frame)).join('\n')).toContain(word);
  });
}

test('a choice that is made as soon as it is there counts', async ({ page }) => {
  // Before the tool has drawn a second time.
  await page.addInitScript(() => {
    const seen = new MutationObserver(() => {
      const choice = document.querySelector<HTMLInputElement>('[data-choice=scan]');
      if (choice === null) return;
      seen.disconnect();
      choice.click();
    });
    seen.observe(document, { childList: true, subtree: true });
  });
  const { frame, ui } = await open(page, 'en', TOOL);
  await expect(ui.choice).toBeChecked();
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([scan('english')])]);
  await expect(ui.looked).toBeVisible(READ);
  await expect(ui.start).toBeEnabled();
});

// The code is the same in every language, but not how much room the words take.
for (const locale of otherLocales)
  test(`${locale}: the choice and the languages fit above the field for the file`, async ({
    page,
  }) => {
    for (const size of [WIDE, PHONE]) {
      await page.setViewportSize(size);
      const first = await open(page, locale);
      await loaded(first.frame);
      await expectRoom(first.frame);
      await check(page, first.frame);
      const { frame, ui } = await open(page, locale, TOOL);
      await expect(ui.choice).toBeVisible();
      await expectRoom(frame);
      await ui.choice.check();
      await loaded(frame);
      await expectRoom(frame);
      await check(page, frame);
    }
  });

for (const [locale, name] of [
  ['en', 'report-english'],
  ['ar', 'report-arabic'],
] as const) {
  test(`${locale}: headings, a list and two columns, on several pages @cross`, async ({ page }) => {
    const { headings, items, columns, ...rest } = report(name);
    const { frame, ui } = await open(page, locale);
    await loaded(frame);
    const file = await scanFile([reportPdf({ headings, items, columns, ...rest })], 'report.pdf');
    await ui.file.setInputFiles([file]);
    await press(ui.start);
    await expect(ui.done).toBeFocused(READ);
    await expect(ui.row('read')).toContainText(ui.on(2, '1-2'));
    const lines = linesIn(await download(page, frame));
    const text = lines.join(' ');
    // The heading stands by itself, and the first column comes before the second.
    expect(lines).toContain(headings[1]);
    const [first, second] = columns.map((one) =>
      text.indexOf(one.split(' ').slice(0, 3).join(' ')),
    );
    expect(first).toBeGreaterThan(0);
    expect(second).toBeGreaterThan(first ?? 0);
  });
}

test('only the scans of a mixed file are read, and the result names them', async ({ page }) => {
  const { frame, ui } = await open(page);
  await loaded(frame);
  const text = new Blob([wordPdf({ isArabic: false })]);
  const parts = [text, scan('english'), speckledPdf()];
  await ui.file.setInputFiles([await scanFile(parts, 'mixed.pdf')]);
  await expect(ui.looked).toBeVisible(READ);
  await press(ui.start);
  await expect(ui.done).toBeFocused(READ);
  await expect(ui.row('read')).toContainText('7');
  // The last page is full of specks, and named once.
  await expect(ui.row('givenUp')).toContainText('8');
  await expect(ui.row('unread')).toHaveCount(0);
  await expect(ui.row('scans')).toHaveCount(0);
  await expect(ui.row('forms')).toBeVisible();
  const lines = linesIn(await download(page, frame));
  expect(lines[0]).toBe('What the library did');
  expect(lines.join('\n')).toContain('public library');
});

test('a file without a scan is converted as always, also with the choice', async ({ page }) => {
  const { frame, ui } = await open(page, 'en', TOOL);
  await ui.choice.check();
  await loaded(frame);
  await chooseFiles(frame, [pdfFile('plain.pdf', 2)]);
  await expect(ui.side.getByRole('status')).toHaveText(ui.says('nothing'), READ);
  await press(ui.start);
  await expect(ui.done).toBeFocused(READ);
  await expect(ui.side).toContainText(ui.says('compared'));
  await expect(ui.row('read')).toHaveCount(0);
});

test('stopping keeps the pages that were read, and leaves the others images', async ({ page }) => {
  const { frame, ui } = await open(page);
  await loaded(frame);
  // The same words at the same place of every page would be taken for its header.
  const words = report('report-english').columns.join(' ').split(' ');
  const textOf = (at: number) => words.slice(at * 3, at * 3 + 6).join(' ');
  const parts = Array.from({ length: 30 }, (_, at) => ({
    name: String(at),
    languages: ['en'],
    text: [textOf(at), textOf(at + 1)],
  }));
  await ui.file.setInputFiles([await scanFile(parts)]);
  await press(ui.start);
  await expect(frame.getByText(ui.scans('ifStopped'))).toBeVisible(READ);
  await frame.locator('[data-action=stop]').click(READ);
  await expect(ui.done).toBeFocused(READ);
  await expect(ui.row('notReached')).toContainText(ui.scans('notReached'));
  // Said once: they are not named again among what is missing.
  await expect(ui.row('scans')).toHaveCount(0);
  const text = linesIn(await download(page, frame)).join('\n');
  expect(text).toContain(textOf(0));
  expect(text).not.toContain(textOf(29));
});

test('a file waits for a language that is still on its way, and for a second try', async ({
  page,
}) => {
  const held: Route[] = [];
  let isSlow = true;
  await page.route(/\.traineddata/, async (route) => {
    if (isSlow) held.push(route);
    else await route.continue();
  });
  const { frame, ui } = await open(page, 'en', TOOL);
  await ui.choice.check();
  await ui.file.setInputFiles([await scanFile([scan('english')])]);
  const waiting = frame.locator('.scan-waiting');
  await expect(waiting).toHaveText(ui.reader('waiting'));
  await expect(ui.choice).toHaveCount(0);
  await expect(async () => {
    for (const route of held.splice(0)) await route.abort();
    await expect(waiting).toContainText(ui.reader('lost'), { timeout: 200 });
  }).toPass(READ);
  isSlow = false;
  await press(frame.locator('[data-action=retry]'));
  // Pressed while the notice goes away, the button once did nothing (S45, on the phone profile).
  await expect(waiting).toHaveCount(0, READ);
  await expect(ui.start).toBeEnabled(READ);
  await press(ui.start);
  await expect(ui.done).toBeFocused(READ);
});

test('images without a word give no Word file', async ({ page }) => {
  const { frame, ui } = await open(page);
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([{ name: 'empty', languages: ['en'], text: [] }])]);
  await press(ui.start);
  await expect(frame.locator('[data-answer=word]')).toContainText(ui.scans('noWords'), READ);
  await expect(resultLink(frame)).toHaveCount(0);
});

test('works with the keyboard alone, from the choice to the file @cross', async ({ page }) => {
  const { frame, ui } = await open(page, 'en', TOOL);
  await ui.choice.focus();
  await page.keyboard.press('Space');
  await expect(ui.choice).toBeChecked();
  await expect(ui.choice).toBeFocused();
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([scan('english')])]);
  await expect(ui.start).toBeEnabled(READ);
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(ui.done).toBeFocused(READ);
});

test('a second language is read too, and its digits are named', async ({ page }) => {
  const { frame, ui } = await open(page);
  await loaded(frame);
  await frame.locator('[data-select=second-language]').selectOption('ar');
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([scan('mixed')])]);
  await press(ui.start);
  await expect(ui.done).toBeFocused(READ);
  await expect(frame.locator('[data-digits]')).toHaveText(ui.reader('digits'));
  expect(linesIn(await download(page, frame)).join('\n')).toContain('المكتبة');
});

test('a file with a password is asked for it first', async ({ page }) => {
  const { frame, ui } = await open(page);
  await loaded(frame);
  await chooseFiles(frame, [fixtureFile('encrypted-aes-256', 'secret.pdf')]);
  await frame.locator('input[type=password]').fill('secret');
  await page.keyboard.press('Enter');
  await expect(ui.looked).toBeVisible(READ);
  await press(ui.start);
  await expect(ui.done).toBeFocused(READ);
});

test('every language leads to it from two pages, and it leads back', async ({ page }) => {
  for (const locale of siteLocales) {
    const pathOf = (id: string) =>
      pages.find((one) => one.id === id && one.locale === locale)?.path;
    const leads = async (from: string, to: string) => {
      await page.goto(pathOf(from) ?? '');
      const links = page.locator('main').locator(`a[href*="${encodeURI(pathOf(to) ?? '?')}"]`);
      expect(await links.count(), `${locale}: ${from} to ${to}`).toBeGreaterThan(0);
    };
    await leads('ocr', SCAN);
    await leads(TOOL, SCAN);
    await leads(SCAN, TOOL);
  }
});
