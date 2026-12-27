import { expect, test, type Frame, type Page } from '@playwright/test';
import { isolate, locales, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import AxeBuilder from '@axe-core/playwright';
import {
  chooseFiles,
  controls,
  download,
  fixtureFile,
  merge,
  mergePages,
  openTool,
  pdfFile,
} from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { press } from './pages-ui.ts';
import { pages as sitePages, siteLocales } from './site.ts';

const openPdf = (bytes: Uint8Array): mupdf.PDFDocument => {
  const pdf = mupdf.Document.openDocument(new Uint8Array(bytes), 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
};
const firstLine = (pdf: mupdf.PDFDocument, page: number) =>
  pdf.loadPage(page).toStructuredText('').asText().split('\n')[0];

for (const { path, locale } of mergePages) {
  test.describe(path, () => {
    const open = async (page: Page) => {
      const frame = await openTool(page, path);
      return { frame, ui: controls(frame, locale) };
    };

    test('merges in the chosen order without any network activity @cross @smoke', async ({
      page,
    }) => {
      let frame = page.mainFrame();
      let merged: Uint8Array = new Uint8Array();
      await expectNoNetwork(page, {
        async load() {
          ({ frame } = await open(page));
          await chooseFiles(frame, [
            pdfFile('one.pdf', 2),
            pdfFile('ملف اثنان.pdf', 3),
            fixtureFile('structure'),
          ]);
        },
        async operate() {
          const ui = controls(frame, locale);
          await press(ui.moveUp('ملف اثنان.pdf'));
          await expect(ui.names).toHaveText(['ملف اثنان.pdf', 'one.pdf', 'structure.pdf']);
          await merge(frame);
          await expect(frame.getByRole('heading', { name: ui.texts.done })).toBeFocused();
          merged = await download(page, frame);
        },
      });

      await expect(frame.locator('html')).toHaveAttribute('lang', locale);
      await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
      await expect(page.locator('#tool-frame iframe')).toHaveAttribute('data-status', 'done');
      const result = openPdf(merged);
      expect(result.countPages()).toBe(5 + openPdf(fixtureFile('structure').buffer).countPages());
      expect(firstLine(result, 3)).toContain('one.pdf page 1 line 1');
      // Bookmarks are kept unless asked otherwise. See packages/golden for all other structures.
      expect(result.loadOutline()?.map(({ title }) => title)).toEqual([
        'Chapter 1',
        'الفصل الثاني',
      ]);
    });

    test('works with the keyboard alone @cross', async ({ page, browserName }) => {
      const { frame, ui } = await open(page);
      await ui.input.focus();
      await expect(ui.input).toBeFocused();
      // The system's own file dialog cannot be driven, so the files arrive as if chosen in it.
      await chooseFiles(frame, [pdfFile('a.pdf', 1), pdfFile('b.pdf', 1), pdfFile('c.pdf', 1)]);

      await ui.moveDown('a.pdf').focus();
      await page.keyboard.press('Enter');
      await expect(ui.names).toHaveText(['b.pdf', 'a.pdf', 'c.pdf']);
      await expect(ui.status).toHaveText(
        ui.t('files.moved', { name: 'a.pdf', position: 2, total: 3 }),
      );
      // Focus stays with the file, so that it can be moved on.
      await expect(ui.moveDown('a.pdf')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(ui.names).toHaveText(['b.pdf', 'c.pdf', 'a.pdf']);
      await expect(ui.moveDown('a.pdf')).toBeFocused();
      await expect(ui.moveDown('a.pdf')).toHaveAttribute('aria-disabled', 'true');
      await page.keyboard.press('Enter');
      await expect(ui.names).toHaveText(['b.pdf', 'c.pdf', 'a.pdf']);

      await ui.remove('c.pdf').focus();
      await page.keyboard.press('Space');
      await expect(ui.names).toHaveText(['b.pdf', 'a.pdf']);
      await expect(ui.remove('a.pdf')).toBeFocused();

      // WebKit on Windows cannot move focus with Tab, on any page.
      if (browserName !== 'webkit') {
        await page.keyboard.press('Tab');
        await expect(ui.start).toBeFocused();
      }
      await ui.start.focus();
      await page.keyboard.press('Enter');
      await expect(frame.getByRole('heading', { name: ui.texts.done })).toBeFocused();

      const event = page.waitForEvent('download');
      await ui.result.focus();
      await page.keyboard.press('Enter');
      const saved = await event;
      expect(saved.suggestedFilename()).toBe('merged.pdf');

      await ui.change.focus();
      await page.keyboard.press('Enter');
      await expect(ui.names).toHaveText(['b.pdf', 'a.pdf']);
      await expect(ui.start).toBeFocused();
    });

    test('has no accessibility problems at any step', async ({ page }) => {
      const { frame, ui } = await open(page);
      const check = async (step: string) => {
        const { violations } = await new AxeBuilder({ page }).analyze();
        const found = violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)]);
        expect(found, step).toEqual([]);
      };
      await check('empty');
      await chooseFiles(frame, [pdfFile('one.pdf', 1), fixtureFile('encrypted-aes-256')]);
      await check('locked file');
      await chooseFiles(frame, [{ ...pdfFile('broken.pdf', 1), buffer: Buffer.from('no') }]);
      await check('broken file');
      await press(ui.remove('broken.pdf'));
      await press(ui.remove('encrypted-aes-256.pdf'));
      await chooseFiles(frame, [pdfFile('two.pdf', 1)]);
      await merge(frame);
      await check('result');
      await page.emulateMedia({ colorScheme: 'dark' });
      await check('result in dark colours');
      await press(ui.change);
      await check('files in dark colours');
    });

    test('never scrolls sideways, and on a wide screen not inside itself @cross', async ({
      page,
    }) => {
      for (const width of [320, 768, 1280]) {
        await page.setViewportSize({ width, height: 700 });
        const { frame } = await open(page);
        const expectFit = async (scrolls = false) => {
          await expect
            .poll(() =>
              frame
                .evaluate(() => {
                  const { scrollWidth, clientWidth, scrollHeight, clientHeight } =
                    document.documentElement;
                  return [scrollWidth - clientWidth, Math.max(0, scrollHeight - clientHeight)];
                })
                .then(([across = 0, down = 0]) => [across, scrolls ? 0 : down]),
            )
            .toEqual([0, 0]);
        };
        await expectFit();
        const long = 'a-very-long-file-name-without-any-space-in-it-'.repeat(4);
        await chooseFiles(frame, [
          pdfFile(`${long}.pdf`, 1),
          fixtureFile('encrypted-aes-256', `${long}2.pdf`),
          ...['a', 'b', 'c', 'd'].map((name) => pdfFile(`${name}.pdf`, 1)),
        ]);
        // Below one another, the options come after the page. Side by side, all is in view.
        await expectFit(width < 1280);
      }
    });
  });
}

