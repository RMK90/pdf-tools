import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, isolate, locales, toolContent, type Locale } from '@pdf-tools/i18n';
import { comparedPdf } from '../fixtures/compare.ts';
import { chooseFiles, download, draw, openTool, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { openPdf, press } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** What is under a box goes for good, see docs/tools/redact.md. */
const both = toolLocales;
const WORK = { timeout: 30_000 };
const NAME = 'Miriam Haddad';

const asFile = (name: string, bytes: Uint8Array) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(bytes),
});
/** The name is on the first line, and on the second page. */
const letter = () =>
  asFile(
    'letter.pdf',
    comparedPdf([
      { lines: [`Paid to ${NAME} today`, 'This line stays'] },
      { lines: [`Signed by ${NAME}`, 'So does this one'] },
    ]),
  );
/** Around the name on the first page, in shares of the page. */
const OVER = { from: [0.174, 0.056], to: [0.3, 0.076] } as const;

function controls(frame: Frame, locale: Locale) {
  const t = createTranslator(locale);
  const labels = toolContent.redact?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  const button = (name: string) => frame.getByRole('button', { name, exact: true });
  return {
    t,
    labels,
    button,
    start: frame.locator('[data-action=start]'),
    stage: frame.locator('.stage'),
    boxes: frame.locator('[data-draws] .placed'),
    done: frame.getByRole('heading', { name: labels.done }),
  };
}
type Ui = ReturnType<typeof controls>;

const open = async (page: Page, locale: Locale = 'en') => {
  const path = toolPages.find((item) => item.id === 'redact' && item.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
};

/** Draws with the pointer, from one place on the page to another, in shares of it. */
async function drawBox(
  page: Page,
  ui: Ui,
  { from, to }: { from: readonly number[]; to: readonly number[] },
) {
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  await draw(ui.stage.locator('..'));
  const area = await ui.stage.boundingBox();
  if (area === null) throw new Error('No page');
  const at = ([x = 0, y = 0]: readonly number[]) =>
    [area.x + x * area.width, area.y + y * area.height] as const;
  await page.mouse.move(...at(from));
  await page.mouse.down();
  await page.mouse.move(...at(to), { steps: 6 });
  await page.mouse.up();
}

const textOf = (bytes: Uint8Array) => {
  const pdf = openPdf(bytes);
  return Array.from({ length: pdf.countPages() }, (_, page) =>
    pdf.loadPage(page).toStructuredText('').asText().replace(/\s+/g, ' ').trim(),
  );
};

for (const locale of both) {
  test(`${locale}: takes out a name, finds it again and takes it out there too, without any network activity @cross`, async ({
    page,
  }) => {
    let { frame, ui } = { frame: page.mainFrame(), ui: controls(page.mainFrame(), locale) };
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
        await chooseFiles(frame, [letter()]);
      },
      async operate() {
        await expect(ui.start).toBeDisabled();
        await drawBox(page, ui, OVER);
        await expect(ui.boxes).toHaveCount(1);
        await press(ui.start);
        await expect(ui.done).toBeFocused(WORK);
        await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
        const name = isolate(NAME);
        await press(ui.button(ui.t('redact.place', { count: 1, text: name })));
        await expect(frame.getByText(ui.t('stage.page', { page: 2, total: 2 }))).toBeVisible();
        await expect(ui.stage.locator('.compare-mark')).toHaveCount(1);
        await press(ui.button(ui.t('redact.markThese', { text: name })));
        await expect(frame.getByText(ui.t('redact.count', { count: 2 }))).toBeVisible();
        await press(ui.start);
        await expect(ui.done).toBeFocused(WORK);
        await expect(frame.getByText(ui.t('redact.none'))).toBeVisible();
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    await expect(resultLink(frame)).toHaveAttribute('download', 'letter-redacted.pdf');
    const bytes = await download(page, frame);
    expect(textOf(bytes)).toEqual(['Paid to today This line stays', 'Signed by So does this one']);
    expect(bytes.toString('latin1')).not.toMatch(/Miriam|Haddad/);
  });

  test(`${locale}: works on a narrow phone, without accessibility problems`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [letter()]);
    await press(ui.button(ui.t('redact.add')));
    const check = async () => {
      await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
    };
    await check();
    await press(ui.start);
    await expect(ui.done).toBeFocused(WORK);
    await check();
  });
}

