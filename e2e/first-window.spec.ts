import { expect, test, type Locator } from '@playwright/test';
import { createTranslator, toolContent } from '@pdf-tools/i18n';
import { chooseFiles, openTool, toolPages } from './frame.ts';
import { measured } from './measure-step.ts';
import { filesFor } from './tool-files.ts';

/** What people see of every tool without scrolling (SPECS.md 11.2), see docs/tools/workspace.md. */
const windows = [
  { width: 1280, height: 900, toolBy: 290 },
  { width: 390, height: 844, toolBy: 350 },
];
const WORK = { timeout: 30_000 };
const inEnglish = toolPages.filter(({ locale }) => locale === 'en');
const some = toolPages.filter(({ id }) => ['split', 'compress', 'images-to-pdf'].includes(id));

/** On a phone, what has to be decided comes before the pages (docs/tools/workspace.md). */
const isChosenFirst = (id: string, width: number) =>
  width < 768 &&
  [
    'pdf-to-images',
    'sign',
    'inspect',
    'repair-arabic',
    'pdf-to-word',
    'pdf-to-excel',
    'zip',
  ].includes(id);

async function placeOf(target: Locator) {
  const box = await target.boundingBox();
  if (box === null) throw new Error('Not to be seen');
  return { ...box, end: box.y + box.height };
}

for (const { width, height, toolBy } of windows) {
  const size = `${String(width)} x ${String(height)}`;

  test(`no tool begins further down than ${String(toolBy)} px at ${size}`, async ({ page }) => {
    // Every tool page in both languages, one after another: a slow runner needs over 30 seconds.
    test.slow();
    await page.setViewportSize({ width, height });
    for (const { path } of toolPages) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const { y } = await placeOf(page.locator('#tool-frame'));
      expect.soft(y, path).toBeLessThanOrEqual(toolBy);
    }
  });

  for (const { id, path } of [...inEnglish, ...some.filter(({ locale }) => locale === 'ar')]) {
    // It starts by itself, so its file and a button are never seen together. See "ocr.spec.ts".
    if (id === 'ocr') continue;
    test(`${path}: the file and the main control are in the first window at ${size}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const frame = await openTool(page, path);
      await chooseFiles(frame, filesFor(id));
      // The editor has all of the window: its bars, and the page below them.
      if (id === 'edit-pdf') {
        const sheet = frame.locator('.stage');
        await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
        const save = await placeOf(frame.locator('.save-place button').first());
        const seen = await placeOf(sheet);
        expect(save.y).toBeGreaterThanOrEqual(0);
        expect(save.end).toBeLessThanOrEqual(seen.y);
        expect(seen.y).toBeLessThan(height / 3);
        expect(seen.width).toBeGreaterThan(width * 0.5);
        expect(Math.min(seen.end, height) - seen.y).toBeGreaterThan(height * 0.5);
        await expect(frame.locator('[data-help-text]')).toHaveCount(0);
        return;
      }
      // Where the choices come first on a phone, they are what has to be seen.
      const view = isChosenFirst(id, width)
        ? frame.locator('.workspace-first, .workspace-side > :first-child').first()
        : // Two pages, half as wide each.
          frame.locator(id === 'compare' ? '.compare-files' : '[data-view]:visible').first();
      const start = frame.locator('[data-action=start]');
      await expect(view).toBeVisible(WORK);
      // What has to be seen are the pages with tables, and they are looked for first.
      if (id === 'pdf-to-excel')
        await expect(frame.locator('[data-looked=true]')).toBeVisible(WORK);
      // While the pages are looked at, one line says so, and the report takes its place.
      if (id === 'inspect') await expect(frame.locator('.inspect-looking')).toHaveCount(0, WORK);
      // Until the fonts are read, one line that says so stands there.
      if (id === 'repair-arabic') await expect(frame.locator('[data-letters]')).toBeVisible(WORK);
      // The page around the tool gives it the window, which takes a moment.
      await expect.poll(async () => (await placeOf(start)).end).toBeLessThanOrEqual(height);
      const [seen, main] = [await placeOf(view), await placeOf(start)];
      expect(main.y).toBeGreaterThanOrEqual(0);
      expect(seen.y).toBeGreaterThanOrEqual(0);
      expect(seen.y).toBeLessThan(height / 3);
      // Large enough to recognise the file, and not under the button.
      expect(seen.width).toBeGreaterThan(width * 0.5);
      const isBeside = main.x >= seen.x + seen.width || main.x + main.width <= seen.x;
      const shown = isBeside ? seen.height : Math.min(seen.end, main.y) - seen.y;
      expect(shown).toBeGreaterThan(height * (isChosenFirst(id, width) ? 0.15 : 0.2));
      // One line for the file, and nothing of the large drop zone.
      if (id !== 'compare') {
        expect((await placeOf(frame.locator('.source'))).height).toBeLessThan(70);
      }
      await expect(frame.locator('.help-text:visible')).toHaveCount(0);
      // What will happen stands beside the button.
      await expect(frame.locator('.start .hint:visible, .start .will:visible')).not.toHaveText('');
      expect((await placeOf(frame.locator('.start'))).end).toBeLessThanOrEqual(height + 1);
      // The editor is measured by its own tests.
      if (id === 'edit-pdf') return;
      const { small, texts, beyond, sideways, widerBy } = await measured(frame);
      expect.soft(small, 'large enough to press').toEqual([]);
      expect.soft(texts, 'large enough to read').toEqual([]);
      expect.soft(sideways, 'rows that are all to be seen').toEqual([]);
      expect({ beyond, widerBy }).toEqual({ beyond: [], widerBy: 0 });
    });
  }
}

for (const { path, locale, id } of toolPages.filter((page) => page.id === 'split')) {
  test(`${path}: a narrow screen shows two lines of the introduction, and the rest on demand`, async ({
    page,
  }) => {
    const t = createTranslator(locale);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    const intro = page.locator('[data-intro] p');
    await expect(intro).toHaveText(toolContent[id]?.page[locale].intro ?? '-');
    const lines = () =>
      intro.evaluate((element) =>
        Math.round(element.clientHeight / parseFloat(getComputedStyle(element).lineHeight)),
      );
    expect(await lines()).toBe(2);
    const more = page.getByRole('button', { name: t('tool.readMore'), exact: true });
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await more.click();
    expect(await lines()).toBeGreaterThan(2);
    await page.getByRole('button', { name: t('tool.readLess'), exact: true }).click();
    expect(await lines()).toBe(2);

    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(more).toBeHidden();
    // All of it, as before.
    await expect(intro).toHaveCSS('display', 'block');
  });
}