/** The rest behaves the same in every language, so one of each is enough. */
const start = async (page: Page, locale: Locale = 'en') => {
  const frame = await openTool(page, mergePages.find((entry) => entry.locale === locale)?.path);
  return { frame, ui: controls(frame, locale) };
};

const rowOrder = (frame: Frame) => frame.locator('[data-file] [data-name]').allTextContents();

for (const locale of siteLocales) {
  test(`the empty frame in ${locale} fits its content exactly, at every width`, async ({
    page,
  }) => {
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const frame = await openTool(
        page,
        sitePages.find((one) => one.id === 'merge' && one.locale === locale)?.path,
      );
      const frameHeight = () =>
        page.evaluate(() => document.querySelector('#tool-frame iframe')?.clientHeight ?? 0);
      const content = () =>
        frame.evaluate(() => document.documentElement.getBoundingClientRect().height);
      // The frame must not resize itself into place, so this is measured at once.
      expect(
        Math.abs((await frameHeight()) - (await content())),
        `${String(width)} px`,
      ).toBeLessThan(1);
      await page.waitForTimeout(300);
      expect(
        Math.abs((await frameHeight()) - (await content())),
        `${String(width)} px`,
      ).toBeLessThan(1);

      // From the first file on, the frame has the height of the window, whatever the files hold.
      await chooseFiles(frame, [pdfFile('a.pdf', 1)]);
      await expect.poll(frameHeight).toBeGreaterThan(700);
      const height = await frameHeight();
      await chooseFiles(frame, [pdfFile('b.pdf', 40), pdfFile('c.pdf', 2)]);
      await expect(frame.locator('[data-file=ready]')).toHaveCount(3);
      expect(await frameHeight()).toBe(height);
    }
  });
}

test('the page around the tool does not jump while the tool is in use', async ({ page }) => {
  const { frame, ui } = await start(page);
  const heights: number[] = [];
  const height = () =>
    page.evaluate(() => document.querySelector('#tool-frame iframe')?.clientHeight ?? 0);
  const empty = await height();
  await chooseFiles(
    frame,
    ['a', 'b', 'c', 'd', 'e'].map((name) => pdfFile(`${name}.pdf`, 1)),
  );
  await expect.poll(height).toBeGreaterThan(empty);
  heights.push(await height());
  for (const name of ['a.pdf', 'b.pdf', 'c.pdf']) await press(ui.remove(name));
  await page.waitForTimeout(200);
  heights.push(await height());
  await merge(frame);
  await page.waitForTimeout(200);
  heights.push(await height());
  expect(new Set(heights).size).toBe(1);

  await press(ui.restart);
  await expect.poll(height).toBe(empty);
});

