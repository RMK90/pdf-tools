import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { parseFrameMessage } from '@pdf-tools/frame-protocol';
import { createTranslator, toolContent } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import {
  chooseFiles,
  controls,
  download,
  fixtureFile,
  merge,
  mergePages,
  openTool,
  pdfFile,
  toolPages,
} from './frame.ts';
import { press } from './pages-ui.ts';
import { config } from './site.ts';

/** Going on with a result in another tool, without saving it and choosing it again. */

const frameOf = (page: Page) => page.locator('#tool-frame iframe');
const pathOf = (id: string, locale: string) =>
  toolPages.find((page) => page.id === id && page.locale === locale)?.path ?? '';

type Window = typeof globalThis & { messages: unknown[]; isSamePage: boolean };

for (const { path, locale } of mergePages) {
  const t = createTranslator(locale);

  test(`${path}: a merged file goes on to be compressed, and to get page numbers`, async ({
    page,
  }) => {
    const frame = await openTool(page, path);
    await page.evaluate(() => {
      const own = window as unknown as Window;
      own.messages = [];
      own.isSamePage = true;
      addEventListener('message', ({ data }) => own.messages.push(data));
    });
    await chooseFiles(frame, [pdfFile('one.pdf', 2), pdfFile('two.pdf', 1)]);
    await merge(frame);
    const next = frame.getByRole('group', { name: t('result.next') });
    await expect(next.getByRole('button')).toHaveText(
      ['compress', 'page-numbers', 'protect'].map((id) => toolContent[id]?.name[locale] ?? ''),
    );

    await press(next.locator('[data-next=compress]'));
    await expect(frame.locator('[data-file=ready] [data-name]')).toHaveText('merged.pdf');
    await expect(frame.locator('input[type=file]')).toBeFocused();
    // The page around it is that of the other tool, and its address too.
    await expect(page.locator('h1')).toHaveText(toolContent.compress?.page[locale].h1 ?? '');
    const compressPath = pathOf('compress', locale);
    expect(decodeURI(new URL(page.url()).pathname)).toBe(compressPath);
    await expect(page).toHaveTitle(new RegExp(toolContent.compress?.page[locale].title ?? ''));
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      new URL(compressPath, config.origins.shell).href,
    );
    await expect(
      page.getByText(toolContent.compress?.page[locale].faq[0]?.question ?? ''),
    ).toHaveCount(1);
    const other = locale === 'en' ? 'ar' : 'en';
    await expect(page.locator(`[data-part=languages] a[hreflang=${other}]`)).toHaveAttribute(
      'href',
      encodeURI(pathOf('compress', other)),
    );
    await expect(frameOf(page)).toHaveAttribute('data-tool', 'compress');
    expect(await page.evaluate(() => (window as unknown as Window).isSamePage)).toBe(true);

    await merge(frame);
    await press(frame.locator('[data-next=protect]'));
    await expect(frame.locator('[data-file=ready] [data-name]')).toHaveText(
      'merged-compressed.pdf',
    );
    await expect(page.locator('h1')).toHaveText(toolContent.protect?.page[locale].h1 ?? '');

    // All that the page around the tool heard.
    const messages = await page.evaluate(() => (window as unknown as Window).messages);
    const opened = messages.filter((data) => parseFrameMessage(data)?.type === 'open');
    expect(opened).toEqual([
      { type: 'open', tool: 'compress' },
      { type: 'open', tool: 'protect' },
    ]);
    expect(JSON.stringify(messages)).not.toContain('merged');

    // Back is the page of the tool before, which starts empty.
    await page.goBack();
    await expect(page.locator('h1')).toHaveText(toolContent.compress?.page[locale].h1 ?? '');
    await expect(
      page.frameLocator('#tool-frame iframe').locator('input[type=file]'),
    ).toBeAttached();
    await expect(page.frameLocator('#tool-frame iframe').locator('[data-file]')).toHaveCount(0);
  });

  test(`${path}: the offer has no accessibility problems, and fits a narrow phone`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const frame = await openTool(page, path);
    await chooseFiles(frame, [pdfFile('one.pdf', 1), pdfFile('two.pdf', 1)]);
    await merge(frame);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    expect(
      await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBe(0);
  });
}

test('goes on without a network, and shows no text of the tool before', async ({ page }) => {
  const frame = await openTool(page);
  await chooseFiles(frame, [pdfFile('one.pdf', 2), pdfFile('two.pdf', 1)]);
  await merge(frame);
  await page.route(
    (url) => url.origin === config.origins.shell,
    (route) => route.abort('internetdisconnected'),
  );
  await press(frame.locator('[data-next=compress]'));
  await expect(frame.locator('[data-file=ready]')).toHaveCount(1);
  await expect(page.locator('h1')).toBeHidden();
  await merge(frame);
  const saved = mupdf.Document.openDocument(await download(page, frame), 'application/pdf');
  expect(saved.countPages()).toBe(3);
});

test('a result stays when the code of the next tool does not arrive, and goes on with the next try', async ({
  page,
}) => {
  // The tools with a large page have a script of their own, which comes after this tool is shown.
  const stages = /\/assets\/stages-[^/]+\.js$/;
  let asked = 0;
  await page.route(stages, (route) => {
    asked += 1;
    return route.abort('internetdisconnected');
  });
  const frame = await openTool(page, pathOf('rotate', 'en'));
  await chooseFiles(frame, [pdfFile('one.pdf', 2)]);
  await press(frame.getByRole('button', { name: createTranslator('en')('pages.rotateRight') }));
  await merge(frame);
  const before = asked;
  await press(frame.locator('[data-next=crop]'));
  await expect.poll(() => asked).toBeGreaterThan(before);
  await expect(frame.locator('[data-next=crop]')).toBeVisible();
  await expect(frameOf(page)).toHaveAttribute('data-tool', 'rotate');

  await page.unroute(stages);
  await press(frame.locator('[data-next=crop]'));
  await expect(frameOf(page)).toHaveAttribute('data-tool', 'crop');
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible();
});

test('a locked result asks for its password again, which never goes along', async ({ page }) => {
  const frame = await openTool(page, pathOf('compress', 'en'));
  const ui = controls(frame, 'en');
  await chooseFiles(frame, [fixtureFile('encrypted-aes-256')]);
  await ui.password('encrypted-aes-256.pdf').fill('secret');
  await press(ui.unlock);
  await expect(frame.locator('[data-file=ready]')).toHaveCount(1);
  await merge(frame);
  await press(frame.locator('[data-next=protect]'));
  await expect(frame.locator('[data-file=locked]')).toHaveCount(1);
});

test('several pictures go only to the tools that take several', async ({ page }) => {
  const frame = await openTool(page, pathOf('pdf-to-images', 'en'));
  await chooseFiles(frame, [pdfFile('one.pdf', 2)]);
  await merge(frame);
  await expect(frame.locator('[data-next]')).toHaveCount(2);
  await press(frame.locator('[data-next=convert-image]'));
  await expect(frame.locator('[data-file=ready]')).toHaveCount(2);
});

test('a result that only its password opens is offered to no other tool', async ({ page }) => {
  const frame = await openTool(page, pathOf('protect', 'en'));
  await chooseFiles(frame, [pdfFile('one.pdf', 1)]);
  for (const field of await frame.locator('input[type=password]').all())
    await field.fill('abcd1234');
  await merge(frame);
  await expect(frame.locator('[data-next]')).toHaveCount(0);
});
