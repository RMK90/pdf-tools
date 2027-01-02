import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, locales, toolContent, type Locale } from '@pdf-tools/i18n';
import { unzipSync } from 'fflate';
import { fixture } from '../fixtures/index.ts';
import { chooseFiles, openTool, pdfFile, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, tick } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** One sequence of numbers over several files, see docs/tools/stamps.md. */
const both = toolLocales;
const WORK = { timeout: 30_000 };

function controls(frame: Frame, locale: Locale) {
  const labels = toolContent['bates']?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  const text = (name: string) => labels.options[name]?.label ?? '';
  return {
    t: createTranslator(locale),
    start: frame.locator('[data-action=start]'),
    stage: frame.locator('.stage'),
    shown: frame.locator('[data-stamp]'),
    /** What the list says about each file, without the marks that keep directions apart. */
    numbers: async () =>
      (await frame.locator('[data-numbers]').allInnerTexts()).map((said) =>
        said.replace(/[\u2066-\u2069]/g, '').trim(),
      ),
    field: (name: string) => frame.getByLabel(text(name), { exact: true }),
    choice: (name: string, choice: string) =>
      frame
        .getByRole('radiogroup', { name: text(name), exact: true })
        // Places on a page are no row of words.
        .or(frame.getByRole('group', { name: text(name), exact: true }))
        .getByRole('radio', { name: labels.options[name]?.choices?.[choice] ?? '', exact: true }),
  };
}

const start = async (page: Page, locale: Locale = 'en') => {
  const path = toolPages.find((item) => item.id === 'bates' && item.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
};

/** The text of every page of a file. */
const textsOf = (bytes: Uint8Array) => {
  const pdf = openPdf(bytes);
  return Array.from({ length: pdf.countPages() }, (_, page) =>
    pdf.loadPage(page).toStructuredText('').asText(),
  );
};

for (const locale of both) {
  test(`${locale}: numbers go on from file to file, without any network activity @cross`, async ({
    page,
  }) => {
    let { frame, ui } = { frame: page.mainFrame(), ui: controls(page.mainFrame(), locale) };
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await start(page, locale));
        await chooseFiles(frame, [pdfFile('one.pdf', 3), pdfFile('two.pdf', 1)]);
        await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
      },
      async operate() {
        await ui.field('prefix').fill('ABC-');
        await ui.field('start').fill('99');
        await ui.field('length').fill('4');
        await ui.field('length').blur();
        const range = ui.t('bates.range', { first: 'ABC-0099', last: 'ABC-0101' });
        expect(await ui.numbers()).toEqual([range, 'ABC-0102']);
        await expect(ui.shown).toHaveCount(1);
        await press(ui.start);
        await expect(resultLink(frame)).toBeVisible(WORK);
        const { name, bytes } = await download(page, resultLink(frame));
        expect(name).toBe('numbered-files.zip');
        const files = Object.entries(unzipSync(bytes)).map(([file, data]) => [file, textsOf(data)]);
        expect(files).toEqual([
          ['one-numbered.pdf', ['0099', '0100', '0101'].map(containing)],
          ['two-numbered.pdf', [containing('0102')]],
        ]);
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
  });

  test(`${locale}: no accessibility problems, and fits the narrowest phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const { frame, ui } = await start(page, locale);
    await chooseFiles(frame, [pdfFile('one.pdf', 3), pdfFile('two.pdf', 1)]);
    await ui.field('prefix').fill('A-LONG-TEXT-IN-FRONT-OF-THE-NUMBER-1234-');
    await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    const sideways = await frame.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sideways).toBe(0);
  });
}

const containing = (number: string): unknown => expect.stringContaining(`ABC-${number}`);

test('the order of the list decides, and the preview shows the first file', async ({ page }) => {
  const { frame, ui } = await start(page);
  await chooseFiles(frame, [pdfFile('one.pdf', 3), pdfFile('two.pdf', 1)]);
  const said = (name: string) =>
    frame.getByText(ui.t('stamp.firstFile', { name: `\u2068${name}\u2069` }));
  await expect(said('one.pdf')).toBeVisible(WORK);
  await press(frame.getByRole('button', { name: /^Move .*two\.pdf.* up$/ }));
  await expect(said('two.pdf')).toBeVisible();
  expect(await ui.numbers()).toEqual(['000001', '000002 to 000004']);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  await expect(ui.shown).toHaveCount(1);
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  const files = unzipSync((await download(page, resultLink(frame))).bytes);
  expect(Object.keys(files)).toEqual(['two-numbered.pdf', 'one-numbered.pdf']);
  expect(textsOf(files['one-numbered.pdf'] ?? new Uint8Array())[0]).toContain('000002');
});

test('one file comes as a PDF, and one with a password is asked for and keeps it', async ({
  page,
}) => {
  const { frame, ui } = await start(page);
  const buffer = Buffer.from(fixture('encrypted-aes-256').make());
  await frame
    .locator('input[type=file]')
    .setInputFiles([{ name: 'locked.pdf', mimeType: 'application/pdf', buffer }]);
  const { password } = fixture('encrypted-aes-256');
  await frame.locator('input[type=password]').fill(password ?? '');
  await press(frame.getByRole('button', { name: ui.t('password.submit') }));
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  await tick(ui.choice('position', 'top-left'));
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  const { name, bytes } = await download(page, resultLink(frame));
  expect(name).toBe('locked-numbered.pdf');
  expect(bytes.toString('latin1')).toContain('/Encrypt');
});