test('files can be dragged into another order @cross', async ({ page }) => {
  const { frame, ui } = await start(page);
  await chooseFiles(frame, [pdfFile('a.pdf', 1), pdfFile('b.pdf', 1), pdfFile('c.pdf', 1)]);
  // On a phone, the list starts below the first screen.
  await ui.rows.nth(2).evaluate((row) => {
    row.scrollIntoView({ block: 'end' });
  });
  const drag = async (from: number, to: number, end: 'drop' | 'escape') => {
    const source = await ui.rows.nth(from).locator('[data-handle]').boundingBox();
    const target = await ui.rows.nth(to).boundingBox();
    if (source === null || target === null) throw new Error('A row is not visible');
    await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
    await page.mouse.down();
    const y = to > from ? target.y + target.height - 4 : target.y + 4;
    await page.mouse.move(source.x + source.width / 2, y, { steps: 5 });
    await expect(ui.rows.nth(to)).toHaveAttribute('data-drop', to > from ? 'after' : 'before');
    if (end === 'escape') await page.keyboard.press('Escape');
    await page.mouse.up();
  };
  await drag(0, 2, 'drop');
  expect(await rowOrder(frame)).toEqual(['b.pdf', 'c.pdf', 'a.pdf']);
  await drag(2, 1, 'drop');
  expect(await rowOrder(frame)).toEqual(['b.pdf', 'a.pdf', 'c.pdf']);
  await drag(0, 1, 'escape');
  expect(await rowOrder(frame)).toEqual(['b.pdf', 'a.pdf', 'c.pdf']);
  await expect(ui.rows.first()).not.toHaveAttribute('data-drop');
});

test('files can be dropped and pasted anywhere in the tool @cross', async ({ page }) => {
  const { frame, ui } = await start(page);
  for (const type of ['drop', 'paste']) {
    await frame.evaluate((name) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(['x'], `${name}.pdf`, { type: 'application/pdf' }));
      const options = { bubbles: true, cancelable: true };
      const event =
        name === 'paste'
          ? // Firefox ignores files that are given to the constructor.
            Object.defineProperty(new ClipboardEvent(name, options), 'clipboardData', {
              value: transfer,
            })
          : new DragEvent(name, { ...options, dataTransfer: transfer });
      document.body.dispatchEvent(event);
    }, type);
  }
  await expect(ui.names).toHaveText(['drop.pdf', 'paste.pdf']);
});

test('a file that needs a password to open asks for it', async ({ page }) => {
  const { frame, ui } = await start(page);
  await chooseFiles(frame, [
    fixtureFile('encrypted-aes-256', 'locked.pdf'),
    fixtureFile('plain', 'plain.pdf'),
  ]);
  await expect(ui.start).toBeDisabled();
  await expect(frame.getByText(ui.t('files.fixFirst'))).toBeVisible();

  await ui.password('locked.pdf').fill('wrong');
  await page.keyboard.press('Enter');
  await expect(ui.rows.first()).toContainText(ui.t('password.wrong'));
  await expect(ui.password('locked.pdf')).toBeFocused();
  await expect(ui.password('locked.pdf')).toHaveAttribute('aria-invalid', 'true');
  await ui.password('locked.pdf').fill('secret');
  await page.keyboard.press('Enter');
  await expect(ui.rows.first()).toHaveAttribute('data-file', 'ready');
  await expect(ui.status).toHaveText(ui.t('files.unlocked', { name: 'locked.pdf' }));

  await merge(frame);
  expect(openPdf(await download(page, frame)).needsPassword()).toBe(false);
});

test('a file that opens freely is merged without asking, whatever limits its author set', async ({
  page,
}) => {
  const { frame, ui } = await start(page);
  await chooseFiles(frame, [
    fixtureFile('encrypted-owner-only', 'limited.pdf'),
    pdfFile('b.pdf', 1),
  ]);
  await expect(ui.rows.first()).toHaveAttribute('data-file', 'ready');
  await expect(frame.locator('input[type=password]')).toHaveCount(0);
  await merge(frame);
  const result = openPdf(await download(page, frame));
  // Nothing of the old limits is carried over.
  expect(result.needsPassword()).toBe(false);
  expect(result.getTrailer().get('Encrypt').isNull()).toBe(true);
  expect(result.countPages()).toBe(
    openPdf(fixtureFile('encrypted-owner-only').buffer).countPages() + 1,
  );
});

