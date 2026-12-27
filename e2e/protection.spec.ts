import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import { AWKWARD_PASSWORD, fixture } from '../fixtures/index.ts';
import { chooseFiles, fixtureFile, openTool, pdfFile, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Locking and unlocking, see docs/tools/protection.md. */
const both = toolLocales;
/** Keys of AES-256 are slow to make by design. */
const WORK = { timeout: 30_000 };

function controls(frame: Frame, locale: Locale, id: string) {
  const t = createTranslator(locale);
  const labels = toolContent[id]?.labels[locale];
  if (labels === undefined) throw new Error(`The tool "${id}" has no texts`);
  const box = (name: string) => frame.getByRole('checkbox', { name, exact: true });
  return {
    t,
    labels,
    start: frame.locator('[data-action=start]'),
    first: frame.getByLabel(t('newPassword.label'), { exact: true }),
    again: frame.getByLabel(t('newPassword.again'), { exact: true }),
    show: box(t('newPassword.show')),
    option: (name: string) => box(labels.options[name]?.label ?? ''),
    note: frame.locator('.new-password [aria-live]'),
    old: (name: string) => frame.getByLabel(t('password.label', { name })),
    openIt: frame.getByRole('button', { name: t('password.submit'), exact: true }),
    result: frame.locator('.job'),
  };
}

async function open(page: Page, id: string, locale: Locale = 'en') {
  const path = toolPages.find((item) => item.id === id && item.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale, id) };
}

function seen(bytes: Uint8Array, password: string) {
  const pdf = openPdf(bytes);
  return {
    needsPassword: pdf.needsPassword(),
    opens: pdf.authenticatePassword(password) !== 0,
    prints: pdf.hasPermission('print'),
    copies: pdf.hasPermission('copy'),
    refusesOthers: openPdf(bytes).authenticatePassword('wrong') === 0,
  };
}

for (const locale of both) {
  test(`${locale}: a file is locked with a password, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale, 'protect');
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, 'protect', locale));
        await chooseFiles(frame, [pdfFile('report.pdf', 2)]);
      },
      async operate() {
        await ui.first.fill(AWKWARD_PASSWORD);
        await ui.again.fill(AWKWARD_PASSWORD);
        await press(ui.option('noPrinting'));
        await press(ui.start);
        await expect(resultLink(frame)).toBeVisible(WORK);
        const { name, bytes } = await download(page, resultLink(frame));
        expect(name).toBe('report-protected.pdf');
        expect(seen(bytes, AWKWARD_PASSWORD)).toEqual({
          needsPassword: true,
          opens: true,
          prints: false,
          copies: true,
          refusesOthers: true,
        });
        // The password is nowhere on the page any more, also not when going back.
        const holds = () =>
          frame.evaluate(
            (password) =>
              document.documentElement.outerHTML.includes(password) ||
              [...document.querySelectorAll('input')].some(({ value }) => value === password),
            AWKWARD_PASSWORD,
          );
        expect(await holds()).toBe(false);
        await press(frame.getByRole('button', { name: ui.t('result.change') }));
        await expect(ui.first).toHaveValue('');
        expect(await holds()).toBe(false);
      },
    });
  });

  test(`${locale}: a password that is known is removed, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale, 'unlock');
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, 'unlock', locale));
        await chooseFiles(frame, [fixtureFile('encrypted-aes-256', 'locked.pdf')]);
      },
      async operate() {
        // One step: the field and the main button, which goes to the field while that is empty.
        await expect(ui.openIt).toHaveCount(0);
        await expect(frame.locator('.start-says')).toHaveText(ui.t('password.enter'));
        await press(ui.start);
        await expect(ui.old('locked.pdf')).toBeFocused();
        await ui.old('locked.pdf').fill('wrong');
        await press(ui.start);
        await expect(frame.locator('.password')).toContainText(ui.t('password.wrong'), WORK);
        await ui.old('locked.pdf').fill('secret');
        await press(ui.start);
        await expect(ui.result).toContainText(ui.t('unlock.password'), WORK);
        const { name, bytes } = await download(page, resultLink(frame));
        expect(name).toBe('locked-unlocked.pdf');
        expect(openPdf(bytes).needsPassword()).toBe(false);
      },
    });
  });

  for (const id of ['protect', 'unlock']) {
    test(`${id}, ${locale}: no accessibility problems, and fits the narrowest phone`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const { frame, ui } = await open(page, id, locale);
      await chooseFiles(frame, [fixtureFile('encrypted-owner-only', 'a.pdf')]);
      if (id === 'protect') await press(ui.start);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map(({ id: rule, nodes }) => [rule, nodes.map((node) => node.html)]),
      ).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
    });
  }
}

test('a password has to be there, fit, and be typed twice alike', async ({ page }) => {
  const { frame, ui } = await open(page, 'protect');
  await chooseFiles(frame, [pdfFile('report.pdf', 1)]);
  await press(ui.start);
  await expect(ui.note).toHaveText(ui.t('newPassword.empty'));
  await expect(ui.first).toBeFocused();
  await ui.first.fill('secret');
  await expect(ui.note).toHaveText(ui.t('newPassword.note'));
  await ui.again.fill('Secret');
  await press(ui.start);
  await expect(ui.note).toHaveText(ui.t('newPassword.different'));
  await expect(ui.again).toBeFocused();
  for (const field of [ui.first, ui.again]) await field.fill('ك'.repeat(64));
  await press(ui.start);
  await expect(ui.note).toHaveText(ui.t('newPassword.long'));
  // What was typed can be looked at.
  await expect(ui.first).toHaveAttribute('type', 'password');
  await press(ui.show);
  await expect(ui.first).toHaveAttribute('type', 'text');
  await expect(resultLink(frame)).toHaveCount(0);
});

test('limits go without a password, and a free file comes back as it was', async ({ page }) => {
  const { frame, ui } = await open(page, 'unlock');
  await chooseFiles(frame, [fixtureFile('encrypted-owner-only', 'limited.pdf')]);
  await press(ui.start);
  await expect(ui.result).toContainText(ui.t('unlock.limits'), WORK);
  const free = openPdf((await download(page, resultLink(frame))).bytes);
  expect((['print', 'copy', 'edit'] as const).every((what) => free.hasPermission(what))).toBe(true);

  await press(frame.getByRole('button', { name: ui.t('result.restart') }));
  await chooseFiles(frame, [fixtureFile('plain')]);
  await press(ui.start);
  await expect(ui.result).toContainText(ui.t('unlock.nothing'), WORK);
  const { bytes } = await download(page, resultLink(frame));
  expect(new Uint8Array(bytes)).toEqual(fixture('plain').make());
});

test('a file is locked and unlocked again with the keyboard alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page, 'protect');
  await chooseFiles(frame, [pdfFile('report.pdf', 1)]);
  await ui.first.focus();
  await page.keyboard.type('two words');
  await page.keyboard.press('Tab');
  await expect(ui.again).toBeFocused();
  await page.keyboard.type('two words');
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeFocused(WORK);
  const { bytes } = await download(page, resultLink(frame));
  expect(seen(bytes, 'two words')).toMatchObject({ needsPassword: true, opens: true });

  const other = await open(page, 'unlock');
  await chooseFiles(other.frame, [
    { name: 'again.pdf', mimeType: 'application/pdf', buffer: Buffer.from(bytes) },
  ]);
  await other.ui.old('again.pdf').focus();
  await page.keyboard.type('two words');
  await page.keyboard.press('Enter');
  await expect(other.ui.result).toContainText(other.ui.t('unlock.password'), WORK);
});
