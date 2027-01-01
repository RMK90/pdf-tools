import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, isolate, toolContent, type Locale } from '@pdf-tools/i18n';
import { damageCases } from '../fixtures/damage-cases.ts';
import { chooseFiles, fixtureFile, openTool, pdfFile, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press } from './pages-ui.ts';
import { config, toolLocales } from './site.ts';

/** Bringing back damaged files, see docs/tools/repair.md. */
const both = toolLocales;
const WORK = { timeout: 30_000 };

const damaged = (name: string, fileName = 'broken.pdf') => {
  const found = damageCases().find((item) => item.name === name);
  if (found === undefined) throw new Error(`There is no case "${name}"`);
  return { name: fileName, mimeType: 'application/pdf', buffer: Buffer.from(found.file) };
};
const pathOf = (id: string, locale: Locale) =>
  toolPages.find((item) => item.id === id && item.locale === locale)?.path;

function controls(frame: Frame, locale: Locale) {
  const t = createTranslator(locale);
  const labels = toolContent['repair']?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  return {
    t,
    labels,
    start: frame.locator('[data-action=start]'),
    result: frame.locator('.job'),
    heading: (outcome: 'sound' | 'whole' | 'partly' | 'nothing') =>
      frame.getByRole('heading', { name: t(`repair.title.${outcome}`), exact: true }),
  };
}

async function open(page: Page, locale: Locale = 'en') {
  const frame = await openTool(page, pathOf('repair', locale));
  return { frame, ui: controls(frame, locale) };
}

for (const locale of both) {
  test(`${locale}: a file comes back with all its pages, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
        await chooseFiles(frame, [damaged('catalogue lost')]);
      },
      async operate() {
        await press(ui.start);
        await expect(ui.heading('whole')).toBeFocused(WORK);
        const { name, bytes } = await download(page, resultLink(frame));
        expect(name).toBe('broken-repaired.pdf');
        expect(openPdf(bytes).countPages()).toBe(10);
        expect(openPdf(bytes).wasRepaired()).toBe(false);
      },
    });
  });

  test(`${locale}: says which pages came back empty and which pictures are lost`, async ({
    page,
  }) => {
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [damaged('cut in half')]);
    await press(ui.start);
    await expect(ui.heading('partly')).toBeVisible(WORK);
    await expect(ui.result).toContainText(ui.t('repair.partly', { count: 10 }));
    await expect(ui.result).toContainText(
      ui.t('repair.empty', { count: 5, pages: isolate('6-10') }),
    );
    await expect(ui.result).toContainText(
      ui.t('repair.pictures', { count: 1, pages: isolate('5') }),
    );
    await expect(ui.result).not.toContainText(ui.t('repair.order'));
    await expect(resultLink(frame)).toBeVisible();
  });

  test(`${locale}: hands nothing over when nothing came back, and says why`, async ({ page }) => {
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [damaged('packed file, 90% of it')]);
    await press(ui.start);
    await expect(ui.heading('nothing')).toBeFocused(WORK);
    await expect(ui.result).toContainText(ui.t('repair.end-missing'));
    await expect(frame.locator('a[download]')).toHaveCount(0);

    // Back to the list with the other kind.
    await press(frame.getByRole('button', { name: ui.t('result.restart'), exact: true }));
    await chooseFiles(frame, [damaged('only the header')]);
    await press(ui.start);
    await expect(ui.result).toContainText(ui.t('repair.unreadable'), WORK);
  });

  test(`${locale}: another tool that cannot open a damaged file leads to this one`, async ({
    page,
  }) => {
    const frame = await openTool(page, pathOf('split', locale));
    const hint = page.locator('[data-damaged]');
    await expect(hint).toBeHidden();
    await chooseFiles(frame, [damaged('truncated-in-dictionary')]);
    const name = toolContent['repair']?.page[locale].h1 ?? '';
    const link = hint.getByRole('link', { name });
    await expect(link).toBeVisible();
    // The words come with the failure. They are not in the page before.
    await expect(hint).toHaveText(createTranslator(locale)('tool.tryRepair', { page: name }));
    // A file that is sound takes the hint away.
    await frame.locator('input[type=file]').setInputFiles([pdfFile('good.pdf', 1)]);
    await expect(hint).toBeHidden();
    await frame.locator('input[type=file]').setInputFiles([damaged('truncated-in-dictionary')]);
    await link.click();
    await expect(page).toHaveURL(config.origins.shell + encodeURI(pathOf('repair', locale) ?? ''));
  });

  test(`${locale}: no accessibility problems, and fits the narrowest phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [damaged('cut in half')]);
    await press(ui.start);
    await expect(ui.heading('partly')).toBeVisible(WORK);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
    const sideways = await frame.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sideways).toBe(0);
  });
}

test('a file that is not damaged is left alone, and nothing is offered', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [fixtureFile('structure')]);
  await press(ui.start);
  await expect(ui.heading('sound')).toBeFocused(WORK);
  await expect(ui.result).toContainText(ui.t('repair.sound'));
  await expect(frame.locator('a[download]')).toHaveCount(0);
  await press(frame.getByRole('button', { name: ui.t('result.change'), exact: true }));
  await expect(ui.start).toBeFocused();
});

test('says that the order may be wrong when the list of pages was lost', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [damaged('list of pages lost')]);
  await press(ui.start);
  await expect(ui.heading('partly')).toBeVisible(WORK);
  await expect(ui.result).toContainText(ui.t('repair.order'));
});

test('a damaged file with a password asks for it, by keyboard, and keeps it @cross', async ({
  page,
}) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [damaged('locked, wrong offsets', 'locked.pdf')]);
  await expect(ui.start).toBeDisabled();
  await frame.getByLabel(ui.t('password.label', { name: 'locked.pdf' })).focus();
  await page.keyboard.type('secret');
  await page.keyboard.press('Enter');
  await expect(ui.start).toBeEnabled(WORK);
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(ui.heading('whole')).toBeFocused(WORK);
  const { bytes } = await download(page, resultLink(frame));
  expect(openPdf(bytes).needsPassword()).toBe(true);
  expect(openPdf(bytes).authenticatePassword('secret')).not.toBe(0);
});