test('files that cannot be used are explained and can be removed', async ({ page }) => {
  const { frame, ui } = await start(page);
  await chooseFiles(frame, [
    pdfFile('one.pdf', 1),
    { ...pdfFile('text.pdf', 1), buffer: Buffer.from('not a document') },
    fixtureFile('damaged-truncated-in-dictionary', 'damaged.pdf'),
    pdfFile('two.pdf', 1),
  ]);
  await expect(ui.rows.nth(1)).toContainText(ui.t('error.unsupported-file'));
  await expect(ui.rows.nth(2)).toContainText(ui.t('error.corrupt'));
  await expect(ui.start).toBeDisabled();
  await press(ui.remove('text.pdf'));
  await press(ui.remove('damaged.pdf'));
  await merge(frame);

  await press(ui.restart);
  await expect(ui.rows).toHaveCount(0);
  await expect(ui.input).toBeFocused();
  await ui.input.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('x') });
  await expect(ui.status).toHaveText(ui.t('files.wrongType', { count: 1 }));
});

test('files above the limit are refused before anything reads them', async ({ page }) => {
  const { frame, ui } = await start(page);
  await frame.evaluate(() => {
    // Claims a size without needing the memory.
    const file = new File(['x'], 'huge.pdf', { type: 'application/pdf' });
    Object.defineProperty(file, 'size', { value: 500_000_001 });
    const transfer = new DataTransfer();
    Object.defineProperty(transfer, 'files', { value: [file] });
    document.body.dispatchEvent(
      Object.defineProperty(new DragEvent('drop', { bubbles: true }), 'dataTransfer', {
        value: transfer,
      }),
    );
  });
  await expect(ui.status).toContainText('500');
  await expect(ui.rows).toHaveCount(0);
  await expect(page.locator('#tool-frame iframe')).toHaveAttribute('data-status', 'error');
});

test('merging can be cancelled and started again while offline @cross', async ({ page }) => {
  let frame = page.mainFrame();
  let ui = controls(frame, 'en');
  let merged: Uint8Array = new Uint8Array();
  // Large enough to take a moment.
  const pages = (label: string) => pdfFile(`${label}.pdf`, 1500);
  await expectNoNetwork(page, {
    async load() {
      ({ frame, ui } = await start(page));
      await chooseFiles(frame, [pages('a'), pages('b')]);
    },
    async operate() {
      await press(ui.start);
      await expect(frame.getByRole('progressbar')).toBeVisible();
      await ui.cancel.click();
      await expect(ui.status).toHaveText(ui.t('progress.cancelled'));
      await expect(ui.names).toHaveText(['a.pdf', 'b.pdf']);
      // The engine starts again from what the page kept, and opens both files again.
      await merge(frame);
      merged = await download(page, frame);
    },
  });
  expect(openPdf(merged).countPages()).toBe(3000);
});

test('merging keeps the bookmarks of every file, and asks nothing about them', async ({ page }) => {
  const { frame } = await start(page);
  await chooseFiles(frame, [fixtureFile('structure'), pdfFile('second.pdf', 1)]);
  await expect(frame.locator('fieldset, input[type=radio]')).toHaveCount(0);
  await merge(frame);
  const titles = (pdf: mupdf.PDFDocument) => pdf.loadOutline()?.map(({ title }) => title);
  const kept = titles(openPdf(fixtureFile('structure').buffer));
  expect(kept?.length).toBeGreaterThan(0);
  expect(titles(openPdf(await download(page, frame)))).toEqual(kept);
});

test('a file name cannot disturb the direction of the text around it @cross', async ({ page }) => {
  const { frame, ui } = await start(page, 'ar');
  await chooseFiles(frame, [pdfFile('(1) report.pdf', 1), pdfFile('b.pdf', 1)]);
  await expect(ui.rows.first().locator('bdi[data-name]')).toHaveText('(1) report.pdf');
  // It starts on the same side as the size below it.
  const ends = await ui.rows.first().evaluate((row) =>
    ['[data-name]', '.hint bdi'].map((part) => {
      const text = document.createRange();
      text.selectNodeContents(row.querySelector(part) ?? row);
      return text.getBoundingClientRect().right;
    }),
  );
  expect(ends[0]).toBeCloseTo(ends[1] ?? 0, 0);
  await press(ui.moveDown('(1) report.pdf'));
  await expect(ui.status.locator('bdi').first()).toHaveText('(1) report.pdf');
  await expect(ui.remove('(1) report.pdf')).toHaveAccessibleName(
    ui.t('files.remove', { name: isolate('(1) report.pdf') }),
  );
});
