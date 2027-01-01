import { expect, test, type Page } from '@playwright/test';
import { photoJpeg } from '../fixtures/pictures.ts';
import { fixtureFile, pdfFile, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import {
  act,
  middleOf,
  openOrganiser,
  orderOf,
  organiser,
  textsOf,
  WORK,
  type Organiser,
} from './organise-ui.ts';
import { download, openPdf, press } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Pages of other files, images and empty pages in the editor, see docs/tools/edit-pdf-add-pages.md. */
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };

const photo = (options: Parameters<typeof photoJpeg>[0], name = 'photo.jpg') => ({
  ...{ name, mimeType: 'image/jpeg' },
  buffer: Buffer.from(photoJpeg(options)),
});

/** Opens the menu of "Add pages", in the bar or after the last page, and takes one of its two lines. */
async function add(ui: Organiser, what: 'files' | 'blank', where: 'add' | 'add-at-end') {
  await press(ui.act(where));
  const item = ui.frame.locator(`[role=menu] [data-item=${what}]`);
  await expect(item).toBeVisible();
  return item;
}
async function addFiles(
  page: Page,
  ui: Organiser,
  files: Parameters<Organiser['picker']['setInputFiles']>[0],
  where: 'add' | 'add-at-end' = 'add-at-end',
) {
  const item = await add(ui, 'files', where);
  const chooser = page.waitForEvent('filechooser');
  await press(item);
  await (await chooser).setFiles(files);
}
async function addBlank(ui: Organiser, where: 'add' | 'add-at-end' = 'add-at-end') {
  await press(await add(ui, 'blank', where));
}

/** The pages of the result, by what is printed on them: a number of the first file, or anything else. */
const pagesOf = (pdf: ReturnType<typeof openPdf>) =>
  textsOf(pdf).map((text) => Number(/page (\d+) line/.exec(text)?.[1] ?? 0) || text);
async function saved(page: Page, ui: Organiser) {
  await press(ui.act('done'));
  await press(ui.start);
  await expect(resultLink(ui.frame)).toBeVisible(WORK);
  const { name, bytes } = await download(page, resultLink(ui.frame));
  return { name, bytes, pdf: openPdf(bytes) };
}

for (const locale of toolLocales)
  for (const size of [WIDE, PHONE])
    test(`${locale}, ${String(size.width)}: a PDF, a photo and an empty page are added and saved, without any network activity @cross`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      let ui = organiser(page.mainFrame(), locale);
      await expectNoNetwork(page, {
        async load() {
          ui = await openOrganiser(page, locale, pdfFile('report.pdf', 3));
        },
        async operate() {
          await addFiles(page, ui, [
            fixtureFile('collision-first'),
            photo({ size: [1200, 800], orientation: 6, place: 'SECRET' }),
          ]);
          await expect(ui.tiles).toHaveCount(6, WORK);
          // They are chosen when they are there, and can be moved at once.
          await expect(ui.chosen).toHaveCount(3);
          await addBlank(ui);
          await expect(ui.tiles).toHaveCount(7);
          await expect(ui.chosen).toHaveCount(1);
          await expect(ui.tile(7).locator('img')).toBeVisible(WORK);
          await press(ui.act('done'));
          await press(ui.start);
          await expect(resultLink(ui.frame)).toBeVisible(WORK);
        },
      });
      const { name, bytes } = await download(page, resultLink(ui.frame));
      expect(name).toBe('report-edited.pdf');
      const pdf = openPdf(bytes);
      expect(pagesOf(pdf)).toEqual([
        ...[1, 2, 3],
        expect.stringContaining('The first file, page 1'),
        expect.stringContaining('The first file, page 2'),
        ...['', ''],
      ]);
      // The photo is upright.
      const [left, top, right, bottom] = pdf.loadPage(5).getBounds();
      expect(right - left).toBeGreaterThan(bottom - top);
      // The place where the photo was taken is in the photo alone.
      expect(Buffer.from(bytes).includes('SECRET')).toBe(false);
      expect(pdf.saveToBuffer('decompress').asString()).not.toContain('SECRET');
    });

test('from the bar, new pages come after the chosen ones @cross', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 3));
  await press(ui.tile(2));
  await addBlank(ui, 'add');
  await expect.poll(() => orderOf(ui)).toEqual([0, 1, 3, 2]);
  await addFiles(page, ui, [pdfFile('more.pdf', 2)], 'add');
  await expect.poll(() => orderOf(ui), WORK).toEqual([0, 1, 3, 4, 5, 2]);
});

