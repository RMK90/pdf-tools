import { expect, test, type Frame, type Page } from '@playwright/test';
import { createSays, createTranslator, toolContent } from '@pdf-tools/i18n';
import {
  chooseFiles,
  fixtureFile,
  openTool,
  pdfFile,
  toolFrame,
  toolPages,
  useTool,
} from './frame.ts';
import { adBuilds } from '../playwright.config.ts';
import { siteLocales } from './site.ts';
import { standInForGoogle } from './google-ads.ts';
import { press, tool } from './pages-ui.ts';

/** The whole window for a file that is open, see "The whole window" in docs/tools/edit-pdf.md. */
const ID = 'edit-pdf';
const PHONE = { width: 390, height: 844 };
const t = createTranslator('en');
const says = createSays('en', toolContent[ID]?.labels.en.says);

const drawn = (frame: Frame) => frame.locator('.stage[data-drawn=true]').first();
const question = (frame: Frame) => frame.getByRole('alertdialog').or(frame.getByRole('dialog'));
const isCovered = (page: Page) =>
  page.evaluate(() => document.documentElement.dataset['window'] !== undefined);

async function open(page: Page, file = pdfFile('report.pdf', 3)) {
  const frame = await openTool(page, tool(ID, 'en'));
  await chooseFiles(frame, [file]);
  await expect(drawn(frame)).toBeVisible({ timeout: 30_000 });
  return frame;
}

/** Writes something on the page, so that there is work to lose. */
async function write(page: Page, frame: Frame, text = 'Hello') {
  await useTool(frame, 'text');
  const box = await frame.locator('.placed-layer').first().boundingBox();
  if (box === null) throw new Error('There is no page to write on');
  await page.mouse.click(box.x + box.width * 0.4, box.y + Math.min(box.height, 400) * 0.5);
  await expect(frame.getByRole('textbox', { name: t('text.typing') })).toBeFocused();
  await page.keyboard.insertText(text);
  await page.keyboard.press('Escape');
  await expect(frame.locator('[data-placed]')).toHaveCount(1);
}

