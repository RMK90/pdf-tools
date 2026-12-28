import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, isolate, locales, toolContent, type Locale } from '@pdf-tools/i18n';
import { boxedCases, boxedPdf } from '../fixtures/boxed.ts';
import {
  harderCases,
  hiddenCases,
  innocentCases,
  crossingPdf,
  SHOWN,
  signedPdf,
} from '../fixtures/hidden.ts';
import { chooseFiles, download, openTool, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { openPdf, press } from './pages-ui.ts';
import { toolLocales } from './site.ts';
import { filesFor } from './tool-files.ts';

/** What the pages of a file do not show, see docs/tools/inspect.md. */
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };

const files = [...hiddenCases, ...harderCases, ...innocentCases];
const pdfOf = (name: string, bytes = files.find((one) => one.name === name)?.make()) => {
  if (bytes === undefined) throw new Error(`No file "${name}"`);
  return { name: `${name}.pdf`, mimeType: 'application/pdf', buffer: Buffer.from(bytes) };
};

function controls(frame: Frame, locale: Locale) {
  const t = createTranslator(locale);
  const labels = toolContent['inspect']?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  const kind = (name: string) => frame.locator(`[data-kind-of="${name}"]`);
  return {
    t,
    start: frame.locator('[data-action=start]'),
    count: frame.getByRole('status').filter({ hasText: /\d/ }).first(),
    kind,
    tick: (name: string) => kind(name).locator('input[type=checkbox]'),
    marks: frame.locator('.stage .compare-mark'),
    removed: frame.locator('[data-removed] li'),
    lead: (name: string) => frame.locator(`[data-lead="${name}"]`),
    stays: frame.locator('[data-stays] li'),
    done: frame.getByRole('heading', { name: labels.done }),
  };
}
type Ui = ReturnType<typeof controls>;

const open = async (page: Page, locale: Locale = 'en') => {
  const path = toolPages.find((one) => one.id === 'inspect' && one.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
};
const textOf = (bytes: Uint8Array) => {
  const pdf = openPdf(bytes);
  return Array.from({ length: pdf.countPages() }, (_, page) =>
    pdf.loadPage(page).toStructuredText('').asText().replace(/\s+/g, ' ').trim(),
  );
};

for (const locale of toolLocales) {
  test(`${locale}: reports by itself and saves a copy, without any network activity @cross`, async ({
    page,
  }) => {
    let { frame, ui }: { frame: Frame; ui: Ui } = {
      frame: page.mainFrame(),
      ui: controls(page.mainFrame(), locale),
    };
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
        await chooseFiles(frame, filesFor('inspect'));
      },
      async operate() {
        await expect(ui.count).toHaveText(ui.t('inspect.count', { count: 7 }), WORK);
        await expect(ui.kind('hidden-text')).toContainText('Lowest price 4200');
        await expect(ui.kind('web-links')).toContainText('https://example.com/offer');
        await press(ui.start);
        await expect(ui.done).toBeFocused(WORK);
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    await expect(ui.removed).toHaveCount(6);
    // What nobody ticked is still there, and the result says so.
    await expect(ui.stays).toHaveText([/: 1$/, /: 1$/]);
    await expect(resultLink(frame)).toHaveAttribute('download', 'offer-clean.pdf');
    const bytes = await download(page, frame);
    expect(textOf(bytes)).toEqual([SHOWN, `${SHOWN} Printed very pale`]);
    expect(bytes.toString('latin1')).not.toMatch(/Miriam|Reviewer|notes\.txt|JavaScript/);
    // Links stay unless somebody asks.
    expect(openPdf(bytes).loadPage(1).getLinks()).toHaveLength(1);
  });

  for (const size of [WIDE, PHONE]) {
    test(`first visit, ${locale}, ${String(size.width)}: a file, one button, and nothing in the way`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await chooseFiles(frame, filesFor('inspect'));
      await expect(ui.count).toHaveText(ui.t('inspect.count', { count: 7 }), WORK);
      await expect(ui.count).toBeInViewport();
      await expect(ui.start).toBeInViewport();
      await expect(ui.start).toBeEnabled();
      // The defaults of the study.
      const ticks = await frame
        .locator('[data-kind-of] input[type=checkbox]')
        .evaluateAll((all) =>
          all.map((one) => [(one as HTMLInputElement).name, (one as HTMLInputElement).checked]),
        );
      expect(Object.fromEntries(ticks)).toEqual({
        'covered-text': true,
        'hidden-text': true,
        comments: true,
        properties: true,
        attachments: true,
        scripts: true,
        'web-links': false,
        'faint-text': false,
      });
      // A click leads to the place.
      await press(ui.kind('covered-text').getByRole('button').first());
      await expect(ui.marks).toHaveCount(1, WORK);
      await expect(ui.marks).toBeInViewport();
      await expect(
        frame.getByText(ui.t('stage.page', { page: 2, total: 2 }), { exact: true }),
      ).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
      await press(ui.start);
      await expect(ui.done).toBeFocused(WORK);
    });
  }
}