test('files are dropped between two pages, and the gap shows where', async ({ page }) => {
  await page.setViewportSize(WIDE);
  const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 3));
  const [first, second] = [await middleOf(ui.tile(1)), await middleOf(ui.tile(2))];
  const frameBox = await page.locator('iframe').boundingBox();
  const at = {
    clientX: (first.x + second.x) / 2 - (frameBox?.x ?? 0),
    clientY: first.y - (frameBox?.y ?? 0),
  };
  const files = [pdfFile('dropped.pdf', 1)].map(({ name, buffer }) => ({
    name,
    bytes: [...buffer],
  }));
  const send = (type: 'dragover' | 'drop') =>
    ui.frame.evaluate(
      ([what, place, all]) => {
        const transfer = new DataTransfer();
        for (const { name, bytes } of all)
          transfer.items.add(new File([new Uint8Array(bytes)], name, { type: 'application/pdf' }));
        document
          .elementFromPoint(place.clientX, place.clientY)
          ?.dispatchEvent(
            Object.defineProperty(
              new DragEvent(what, { bubbles: true, cancelable: true, ...place }),
              'dataTransfer',
              { value: transfer },
            ),
          );
      },
      [type, at, files] as const,
    );
  await send('dragover');
  await expect(ui.gap).toHaveAttribute('data-gap', '1');
  await send('drop');
  await expect.poll(() => orderOf(ui), WORK).toEqual([0, 3, 1, 2]);
  await expect(ui.gap).toHaveCount(0);
});

test('undo takes all pages of one choice away, and redo brings them back without the file @cross', async ({
  page,
}) => {
  const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 3));
  await addFiles(page, ui, [fixtureFile('collision-first'), pdfFile('more.pdf', 2)]);
  await expect(ui.tiles).toHaveCount(7, WORK);
  await page.keyboard.press('ControlOrMeta+z');
  await expect(ui.tiles).toHaveCount(3);
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect(ui.tiles).toHaveCount(7);
  await expect(ui.tile(7).locator('img')).toBeVisible(WORK);
  const { pdf } = await saved(page, ui);
  expect(pagesOf(pdf)).toEqual([
    ...[1, 2, 3],
    expect.stringContaining('The first file, page 1'),
    expect.stringContaining('The first file, page 2'),
    ...[1, 2],
  ]);
});

test('a file with a password asks for it, a wrong one is said, and it can be left out @cross', async ({
  page,
}) => {
  const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 3));
  await addFiles(page, ui, [fixtureFile('encrypted-aes-256', 'locked.pdf')]);
  await expect(ui.password).toBeFocused(WORK);
  await page.keyboard.type('wrong');
  await page.keyboard.press('Enter');
  await expect(ui.view.getByText(ui.t('password.wrong'))).toBeVisible();
  await press(ui.button(ui.says('addOut')));
  await expect(ui.password).toHaveCount(0);
  await expect(ui.tiles).toHaveCount(3);

  await addFiles(page, ui, [fixtureFile('encrypted-aes-256', 'locked.pdf')]);
  await expect(ui.password).toBeFocused(WORK);
  await page.keyboard.type('secret');
  await page.keyboard.press('Enter');
  await expect(ui.password).toHaveCount(0);
  await expect(ui.tiles).not.toHaveCount(3);
});

test('a damaged file and one of another kind are named, and the rest is added', async ({
  page,
}) => {
  const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 3));
  await addFiles(page, ui, [
    { name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7 nothing') },
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('text') },
    pdfFile('more.pdf', 1),
  ]);
  await expect(ui.tiles).toHaveCount(4, WORK);
  await expect(ui.alert).toContainText('broken.pdf');
  await expect(ui.alert).toContainText(ui.t('files.wrongType', { count: 1 }));
  // The next try says nothing of it any more.
  await addBlank(ui);
  await expect(ui.tiles).toHaveCount(5);
  await expect(ui.alert).toBeEmpty();
});

test('pages are added with the keys alone @cross', async ({ page }) => {
  const ui = await openOrganiser(page, 'en', pdfFile('report.pdf', 3));
  await ui.act('add-at-end').focus();
  await page.keyboard.press('Enter');
  await expect(ui.frame.locator('[role=menu] [data-item=files]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(ui.tiles).toHaveCount(4, WORK);
  await expect(ui.chosen).toHaveCount(1);
});

test('a name of fields that is used twice keeps both answers', async ({ page }) => {
  const ui = await openOrganiser(page, 'en', fixtureFile('collision-first', 'form.pdf'));
  await addFiles(page, ui, [fixtureFile('collision-first', 'other.pdf')]);
  await expect(ui.tiles).toHaveCount(4, WORK);
  await act(ui, 'duplicate');
  await expect(ui.tiles).toHaveCount(6);
  const { pdf } = await saved(page, ui);
  const names = Array.from({ length: pdf.countPages() }, (_, at) =>
    pdf
      .loadPage(at)
      .getWidgets()
      .filter((widget) => widget.isText())
      .map((widget) => widget.getName()),
  ).flat();
  expect(names.length).toBeGreaterThan(2);
  expect(new Set(names).size).toBe(names.length);
});
