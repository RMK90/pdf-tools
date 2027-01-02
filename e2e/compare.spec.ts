import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, locales, type Locale } from '@pdf-tools/i18n';
import { comparedContracts, comparedPdf } from '../fixtures/compare.ts';
import { chooseFiles, openTool, pdfFile, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { press } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Two versions of a file, see docs/tools/compare.md. */
const both = toolLocales;
const WORK = { timeout: 30_000 };

const asFile = (name: string, bytes: Uint8Array) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(bytes),
});
const contracts = () => {
  const [before, after] = comparedContracts();
  return [asFile('old.pdf', before), asFile('new.pdf', after)];
};

function controls(frame: Frame, locale: Locale) {
  const t = createTranslator(locale);
  const button = (name: string) => frame.getByRole('button', { name, exact: true });
  return {
    t,
    start: frame.locator('[data-action=start]'),
    rows: frame.getByRole('list', { name: t('compare.list') }).getByRole('listitem'),
    step: frame.locator('[data-step]'),
    next: button(t('compare.next')),
    previous: button(t('compare.previous')),
    larger: button(t('compare.larger')),
    /** One side: 'before' or 'after'. */
    page: (side: string) => frame.locator(`[data-of=${side}]`),
    show: (side: 'before' | 'after') =>
      frame.getByRole('radio', { name: t(`compare.${side}`), exact: true }),
  };
}

const open = async (page: Page, locale: Locale = 'en') => {
  const path = toolPages.find((item) => item.id === 'compare' && item.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
};
const plain = (texts: readonly string[]) =>
  texts.map((text) =>
    text
      .replace(/[\u2066-\u2069]/g, '')
      .split('\n')[0]
      ?.trim(),
  );

for (const locale of both) {
  test(`${locale}: the differences are listed and marked, without any network activity @cross @smoke`, async ({
    page,
  }) => {
    let { frame, ui } = { frame: page.mainFrame(), ui: controls(page.mainFrame(), locale) };
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
        await chooseFiles(frame, contracts());
      },
      async operate() {
        await press(ui.start);
        const title = ui.t('compare.title.different', { count: 4 });
        await expect(frame.getByRole('heading', { name: title })).toBeFocused(WORK);
        const { t } = ui;
        expect(plain(await ui.rows.locator('button > span:first-child').allInnerTexts())).toEqual([
          t('compare.changed', { before: '350', after: '390' }),
          t('compare.added', { after: 'Pets are not allowed.' }),
          t('compare.picture'),
          t('compare.pageAdded'),
        ]);
        await expect(ui.step).toHaveText(t('compare.step', { number: 1, total: 4 }));
        await expect(ui.page('after').locator('[data-drawn=true]')).toBeVisible(WORK);
        await expect(ui.page('after').locator('.compare-mark')).toHaveCount(3);
        await press(ui.next);
        await press(ui.next);
        await press(ui.next);
        await expect(ui.step).toHaveText(t('compare.step', { number: 4, total: 4 }));
        await expect(ui.next).toHaveAttribute('aria-disabled', 'true');
        await expect(ui.page('before').getByText(t('compare.noPage'))).toBeAttached();
        await press(ui.rows.first().getByRole('button'));
        await expect(ui.step).toHaveText(t('compare.step', { number: 1, total: 4 }));
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
  });

  test(`${locale}: on a narrow phone one side shows at a time, without accessibility problems`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, contracts());
    await press(ui.start);
    await expect(ui.page('after')).toBeVisible(WORK);
    await expect(ui.page('before')).toBeHidden();
    await expect(ui.page('after').locator('[data-drawn=true]')).toBeVisible(WORK);
    await press(ui.show('before'));
    await expect(ui.page('before')).toBeVisible();
    await expect(ui.page('after')).toBeHidden();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    const sideways = await frame.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sideways).toBe(0);
    // New words are only on the other side, which then shows by itself.
    await press(ui.next);
    await expect(ui.page('after')).toBeVisible();
  });
}

test('the mark is where the word is, and stays in sight when the pages get larger', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  const { frame, ui } = await open(page);
  await chooseFiles(frame, contracts());
  await press(ui.start);
  const stage = ui.page('after').locator('.stage');
  const mark = ui.page('after').locator('[data-active=true]');
  await expect(stage).toHaveAttribute('data-drawn', 'true', WORK);
  const shares = async () => {
    const [outer, inner] = [await stage.boundingBox(), await mark.boundingBox()];
    if (outer === null || inner === null) throw new Error('Nothing to see');
    return [(inner.x - outer.x) / outer.width, (inner.y - outer.y) / outer.height];
  };
  const [x = 0, y = 0] = await shares();
  // "390" on the first line.
  expect(x).toBeGreaterThan(0.3);
  expect(x).toBeLessThan(0.36);
  expect(y).toBeLessThan(0.09);
  await press(ui.larger);
  await press(ui.larger);
  await press(ui.next);
  await press(ui.next);
  await expect
    .poll(async () => {
      const box = await ui.page('after').locator('.stage-scroller').boundingBox();
      const seen = await mark.boundingBox();
      if (box === null || seen === null) return false;
      return seen.y >= box.y && seen.y + seen.height <= box.y + box.height && seen.x >= box.x;
    })
    .toBe(true);
});

