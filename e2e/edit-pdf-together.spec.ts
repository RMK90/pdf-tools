import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@pdf-tools/i18n';
import {
  chooseFiles,
  fixtureFile,
  openTool,
  resultLink,
  saveFile,
  toolPages,
  useTool,
} from './frame.ts';
import { movePages, withPages } from './editor-ui.ts';
import { organiser } from './organise-ui.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, pull, rotations, tool } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** All tools of the editor on one file: what only shows when they meet. See docs/tools/edit-pdf.md. */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
const WORK = { timeout: 30_000 };
const SIZES = [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
];

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};
/** Where a field is, as shares of the page that is seen. */
async function placeOf(frame: Frame, name: string) {
  const [field, page] = [
    await boxOf(frame.locator(`[data-field="${name}"]`)),
    await boxOf(frame.locator('.placed-layer')),
  ];
  return {
    x: (field.x - page.x) / page.width,
    y: (field.y - page.y) / page.height,
    width: field.width / page.width,
    height: field.height / page.height,
  };
}
type Place = Awaited<ReturnType<typeof placeOf>>;
const expectNear = (seen: Place, wanted: Place) => {
  for (const part of ['x', 'y', 'width', 'height'] as const)
    expect(Math.abs(seen[part] - wanted[part]), part).toBeLessThan(0.006);
};

async function open(page: Page, locale: Locale) {
  const frame = await openTool(page, tool(ID, locale));
  const t = createTranslator(locale);
  await chooseFiles(frame, [fixtureFile('form-pages', 'form.pdf')]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  return {
    ...organiser(frame, locale),
    field: (name: string) => frame.locator(`[data-field="${name}"]`),
    typing: frame.getByRole('textbox', { name: t('text.typing') }),
    placed: frame.locator('[data-placed]'),
  };
}

for (const locale of own) {
  for (const size of SIZES) {
    test(`${locale}, ${String(size.width)}: a field lies where its page shows it, however the page is turned @cross`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const ui = await open(page, locale);
      await movePages(ui.frame, 1);
      await expect(ui.field('name')).toBeVisible();
      let { x, y, width, height } = await placeOf(ui.frame, 'name');
      for (let turn = 0; turn < 4; turn++) {
        await withPages(ui, [2], 'rotate');
        // A quarter to the right: what was at the bottom is on the left now.
        [x, y, width, height] = [1 - y - height, x, height, width];
        const wanted = { x, y, width, height };
        await expect(async () => {
          expectNear(await placeOf(ui.frame, 'name'), wanted);
        }).toPass();
      }
    });
  }

  test(`${locale}: text, a signature, answers, a turn and a deleted page go into one file, without any network activity @cross`, async ({
    page,
  }) => {
    let ui: Awaited<ReturnType<typeof open>> | undefined;
    const opened = () => {
      if (ui === undefined) throw new Error('Not open');
      return ui;
    };
    await expectNoNetwork(page, {
      async load() {
        ui = await open(page, locale);
      },
      async operate() {
        const { frame, field, typing, placed } = opened();
        // The first page goes. The one with the name comes next, and is turned.
        await withPages(opened(), [1], 'delete');
        await withPages(opened(), [1], 'rotate');
        await expect(field('name')).toBeVisible();
        await field('name').click();
        await expect(field('name')).toBeFocused();
        await field('name').fill('منى أحمد');
        await useTool(frame, 'text');
        const layer = frame.locator('.placed-layer');
        const seen = await boxOf(layer);
        await layer.click({ position: { x: seen.width * 0.6, y: seen.height * 0.7 } });
        await expect(typing).toBeFocused();
        await page.keyboard.insertText('Beside');
        await page.keyboard.press('Escape');
        await expect(placed).toHaveCount(1);
        await useTool(frame, 'sign');
        const pad = frame.locator('.sign-pad');
        await pad.hover();
        const at = await boxOf(pad);
        const spot = (x: number, y: number) => ({
          x: at.x + at.width * x,
          y: at.y + at.height * y,
        });
        await pull(page, spot(0.2, 0.7), spot(0.8, 0.2));
        await press(frame.locator('[data-action=add-drawing]'));
        await expect(placed).toHaveCount(2);
        await saveFile(frame);
      },
    });
    const pdf = openPdf((await download(page, resultLink(opened().frame))).bytes);
    expect(rotations(pdf)).toEqual([90, 0]);
    const fields = pdf
      .loadPage(0)
      .getWidgets()
      .map((widget) => [widget.getName(), widget.getValue()]);
    expect(fields).toContainEqual(['name', 'منى أحمد']);
    // Written on the page as it was turned, so it is upright there.
    let way: readonly number[] = [];
    pdf
      .loadPage(0)
      .toStructuredText('')
      .walk({
        beginLine(_box, _mode, direction) {
          way = direction;
        },
        onChar(char) {
          if (char === 'B') expect(way.map(Math.round).map((part) => part + 0)).toEqual([1, 0]);
        },
      });
    expect(pdf.loadPage(0).toStructuredText('').asText()).toContain('Beside');
  });
}