for (const size of [{ width: 1280, height: 900 }, PHONE]) {
  test(`at ${String(size.width)} px an open file has the whole window, and the page comes back as it was @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const frame = await openTool(page, tool(ID, 'en'));
    await page.evaluate(() => {
      scrollTo({ top: 120, behavior: 'instant' });
    });
    const before = await page.evaluate(() => scrollY);
    await chooseFiles(frame, [pdfFile('report.pdf', 3)]);
    await expect(drawn(frame)).toBeVisible({ timeout: 30_000 });
    expect(await page.locator('#tool-frame iframe').boundingBox()).toEqual({
      ...{ x: 0, y: 0 },
      ...size,
    });
    // Neither the keyboard nor a screen reader gets to what is below.
    await expect(page.locator('h1').first()).toBeHidden();
    expect(await page.locator('[data-covered]:not([inert])').count()).toBe(0);
    await press(frame.locator('.file-name'));
    await press(frame.getByRole('menuitem', { name: says('fileClose') }));
    await expect(page.locator('h1').first()).toBeVisible();
    expect(await isCovered(page)).toBe(false);
    expect(await page.evaluate(() => scrollY)).toBe(before);
    await expect(frame.locator('input[type=file]').first()).toBeAttached();
  });
}

test('the way back of the browser closes a file without changes, and stays on the page @cross', async ({
  page,
}) => {
  const frame = await open(page);
  const { url } = { url: page.url() };
  await page.evaluate(() => {
    history.back();
  });
  await expect.poll(() => isCovered(page)).toBe(false);
  expect(page.url()).toBe(url);
  await expect(frame.locator('[data-editor]')).toHaveCount(0);
});

test('the way back closes what is open first, and asks before changes are lost @cross', async ({
  page,
}) => {
  const frame = await open(page);
  await write(page, frame);
  const back = () =>
    page.evaluate(() => {
      history.back();
    });
  await useTool(frame, 'organise');
  await back();
  await expect(frame.locator('[data-editor]')).not.toHaveAttribute('data-tool', 'organise');
  await back();
  await expect(question(frame)).toContainText(says('leaveTitle'));
  await frame.getByRole('button', { name: says('leaveStay') }).click();
  await expect(question(frame)).toHaveCount(0);
  await expect(frame.locator('[data-placed]')).toHaveCount(1);
  await back();
  await frame.getByRole('button', { name: says('leaveGo') }).click();
  await expect.poll(() => isCovered(page)).toBe(false);
});

test('the mark of the site leads home, after a question when something is not saved @cross', async ({
  page,
}) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, 'A phone has the way back there.');
  const frame = await open(page);
  await write(page, frame);
  await frame.getByRole('button', { name: says('home'), exact: true }).click();
  await expect(question(frame)).toContainText(says('leaveHome'));
  await frame.getByRole('button', { name: says('leaveGo') }).click();
  await expect(page).toHaveURL(/\/en\/$/);
});

test('a page that was loaded anew says that its file is gone', async ({ page }) => {
  await open(page);
  await page.reload();
  const frame = await toolFrame(page);
  await expect(frame.locator('[data-lost]')).toHaveText(says('lost'));
  // Said once: the next visit has nothing to do with it.
  await page.reload();
  await expect((await toolFrame(page)).locator('[data-lost]')).toHaveCount(0);
});

test('a file that asks for its password, and one that cannot be opened, have the window too', async ({
  page,
}) => {
  const frame = await openTool(page, tool(ID, 'en'));
  await chooseFiles(frame, [fixtureFile('encrypted-aes-256')]);
  await expect(frame.locator('[data-state=locked] input')).toBeFocused();
  expect(await isCovered(page)).toBe(true);
  await press(frame.locator('.file-name'));
  await press(frame.getByRole('menuitem', { name: says('fileClose') }));
  await expect.poll(() => isCovered(page)).toBe(false);
  await chooseFiles(frame, [
    { name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('no file at all') },
  ]);
  await expect(frame.locator('[data-state=failed]')).toBeVisible();
  await press(frame.locator('[data-action=close-file]'));
  await expect.poll(() => isCovered(page)).toBe(false);
});

/** Where the first page is across the window in every frame, from before something is done until it stands. */
async function wayAcross(frame: Frame, act: () => Promise<void>): Promise<number[]> {
  await frame.evaluate(() => {
    const seen: number[] = [];
    Object.assign(window, { seen });
    const middle = () => {
      const box = document.querySelector('.stage-page')?.getBoundingClientRect();
      if (box !== undefined) seen.push(Math.round(box.x + box.width / 2));
    };
    const look = () => {
      middle();
      // Once more when the frame has been drawn.
      setTimeout(middle);
      requestAnimationFrame(look);
    };
    look();
  });
  await act();
  const now = () =>
    frame.evaluate(() => (window as unknown as { readonly seen: readonly number[] }).seen.slice());
  await expect
    .poll(async () => {
      const last = (await now()).slice(-12);
      return last.length === 12 && new Set(last).size === 1;
    })
    .toBe(true);
  return (await now()).filter((x, at, all) => x !== all[at - 1]);
}

for (const locale of ['en', 'ar'] as const)
  for (const width of [1024, 1440])
    test(`${locale}, ${String(width)}: the page goes aside for a panel in one go, and back @cross`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      const frame = await openTool(page, tool(ID, locale));
      await chooseFiles(frame, [pdfFile('report.pdf', 3)]);
      await expect(drawn(frame)).toBeVisible({ timeout: 30_000 });
      const comments = frame.locator('.comments-panel');
      const toggle = frame.locator('[data-reader=comments]');
      const ways = {
        'comments opened': async () => {
          await press(toggle);
          await expect(comments).toBeVisible();
        },
        'comments closed': async () => {
          await press(toggle);
          await expect(comments).toHaveCount(0);
        },
        'small pages hidden': async () => {
          await press(frame.locator('[data-action=fold]'));
          await expect(frame.locator('[data-action=panel]')).toBeVisible();
        },
        'small pages shown': async () => {
          await press(frame.locator('[data-action=panel]'));
          await expect(frame.locator('[data-action=fold]')).toBeVisible();
        },
      };
      const places: Record<string, number[]> = {};
      for (const [name, act] of Object.entries(ways)) places[name] = await wayAcross(frame, act);
      for (const [name, way] of Object.entries(places)) {
        expect(way.length, `${name}: ${way.join(', ')}`).toBeLessThanOrEqual(2);
        // Half of what the panel takes, as the page is in the middle of the rest.
        const by = Math.abs((way.at(-1) ?? 0) - (way[0] ?? 0));
        expect(Math.abs(by - (name.startsWith('comments') ? 160 : 84)), name).toBeLessThan(2);
      }
    });

test('with ads on the page none is in view or asked for while a file is open, and the places come back', async ({
  page,
  context,
}) => {
  const build = adBuilds.find(({ slots }) => slots === undefined);
  if (build === undefined) throw new Error('There is no build with the default places for ads');
  const google = await standInForGoogle(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(build.origin + tool(ID, 'en'));
  const places = page.locator('aside[data-ad-slot]:visible');
  const units = page.locator('ins iframe');
  await expect(units.first()).toBeVisible();
  const count = await places.count();
  const unitCount = await units.count();
  expect(unitCount).toBe(count);
  const asked = () => google.asked.filter((one) => one.url().includes('slotname=')).length;
  const before = asked();

  const input = page.frameLocator('#tool-frame iframe').locator('input[type=file]').first();
  await expect(input).toBeAttached();
  const frame = page.frames().find((one) => one.url().startsWith(build.tool));
  if (frame === undefined) throw new Error('The tool frame did not load');
  await chooseFiles(frame, [pdfFile('report.pdf', 3)]);
  await expect(drawn(frame)).toBeVisible({ timeout: 30_000 });
  await expect(places).toHaveCount(0);
  // Another size of the window is no reason to ask for more.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.setViewportSize({ width: 1440, height: 900 });
  await useTool(frame, 'text');
  expect(asked()).toBe(before);

  await press(frame.locator('.file-name'));
  await press(frame.getByRole('menuitem', { name: says('fileClose') }));
  await expect(places).toHaveCount(count);
  await expect(units).toHaveCount(unitCount);
  expect(asked()).toBe(before);
  expect(google.others).toEqual([]);
});

for (const locale of siteLocales.filter((one) =>
  toolPages.some(({ id, locale }) => id === ID && locale === one),
))
  test(`${locale}: on a phone the pill of a tool is one line, and the number of the page stays in view`, async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    const frame = await openTool(page, tool(ID, locale));
    await chooseFiles(frame, [pdfFile('report.pdf', 3)]);
    await expect(drawn(frame)).toBeVisible({ timeout: 30_000 });
    for (const name of ['text', 'highlight', 'draw', 'line', 'shape', 'note'] as const) {
      await useTool(frame, name);
      const pill = frame.locator('.part-hint');
      await expect(pill, name).toBeVisible();
      const [hint, chip] = [
        await pill.boundingBox(),
        await frame.locator('[data-page=chip]').boundingBox(),
      ];
      expect(hint?.height, `${name}: ${await pill.innerText()}`).toBeLessThanOrEqual(42);
      expect((hint?.y ?? 0) + (hint?.height ?? 0), name).toBeLessThanOrEqual(chip?.y ?? 0);
    }
  });

for (const locale of siteLocales.filter((one) =>
  toolPages.some(({ id, locale }) => id === ID && locale === one),
))
  test(`${locale}: at no width do the buttons at the top lie over each other, and the file keeps its name`, async ({
    page,
  }) => {
    const frame = await openTool(page, tool(ID, locale));
    await chooseFiles(frame, [pdfFile('Lease agreement 2026.pdf', 3)]);
    await expect(drawn(frame)).toBeVisible({ timeout: 30_000 });
    for (const width of [320, 390, 768, 820, 1023, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const places = () =>
        frame.locator('.part-app-bar').evaluate((bar) => {
          const all = Array.from(bar.querySelectorAll('button, input'))
            .map((one) => {
              const { left, right } = one.getBoundingClientRect();
              return { name: one.getAttribute('aria-label') ?? one.textContent, left, right };
            })
            .filter(({ left, right }) => right > left)
            .sort((one, other) => one.left - other.left);
          const over = all.flatMap((one, at) => {
            const next = all[at + 1];
            return next !== undefined && one.right > next.left + 1 ? [[one.name, next.name]] : [];
          });
          const isOut = (all[0]?.left ?? 0) < 0 || (all.at(-1)?.right ?? 0) > innerWidth;
          return { over, isOut };
        });
      await expect.poll(places, String(width)).toEqual({ over: [], isOut: false });
      const name = await frame.locator('.file-name').boundingBox();
      expect(name?.width, String(width)).toBeGreaterThan(width < 360 ? 64 : 96);
    }
  });

test('the right mouse button has the actions of a thing and of words @cross', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, 'With a mouse');
  const frame = await open(page);
  await write(page, frame);
  const thing = frame.locator('[data-placed]');
  const bar = frame.locator('.part-floating-bar [data-action]');
  await expect(bar.first()).toBeVisible();
  await frame.locator('.stage .placed').click({ button: 'right' });
  const entries = frame.locator('[role=menu] [data-item]');
  await expect(entries.first()).toBeFocused();
  for (const id of ['edit', 'duplicate', 'delete'])
    await expect(frame.locator(`[role=menu] [data-item=${id}]`)).toBeVisible();
  // Escape takes the menu away alone, and the thing has the keys again.
  await page.keyboard.press('Escape');
  await expect(entries).toHaveCount(0);
  await expect(thing).toBeFocused();
  await frame.locator('.stage .placed').click({ button: 'right' });
  await press(frame.locator('[role=menu] [data-item=delete]'));
  await expect(thing).toHaveCount(0);
  // A word that is pressed is selected, and its bar is the menu.
  const word = frame.locator('.stage-page[data-number="0"] [data-word]').first();
  await word.click({ button: 'right', position: { x: 4, y: 4 } });
  await expect(frame.locator('.word-bar-room [data-action=highlight]')).toBeVisible();
  expect(await frame.evaluate(() => getSelection()?.toString().trim())).not.toBe('');
});