test('boxes are made, moved, stretched and removed with the keyboard @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [letter()]);
  await press(ui.button(ui.t('redact.add')));
  const box = ui.button(ui.t('redact.box', { number: 1 }));
  await expect(box).toBeFocused();
  const placeOf = () =>
    ui.boxes.first().evaluate((element) => {
      const { insetInlineStart, insetBlockStart, inlineSize, blockSize } = (element as HTMLElement)
        .style;
      return [insetInlineStart, insetBlockStart, inlineSize, blockSize].map(Number.parseFloat);
    });
  const [x = 0, y = 0, width = 0, height = 0] = await placeOf();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  const moved = await placeOf();
  expect(moved[0]).toBeGreaterThan(x);
  expect(moved[1]).toBeGreaterThan(y);
  expect(moved[2]).toBeCloseTo(width, 3);
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowUp');
  const stretched = await placeOf();
  expect(stretched[0]).toBeCloseTo(moved[0] ?? 0, 3);
  expect(stretched[2]).toBeGreaterThan(width);
  expect(stretched[3]).toBeLessThan(height);
  await page.keyboard.press('Delete');
  await expect(ui.boxes).toHaveCount(0);
  await expect(ui.start).toBeDisabled();
});

test('what can be done with a box stands beside it @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [letter()]);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  // Enter on the page, for who has no mouse.
  await frame.locator('.stage-scroller').press('Enter');
  await expect(ui.boxes).toHaveCount(1);
  const bar = frame.locator('.part-floating-bar');
  await expect(bar).toHaveAccessibleName(ui.t('redact.box', { number: 1 }));
  const [box, beside] = [await ui.boxes.first().boundingBox(), await bar.boundingBox()];
  if (box === null || beside === null) throw new Error('Not in view');
  // Above or below the box, and never over it.
  expect(beside.y + beside.height <= box.y || beside.y >= box.y + box.height).toBe(true);
  await press(bar.locator('[data-action=duplicate]'));
  await expect(ui.boxes).toHaveCount(2);
  await expect(ui.button(ui.t('redact.box', { number: 2 }))).toBeFocused();
  await page.keyboard.press('Control+d');
  await expect(ui.boxes).toHaveCount(3);
  await press(bar.locator('[data-action=delete]'));
  await expect(ui.boxes).toHaveCount(2);
  await expect(bar).toHaveCount(0);
});

test('a box can be moved and resized with the pointer, and boxes belong to their page', async ({
  page,
}) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [letter()]);
  await drawBox(page, ui, { from: [0.2, 0.1], to: [0.5, 0.2] });
  await drawBox(page, ui, { from: [0.3, 0.15], to: [0.5, 0.25] });
  // The second drag began on the box, so it moved that one.
  await expect(ui.boxes).toHaveCount(1);
  const [stage, box] = [await ui.stage.boundingBox(), await ui.boxes.first().boundingBox()];
  if (stage === null || box === null) throw new Error('Nothing to see');
  expect((box.x - stage.x) / stage.width).toBeCloseTo(0.4, 1);
  expect((box.y - stage.y) / stage.height).toBeCloseTo(0.2, 1);
  await page.mouse.move(box.x + box.width, box.y + box.height);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 1.5, { steps: 4 });
  await page.mouse.up();
  const after = await ui.boxes.first().boundingBox();
  expect((after?.width ?? 0) / box.width).toBeCloseTo(0.5, 1);
  expect((after?.height ?? 0) / box.height).toBeCloseTo(1.5, 1);
  await press(ui.button(ui.t('stage.next')));
  await expect(ui.boxes).toHaveCount(0);
  await expect(frame.getByText(ui.t('redact.count', { count: 1 }))).toBeVisible();
  await press(ui.button(ui.t('redact.removeAll')));
  await expect(ui.start).toBeDisabled();
});

test('the frame is as high whatever is found', async ({ page }) => {
  const { frame, ui } = await open(page);
  const heightWith = async (file: ReturnType<typeof letter>) => {
    await chooseFiles(frame, [file]);
    await drawBox(page, ui, OVER);
    await press(ui.start);
    await expect(ui.done).toBeFocused(WORK);
    const height = await page.locator('iframe').evaluate((element) => element.clientHeight);
    await press(ui.button(ui.t('result.restart')));
    return height;
  };
  const found = await heightWith(letter());
  const many = Array.from({ length: 30 }, () => ({
    lines: Array.from({ length: 20 }, (_, at) => `Paid to ${NAME} ${String(at * 1111)} times`),
  }));
  expect(await heightWith(asFile('many.pdf', comparedPdf(many)))).toBe(found);
  expect(await heightWith(asFile('empty.pdf', comparedPdf([{ lines: [] }])))).toBe(found);
});