test('two files that are the same say so, and the frame is as high as with differences', async ({
  page,
}) => {
  const { frame, ui } = await open(page);
  /** Of the frame, and of everything in it. */
  const heights = async () => [
    await page.locator('#tool-frame iframe').evaluate((element) => element.clientHeight),
    await frame.evaluate(() => document.documentElement.scrollHeight),
  ];
  const heightWith = async (files: Parameters<typeof chooseFiles>[1]) => {
    await chooseFiles(frame, files);
    await press(ui.start);
    await expect(ui.page('after').locator('[data-drawn=true]')).toBeAttached(WORK);
    const height = await heights();
    await press(frame.getByRole('button', { name: ui.t('result.restart') }));
    return height;
  };
  const different = await heightWith(contracts());
  const [same] = comparedContracts();
  await chooseFiles(frame, [asFile('a.pdf', same), asFile('b.pdf', same)]);
  await press(ui.start);
  await expect(frame.getByRole('heading', { name: ui.t('compare.title.same') })).toBeFocused(WORK);
  await expect(ui.rows).toHaveCount(0);
  await expect(ui.page('after').locator('[data-drawn=true]')).toBeAttached(WORK);
  expect(await heights()).toEqual(different);
});

for (const [width, height] of [
  [1280, 900],
  [390, 844],
] as const) {
  test(`two named places, each with its own button, at ${String(width)}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const { frame, ui } = await open(page);
    const place = (version: string) => frame.locator(`[data-place=${version}]`);
    const choose = (version: string, name: string) =>
      place(version)
        .locator('input[type=file]')
        .setInputFiles([pdfFile(name, 2)]);
    const names = () =>
      Promise.all(
        ['older', 'newer'].map(async (version) =>
          (await place(version).locator('[data-name]').allInnerTexts()).join(),
        ),
      );
    await expect(place('older')).toContainText(ui.t('compare.older'));
    await expect(place('newer')).toContainText(ui.t('compare.newer'));

    // The newer one first.
    await choose('newer', 'new.pdf');
    await expect(frame.locator('.start-says')).toHaveText(ui.t('compare.needsOlder'));
    expect(await names()).toEqual(['', 'new.pdf']);
    await expect(ui.start).toBeDisabled();
    await choose('older', 'old.pdf');
    await expect.poll(names).toEqual(['old.pdf', 'new.pdf']);
    await expect(ui.start).toBeEnabled(WORK);

    // Both first pages beside one another, and no way through pages or to more files.
    const pages = frame.locator('.compare-place .stage canvas');
    await expect(pages).toHaveCount(2, WORK);
    const boxes = await Promise.all([pages.nth(0).boundingBox(), pages.nth(1).boundingBox()]);
    expect(boxes[0]?.y).toBeCloseTo(boxes[1]?.y ?? 0, 0);
    await expect(pages.first()).toBeInViewport({ ratio: 1 });
    await expect(frame.getByText(ui.t('files.addMore'))).toHaveCount(0);
    await expect(ui.start).toBeInViewport({ ratio: 1 });

    await press(frame.locator('[data-swap]'));
    await expect.poll(names).toEqual(['new.pdf', 'old.pdf']);
    // One is changed, and one is taken out.
    await choose('older', 'other.pdf');
    await expect.poll(names).toEqual(['other.pdf', 'old.pdf']);
    await press(place('older').locator('[data-remove]'));
    await expect.poll(names).toEqual(['', 'old.pdf']);
    await expect(ui.start).toBeDisabled();
  });
}

test('scans are compared by their look, and that is said', async ({ page }) => {
  const { frame, ui } = await open(page);
  const scan = (x: number) => comparedPdf([{ lines: [], area: [x, 100, 100, 100] }]);
  await chooseFiles(frame, [asFile('a.pdf', scan(100)), asFile('b.pdf', scan(300))]);
  await press(ui.start);
  await expect(frame.getByText(ui.t('compare.textless'))).toBeVisible(WORK);
  await expect(ui.rows).toHaveCount(2);
});
