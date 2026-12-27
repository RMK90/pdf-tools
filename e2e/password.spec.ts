import { expect, test, type Frame } from '@playwright/test';
import { createTranslator } from '@pdf-tools/i18n';
import { chooseFiles, fixtureFile, openTool, pdfFile, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press } from './pages-ui.ts';

const t = createTranslator('en');
const pathOf = (id: string) => {
  const page = toolPages.find((candidate) => candidate.id === id && candidate.locale === 'en');
  if (page === undefined) throw new Error(`No page for ${id}`);
  return page.path;
};

/** How each tool is made to give its result, once the locked file is open. */
const before: Record<string, (frame: Frame) => Promise<void>> = {
  split: (frame) => press(frame.locator('.page-gap').first()),
  'extract-pages': (frame) => press(frame.getByRole('gridcell').first()),
  'delete-pages': (frame) => press(frame.getByRole('gridcell').first()),
  reorder: (frame) => press(frame.getByRole('button', { name: t('pages.later'), exact: true })),
  rotate: (frame) => press(frame.getByRole('button', { name: t('pages.rotateRight') })),
  compress: () => Promise.resolve(),
};

/** Opens the result: whether it needs a password, and whether it opens with "secret" only. */
function protectionOf(bytes: Uint8Array) {
  const locked = openPdf(bytes);
  const wrong = openPdf(bytes);
  return {
    needsPassword: locked.needsPassword(),
    opens: locked.authenticatePassword('secret') !== 0,
    refusesOthers: wrong.authenticatePassword('wrong') === 0,
  };
}

for (const id of Object.keys(before)) {
  test(`${id}: the result of a file that needs a password needs the same one @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    await expectNoNetwork(page, {
      async load() {
        frame = await openTool(page, pathOf(id));
        await chooseFiles(frame, [fixtureFile('encrypted-aes-256', 'locked.pdf')]);
        await frame.getByLabel(t('password.label', { name: 'locked.pdf' })).fill('secret');
        await press(frame.getByRole('button', { name: t('password.submit'), exact: true }));
        // The page tools show the pages once the file is open; compress can start at once.
        const isOpen =
          id === 'compress'
            ? frame.locator('[data-action=start]')
            : frame.locator('.page-cell').first().locator('img');
        await expect(isOpen).toBeVisible({ timeout: 30_000 });
        await expect(frame.locator('[data-action=start]')).toBeVisible();
      },
      async operate() {
        await before[id]?.(frame);
        await press(frame.locator('[data-action=start]'));
        const { bytes } = await download(page, resultLink(frame));
        expect(protectionOf(bytes)).toEqual({
          needsPassword: true,
          opens: true,
          refusesOthers: true,
        });
      },
    });
  });
}

test('merge: the merged file needs no password, even from a file that needed one @cross', async ({
  page,
}) => {
  let frame = page.mainFrame();
  await expectNoNetwork(page, {
    async load() {
      frame = await openTool(page, pathOf('merge'));
      await chooseFiles(frame, [
        fixtureFile('encrypted-aes-256', 'locked.pdf'),
        pdfFile('b.pdf', 2),
      ]);
      await frame.getByLabel(t('password.label', { name: 'locked.pdf' })).fill('secret');
      await press(frame.getByRole('button', { name: t('password.submit'), exact: true }));
      await expect(frame.locator('[data-action=start]')).toBeEnabled({ timeout: 30_000 });
    },
    async operate() {
      await press(frame.locator('[data-action=start]'));
      const { bytes } = await download(page, resultLink(frame));
      expect(protectionOf(bytes).needsPassword).toBe(false);
    },
  });
});