test('with nothing found it says what it looked for, and what it cannot find', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [pdfOf('plain')]);
  await expect(ui.count).toHaveText(ui.t('inspect.none', { count: 14 }), WORK);
  await expect(frame.getByText(ui.t('inspect.cannot.pictures'))).toBeVisible();
  await expect(frame.locator('.inspect-group .inspect-plain').first().locator('li')).toHaveCount(
    14,
  );
  await expect(ui.start).toBeDisabled();
  await expect(frame.locator('.start-says')).toHaveText(ui.t('inspect.nothing'));
});

test('a tick decides what goes, also with the keyboard alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, filesFor('inspect'));
  await expect(ui.start).toBeEnabled(WORK);
  for (const name of [
    'covered-text',
    'hidden-text',
    'comments',
    'attachments',
    'scripts',
    'properties',
  ]) {
    await ui.tick(name).focus();
    await page.keyboard.press('Space');
    await expect(ui.tick(name)).not.toBeChecked();
  }
  await expect(ui.start).toBeDisabled();
  await ui.tick('faint-text').focus();
  await page.keyboard.press('Space');
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(ui.done).toBeFocused(WORK);
  await expect(ui.removed).toHaveCount(1);
  const bytes = await download(page, frame);
  expect(textOf(bytes)).toEqual([`${SHOWN} Lowest price 4200`, `${SHOWN} Contact Miriam Haddad`]);
  expect(openPdf(bytes).getTrailer().get('Root', 'OpenAction', 'JS').isNull()).toBe(false);
});

test('the report can be copied as text @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, filesFor('inspect'));
  await expect(ui.start).toBeEnabled(WORK);
  await frame.evaluate(() => {
    window.addEventListener('copy', (event) => {
      document.body.dataset['copied'] = event.clipboardData?.getData('text/plain') ?? '';
    });
  });
  await press(frame.getByRole('button', { name: ui.t('inspect.copy') }));
  await expect(frame.getByText(ui.t('text.copied'), { exact: true })).toBeVisible();
  const copied = await frame.evaluate(() => document.body.dataset['copied'] ?? '');
  for (const text of [
    ui.t('inspect.count', { count: 7 }),
    `- ${isolate('Lowest price 4200')} [${ui.t('compare.onPage', { page: 1 })}]`,
    'https://example.com/offer',
    ui.t('inspect.cannot.pictures'),
  ])
    expect(copied).toContain(text);
});

test('a signed file: the copy says that it is not signed any more', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [pdfOf('signed', signedPdf(false, true))]);
  await expect(frame.getByText(ui.t('inspect.signed'))).toBeVisible(WORK);
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  await expect(frame.getByText(ui.t('redact.signed'))).toBeVisible();
});

test('text that makes a scan searchable stays, unless somebody asks', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [pdfOf('scan-with-text-layer')]);
  await expect(ui.kind('scan-text')).toBeVisible(WORK);
  await expect(ui.tick('scan-text')).not.toBeChecked();
  await expect(ui.kind('scan-text')).toContainText(ui.t('inspect.scanNote'));
});

for (const size of [WIDE, PHONE])
  test(`each kind in the first row leads to its place, ${String(size.width)} @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const { frame, ui } = await open(page);
    await chooseFiles(frame, filesFor('inspect'));
    await expect(ui.count).toHaveText(ui.t('inspect.count', { count: 7 }), WORK);
    const row = frame.locator('.inspect-kinds button');
    expect(await row.count()).toBe(await frame.locator('[data-kind-of]').count());
    await press(ui.lead('faint-text'));
    await expect(ui.kind('faint-text')).toBeFocused();
    await expect(ui.kind('faint-text')).toBeInViewport();
  });

test('a kind in a closed part opens it, and a property that tells nothing is folded', async ({
  page,
}) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [pdfOf('crossing', crossingPdf())]);
  await expect(ui.kind('properties')).toContainText('Miriam Haddad', WORK);
  await expect(ui.kind('properties')).not.toContainText('Trapped');
  await press(ui.kind('properties').getByRole('button'));
  await expect(ui.kind('properties')).toContainText('Trapped');
});

test('without a copy it names the kind and the page, and one press keeps that kind @cross', async ({
  page,
}) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [pdfOf('crossing', crossingPdf())]);
  await expect(ui.start).toBeEnabled(WORK);
  await press(ui.start);
  const labels = toolContent['inspect']?.labels.en.options;
  const kind = labels?.['hidden-text']?.label ?? '';
  await expect(frame.getByText(ui.t('inspect.changedBy', { page: 1, kind }))).toBeVisible(WORK);
  await press(frame.locator('[data-action=keep]'));
  await expect(ui.done).toBeFocused(WORK);
  await expect(ui.stays).toHaveText([`${kind}: 1`]);
  await expect(ui.removed).toHaveCount(1);
});

test('words under a box that fits them tightly are shown whole, with what that means', async ({
  page,
}) => {
  const { frame, ui } = await open(page);
  const [one] = boxedCases;
  if (one === undefined) throw new Error('No case');
  await chooseFiles(frame, [pdfOf('boxed', boxedPdf(one).bytes)]);
  await expect(ui.count).toHaveText(ui.t('inspect.count', { count: 1 }), WORK);
  await expect(ui.kind('covered-text')).toContainText(one.text);
  await expect(ui.kind('covered-text')).toContainText(ui.t('inspect.coveredNote'));
});
