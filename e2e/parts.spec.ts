import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { likenessOf } from '../scripts/design/icon-likeness.ts';
import { doubleTap, dragTouch, fingersOn, longPress, pinch, spotOn } from './fingers.ts';
import {
  expectContrast,
  expectInsideWindow,
  expectNothingMoves,
  expectOneUndo,
  expectPageHeight,
  expectTargets,
  expectTextSizes,
  pageHeight,
} from './screen-measures.ts';

/** The parts of the new look on their own page, which staging alone has (docs/design/parts.md). */
const PARTS = '/en/parts/';

async function open(page: Page, dir: 'ltr' | 'rtl' = 'ltr'): Promise<void> {
  await page.goto(PARTS);
  await expect(page.locator('[data-section]').first()).toBeVisible();
  if (dir === 'rtl') await page.getByRole('radio', { name: 'Arabic' }).check();
  await expect(page.locator('.shop')).toHaveAttribute('dir', dir);
}

/** Of an element, in pixels of the window. */
const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).boundingBox();
  if (box === null) throw new Error(`${selector} is not there`);
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};

for (const dir of ['ltr', 'rtl'] as const) {
  test(`${dir}: the left handle of a thing is at its left, whatever the language @cross`, async ({
    page,
  }) => {
    await open(page, dir);
    const thing = page.locator('[data-thing]');
    await thing.scrollIntoViewIfNeeded();
    // The pages of the editor say "ltr" themselves. Nothing may depend on that.
    await thing.evaluate((element, now) => {
      element.setAttribute('dir', now);
      element.parentElement?.setAttribute('dir', now);
    }, dir);
    const around = await boxOf(page, '[data-thing]');
    for (const grip of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
      const corner = {
        x: grip.endsWith('left') ? around.x : around.right,
        y: grip.startsWith('top') ? around.y : around.bottom,
      };
      const knob = await boxOf(page, `[data-thing] [data-knob=${grip}]`);
      expect(Math.abs(knob.x + knob.width / 2 - corner.x), `${grip}, seen`).toBeLessThan(1);
      expect(Math.abs(knob.y + knob.height / 2 - corner.y), `${grip}, seen`).toBeLessThan(1);
      const handle = await boxOf(page, `[data-thing] [data-grip=${grip}]`);
      expect([handle.width, handle.height], grip).toEqual([44, 44]);
      expect(handle.x <= corner.x && handle.right >= corner.x, `${grip}, to press`).toBe(true);
      expect(handle.y <= corner.y && handle.bottom >= corner.y, `${grip}, to press`).toBe(true);
    }
  });

  test(`${dir}: a menu opens at the point that was pressed, and at its button @cross`, async ({
    page,
  }) => {
    await open(page, dir);
    const target = page.locator('[data-open=point]');
    await target.scrollIntoViewIfNeeded();
    const around = await boxOf(page, '[data-open=point]');
    const at = { x: Math.round(around.x + around.width / 2), y: Math.round(around.y + 20) };
    await page.mouse.click(at.x, at.y, { button: 'right' });
    const menu = await boxOf(page, '[role=menu]');
    // It begins at the point, along the line of text.
    const side = dir === 'ltr' ? menu.x : menu.right;
    expect(Math.abs(side - at.x)).toBeLessThanOrEqual(1);
    const isBelow = Math.abs(menu.y - at.y) <= 3;
    const isAbove = Math.abs(menu.bottom - at.y) <= 3;
    expect(isBelow || isAbove, JSON.stringify({ menu, at })).toBe(true);
    // Its text still runs as its language does.
    await expect(page.locator('[role=menu]')).toHaveCSS('direction', dir);
    await page.keyboard.press('Escape');

    const button = page.locator('[data-section="Icon buttons"] .part-text-button').first();
    await button.click();
    const from = await button.boundingBox();
    const below = await boxOf(page, '[role=menu]');
    if (from === null) throw new Error('The button is gone');
    const gap = dir === 'ltr' ? below.x - from.x : from.x + from.width - below.right;
    // At the same edge, unless the window ends there.
    const atEdge = below.x <= 9 || below.right >= (page.viewportSize()?.width ?? 0) - 25;
    expect(Math.abs(gap) <= 1 || atEdge, JSON.stringify({ below, from })).toBe(true);
  });
}

const PHONE = { width: 390, height: 844 };
const dialog = (page: Page) => page.getByRole('dialog');
const opener = (page: Page, name: string) => page.locator(`[data-open=${name}]`);
const section = (page: Page, name: string) => page.locator(`[data-section="${name}"]`);

/** The switches of the page, which are made of the parts as well. */
async function inTheDark(page: Page): Promise<void> {
  await page.getByRole('radio', { name: 'Dark' }).check();
  await expect(page.locator('.shop')).toHaveAttribute('data-zone', 'top');
}

for (const dir of ['ltr', 'rtl'] as const)
  for (const width of [390, 1280]) {
    test(`${dir}, ${String(width)} px: every part is large enough, can be read and stays in the window @cross`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await open(page, dir);
      await expectTargets(page.locator('.shop'));
      await expectTextSizes(page.locator('.shop'));
      const sideways = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways, 'The page can be pulled sideways').toBe(0);
    });
  }

test('every part can be read in light and dark colours', async ({ page }) => {
  await open(page);
  // The colours change in 120 ms.
  const isRead = () =>
    expect(async () => {
      await expectContrast(page.locator('.shop'));
    }).toPass({ timeout: 10_000 });
  await isRead();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('.shop')).toHaveCSS('background-color', 'rgb(11, 18, 32)');
  await isRead();
  await page.emulateMedia({ colorScheme: 'light' });
  await inTheDark(page);
  await isRead();
});

test('the page of the parts has no accessibility problems, also with something open', async ({
  page,
}) => {
  await open(page);
  const look = async () => {
    const { violations } = await new AxeBuilder({ page }).include('.shop').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
  };
  await look();
  for (const name of ['sheet', 'drop', 'question']) {
    await opener(page, name).click();
    await expect(page.locator('[role=dialog], [role=alertdialog]')).toBeVisible();
    await settled(page.locator('[role=dialog], [role=alertdialog]'));
    await look();
    await page.keyboard.press('Escape');
  }
});

/** Only after it has come in: what slides is not where it will be. */
async function settled(what: Locator): Promise<void> {
  await what.evaluate((element) =>
    Promise.all(element.getAnimations({ subtree: true }).map((one) => one.finished)),
  );
}

test.describe('on a phone', () => {
  test.use({ hasTouch: true, viewport: PHONE });

  test('a sheet slides over the page and moves nothing @cross', async ({ page }) => {
    await open(page);
    await opener(page, 'sheet').scrollIntoViewIfNeeded();
    await expectNothingMoves(section(page, 'What opens'), () => opener(page, 'sheet').tap());
    await settled(dialog(page));
    await expectInsideWindow(dialog(page), 'The sheet');
    const box = await dialog(page).boundingBox();
    expect(box?.height).toBeLessThanOrEqual(PHONE.height * 0.7 + 1);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo(PHONE.height, 0);
    await expectTargets(dialog(page));
    await expectTextSizes(dialog(page));
    await expectContrast(dialog(page));
  });

  test('a finger pulls a sheet down by its head @cross', async ({ page, browserName }) => {
    await open(page);
    const head = page.locator('.part-sheet-head');
    await opener(page, 'sheet').tap();
    await settled(dialog(page));
    // A little, and slowly: it comes back.
    const from = await spotOn(head, { x: 60, y: 14 });
    await dragTouch(page, from, { x: from.x, y: from.y + 40 }, { rest: 200 });
    await expect(dialog(page)).toBeVisible();
    await expect
      .poll(async () => Math.round((await spotOn(head, { x: 60, y: 14 })).y))
      .toBe(Math.round(from.y));
    await dragTouch(page, from, { x: from.x, y: from.y + 260 }, { rest: 200 });
    await expect(dialog(page)).toHaveCount(0);
    // Safari gives no button the focus when it is pressed, so there is none to give back.
    if (browserName !== 'webkit') await expect(opener(page, 'sheet')).toBeFocused();
  });

  test('a press beside a sheet closes it, and only that @cross', async ({ page }) => {
    await open(page);
    await opener(page, 'sheet').tap();
    await settled(dialog(page));
    await page.touchscreen.tap(190, 60);
    await expect(dialog(page)).toHaveCount(0);
  });

  test('a sheet stands on the keyboard of the phone', async ({ page }) => {
    await open(page);
    await opener(page, 'sheet').tap();
    await settled(dialog(page));
    // The page around a frame knows how high it is.
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--keyboard', '300px');
    });
    await expect
      .poll(async () => {
        const box = await dialog(page).boundingBox();
        return Math.round((box?.y ?? 0) + (box?.height ?? 0));
      })
      .toBe(PHONE.height - 300);
    await expectInsideWindow(dialog(page), 'The sheet over the keyboard');
  });

  test('a strip of options covers 56 px of the page and moves nothing @cross', async ({ page }) => {
    await open(page);
    const phone = page.locator('[data-frame=phone]');
    // The pages alone: here the strip stands in the same element as they do.
    const area = phone.locator('.shop-paper');
    await phone.scrollIntoViewIfNeeded();
    const withStrip = await pageHeight(area);
    await expectNothingMoves(phone.locator('.shop-paper'), () =>
      phone.getByRole('button', { name: 'Done' }).tap(),
    );
    await expect(phone.getByRole('button', { name: 'Done' })).toHaveCount(0);
    expect((await pageHeight(area)) - withStrip).toBe(56);
    await expectPageHeight(area, 390);
    await expectNothingMoves(phone.locator('.shop-paper'), () =>
      phone.locator('.part-tool').nth(2).tap(),
    );
  });

  test('a finger moves a thing and pulls its corner @cross', async ({ page }) => {
    await open(page);
    const thing = page.locator('[data-thing]');
    await thing.scrollIntoViewIfNeeded();
    const before = await boxOf(page, '[data-thing]');
    const from = await spotOn(thing);
    await dragTouch(page, from, { x: from.x + 30, y: from.y - 40 });
    const moved = await boxOf(page, '[data-thing]');
    expect(Math.round(moved.x - before.x)).toBe(30);
    expect(Math.round(moved.y - before.y)).toBe(-40);
    const corner = await spotOn(page.locator('[data-grip=bottom-right]'));
    await dragTouch(page, corner, { x: corner.x - 50, y: corner.y - 20 });
    const smaller = await boxOf(page, '[data-thing]');
    expect(smaller.width).toBeLessThan(moved.width - 20);
    expect(smaller.x).toBeCloseTo(moved.x, 0);
  });

  test('fingers: what a page hears of a pinch, a long press and two taps @cross', async ({
    page,
  }) => {
    await page.setContent(`<body style="margin:0;touch-action:none;height:844px"><script>
      heard = [];
      for (const name of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click'])
        addEventListener(name, ({ type, pointerId, pointerType, clientX, clientY, timeStamp }) =>
          heard.push({ type, pointerId, pointerType, x: clientX, y: clientY, at: timeStamp }));
    </script></body>`);
    interface Heard {
      type: string;
      pointerId: number;
      pointerType: string;
      x: number;
      y: number;
      at: number;
    }
    const heard = async () => {
      const all = await page.evaluate(() =>
        (globalThis as unknown as { heard: Heard[] }).heard.splice(0),
      );
      const of = (type: string) => all.filter((one) => one.type === type);
      return { all, downs: of('pointerdown'), moves: of('pointermove'), ups: of('pointerup') };
    };

    await pinch(page, { on: { x: 195, y: 400 }, from: 80, to: 240 });
    const two = await heard();
    expect(two.downs.map(({ x }) => Math.round(x))).toEqual([155, 235]);
    expect(new Set(two.downs.map(({ pointerId }) => pointerId)).size).toBe(2);
    expect(two.ups.map(({ x }) => Math.round(x)).sort((a, b) => a - b)).toEqual([75, 315]);
    expect(two.all.every(({ pointerType }) => pointerType === 'touch')).toBe(true);

    await longPress(page, { x: 100, y: 200 }, { ms: 600 });
    const long = await heard();
    expect(long.downs).toHaveLength(1);
    expect((long.ups[0]?.at ?? 0) - (long.downs[0]?.at ?? 0)).toBeGreaterThanOrEqual(590);

    await doubleTap(page, { x: 100, y: 200 });
    const taps = await heard();
    expect(taps.downs).toHaveLength(2);
    expect((taps.downs[1]?.at ?? 0) - (taps.downs[0]?.at ?? 0)).toBeLessThan(300);

    const fingers = await fingersOn(page);
    await fingers.put(0, { x: 50, y: 50 });
    await fingers.cancel();
    expect((await heard()).all.at(-1)?.type).toBe('pointercancel');
  });
});

test('the measures name what is wrong @cross', async ({ page }) => {
  await page.setContent(`<body style="margin:0;background:#fff">
    <style>@keyframes go { to { transform: translateX(40px) } }</style>
    <button style="width:30px;height:30px;padding:0;margin:20px" aria-label="Small"></button>
    <button id="room" style="width:30px;height:30px;padding:0;margin:20px;position:relative" aria-label="Roomy">
      <i style="position:absolute;inset:-9px"></i></button>
    <div style="border:1px solid;display:flex;width:200px"><input aria-label="Flat"
      style="height:42px;border:0;padding:0;margin:0;font-size:16px;box-sizing:border-box"></div>
    <p style="font-size:11px">Tiny</p><p style="color:#999">Pale</p>
    <div id="thing" style="width:50px;height:50px;background:#eee"></div>
    <div id="far" style="position:absolute;left:0;top:-20px;width:9px;height:9px"></div>
    <output>0</output></body>`);
  const body = page.locator('body');
  await expect(expectTargets(body)).rejects.toThrow(/'Small' .*3[01] x 3[01]/);
  // Its box is 44 px high, and a press on the edge of that does nothing.
  await expect(expectTargets(body)).rejects.toThrow(/'Flat' .* x 42/);
  await expectTargets(body, { except: '[aria-label=Small], [aria-label=Flat]' });
  await expect(expectTextSizes(body)).rejects.toThrow(/'Tiny': 11 px/);
  await expect(expectContrast(body)).rejects.toThrow(/'Pale': 2\.85/);
  await expect(expectInsideWindow(page.locator('#far'), 'The dot')).rejects.toThrow(/The dot/);
  const thing = page.locator('#thing');
  await expectNothingMoves(thing, () => page.mouse.click(5, 5));
  // There and back again, which looks the same before and after.
  await expect(
    expectNothingMoves(thing, () =>
      thing.evaluate((element) => {
        element.style.animation = 'go 80ms';
      }),
    ),
  ).rejects.toThrow(/The page moved/);
  const count = page.locator('output');
  const add = (by: number) => () =>
    count.evaluate((element, more) => {
      element.textContent = String(Number(element.textContent) + more);
    }, by);
  const read = () => count.textContent();
  await expectOneUndo('Adding', { read, act: add(1), undo: add(-1) });
  await expect(expectOneUndo('Adding two', { read, act: add(2), undo: add(-1) })).rejects.toThrow(
    /Adding two is not undone by one undo/,
  );
});

test('a menu by keyboard: arrows, letters, Enter and Escape, and the focus goes back @cross', async ({
  page,
}) => {
  await open(page);
  const button = section(page, 'Icon buttons')
    .getByRole('button', { name: /^letter\.pdf/ })
    .first();
  const item = (name: string) => page.getByRole('menuitem', { name });
  await button.focus();
  await page.keyboard.press('ArrowDown');
  await expect(item('Rename')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(item('Open another file')).toBeFocused();
  await page.keyboard.press('End');
  await expect(item('Close')).toBeFocused();
  // Round to the first one.
  await page.keyboard.press('ArrowDown');
  await expect(item('Rename')).toBeFocused();
  await page.keyboard.press('o');
  await expect(item('Open another file')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(item('Rename')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(button).toBeFocused();
});

test('a menu entry that is off says so and does nothing', async ({ page }) => {
  await open(page);
  await opener(page, 'point').click({ button: 'right' });
  const off = page.getByRole('menuitem', { name: 'Edit' });
  await expect(off).toHaveAttribute('aria-disabled', 'true');
  await off.click({ force: true });
  await expect(page.getByRole('menu')).toBeVisible();
  await expect(page.getByRole('menuitemcheckbox', { name: 'Bold' })).toBeChecked();
});

test('a button that is off keeps its place in the order of Tab, and does nothing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const next = page.locator('[data-frame=wide]').getByRole('button', { name: 'Next page' });
  const previous = page.locator('[data-frame=wide]').getByRole('button', { name: 'Previous page' });
  const field = page.locator('[data-frame=wide]').getByRole('spinbutton', { name: 'Page' });
  await expect(previous).toHaveAttribute('aria-disabled', 'true');
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('2');
  // Now it is the other one that is off, and the focus is not lost.
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await expect(next).toBeFocused();
  await next.click({ force: true });
  await expect(field).toHaveValue('2');
});

for (const name of ['sheet', 'drop', 'question'] as const) {
  test(`${name}: Tab stays as it should, and Escape closes it @cross`, async ({
    page,
    browserName,
  }) => {
    await open(page);
    await opener(page, name).focus();
    await page.keyboard.press('Enter');
    const surface = page.locator('[role=dialog], [role=alertdialog]');
    await expect(surface).toBeVisible();
    await expect.poll(() => surface.evaluate((e) => e.contains(document.activeElement))).toBe(true);
    // Safari goes to fields alone with Tab, unless a setting of the Mac says otherwise.
    if (name !== 'drop' && browserName !== 'webkit')
      for (let times = 0; times < 12; times++) {
        await page.keyboard.press(times < 8 ? 'Tab' : 'Shift+Tab');
        expect(await surface.evaluate((e) => e.contains(document.activeElement))).toBe(true);
      }
    await page.keyboard.press('Escape');
    await expect(surface).toHaveCount(0);
    await expect(opener(page, name)).toBeFocused();
  });
}

test('Escape closes only what lies on top @cross', async ({ page }) => {
  await open(page);
  await opener(page, 'either').click();
  await dialog(page).getByRole('radio', { name: 'Image' }).check();
  const button = dialog(page).getByRole('button', { name: 'More' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toBeVisible();
  await expectInsideWindow(page.getByRole('menu'));
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
});

test('a panel at the end of a bar, and a password that can be seen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const wide = page.locator('[data-frame=wide]');
  await wide.getByRole('button', { name: 'Save options' }).click();
  await expect(dialog(page)).toBeVisible();
  await expectInsideWindow(dialog(page));
  const field = dialog(page).getByLabel('Password', { exact: true });
  await expect(field).toHaveAttribute('type', 'password');
  await dialog(page).getByRole('button', { name: 'Show the password' }).click();
  await expect(field).toHaveAttribute('type', 'text');
  // A press on the button that opened it closes it, and does not open it again.
  await wide.getByRole('button', { name: 'Save options' }).click();
  await expect(dialog(page)).toHaveCount(0);
});

test('a question is not closed by a press beside it', async ({ page }) => {
  await open(page);
  await opener(page, 'question').click();
  const question = page.getByRole('alertdialog', { name: 'Close without saving?' });
  await expect(question.getByRole('button', { name: 'Keep editing' })).toBeFocused();
  await page.mouse.click(5, 5);
  await expect(question).toBeVisible();
  await question.getByRole('button', { name: 'Keep editing' }).click();
  await expect(question).toHaveCount(0);
});

test('the same content is a panel on a wide window and a sheet on a narrow one', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  await opener(page, 'either').click();
  await expect(page.locator('.part-drop')).toBeVisible();
  await page.setViewportSize(PHONE);
  await expect(page.locator('.part-sheet')).toBeVisible();
  await expect(page.locator('.part-drop')).toHaveCount(0);
});

test('a choice by keyboard: one stop for Tab, and arrows inside @cross', async ({ page }) => {
  await open(page, 'rtl');
  const first = page.locator('[data-lies=light]').getByRole('radio', { name: 'كما هو' });
  await first.focus();
  await page.keyboard.press('ArrowDown');
  await expect(
    page.locator('[data-lies=light]').getByRole('radio', { name: 'أصغر' }),
  ).toBeChecked();
});

test('a hint leaves after 4 seconds, and comes once in a visit', async ({ page }) => {
  await page.clock.install();
  await open(page);
  const hint = page.locator('[data-hint]');
  await expect(hint).toBeVisible();
  await page.clock.runFor(3500);
  await expect(hint).toBeVisible();
  await page.clock.runFor(1000);
  await expect(hint).toHaveCount(0);
  // Everything is made anew in the other language, and it does not come again.
  await page.getByRole('radio', { name: 'Arabic' }).check();
  await expect(page.locator('.shop')).toHaveAttribute('dir', 'rtl');
  await expect(hint).toHaveCount(0);
});

test('a hint leaves with the first key, and is read out @cross', async ({ page }) => {
  await open(page);
  const hint = page.locator('[data-hint]');
  await expect(page.getByRole('status').filter({ has: hint })).toHaveText(
    'Drag to move. Pull a corner to resize.',
  );
  await page.keyboard.press('Shift');
  await expect(hint).toHaveCount(0);
});

test.describe('the bar at a thing', () => {
  const bar = (page: Page) => page.locator('.part-floating-bar');
  /** From the lower edge of the bar to the thing. */
  const gap = async (page: Page) => {
    const [own, thing] = [
      await boxOf(page, '.part-floating-bar'),
      await boxOf(page, '[data-thing]'),
    ];
    return Math.round(thing.y - own.bottom);
  };

  test('stays 12 px above it while the pages scroll, and leaves with it @cross', async ({
    page,
  }) => {
    await open(page);
    await bar(page).scrollIntoViewIfNeeded();
    await expect.poll(() => gap(page)).toBe(12);
    const scroll = (by: number) =>
      page.locator('[data-scroller]').evaluate((element, top) => {
        element.scrollBy(0, top);
      }, by);
    await scroll(60);
    await expect.poll(() => gap(page)).toBe(12);
    // No room above it any more.
    await scroll(200);
    await expect.poll(() => gap(page)).toBeLessThan(0);
    await expect(bar(page)).toBeVisible();
    await scroll(2000);
    await expect(bar(page)).toBeHidden();
    await scroll(-2260);
    await expect.poll(() => gap(page)).toBe(12);
  });

  for (const dir of ['ltr', 'rtl'] as const)
    test(`${dir}: folds into "More" on a phone, and keeps "Delete" @cross`, async ({ page }) => {
      await page.setViewportSize(PHONE);
      await open(page, dir);
      await bar(page).scrollIntoViewIfNeeded();
      await expect(bar(page).locator('[data-action=delete]')).toBeVisible();
      await expect(bar(page).locator('[data-action=file]')).toHaveCount(0);
      await expectInsideWindow(bar(page), 'The bar');
      await expectTargets(bar(page));
      await bar(page).locator('[data-fold-more] button').click();
      await expect(page.locator('[role=menu] [data-item=file]')).toBeVisible();
      await expectInsideWindow(page.locator('[role=menu]'), 'The menu');
    });

  test('is one stop for Tab, and goes with its thing', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page);
    await bar(page).locator('[data-action=duplicate]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(bar(page).locator('[data-action=file]')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(bar(page).locator('[data-action=delete]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(bar(page)).toHaveCount(0);
    await expect(page.locator('[data-thing]')).toHaveCount(0);
  });
});

test('without movement nothing slides, and nothing is left out', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await opener(page, 'sheet').click();
  const times = await dialog(page).evaluate((element) =>
    element.getAnimations({ subtree: true }).map((one) => one.effect?.getComputedTiming().duration),
  );
  expect(times.filter((time) => time !== 0)).toEqual([]);
  await expectInsideWindow(dialog(page));
});

test('with the colours of the system, what is chosen and what has the focus can be told', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'The others have no such emulation');
  await page.emulateMedia({ forcedColors: 'active' });
  await open(page);
  const looks = (what: Locator) =>
    what.evaluate((element) => {
      const { backgroundColor, color, borderColor, outlineStyle } = getComputedStyle(element);
      return JSON.stringify({ backgroundColor, color, borderColor, outlineStyle });
    });
  const tools = section(page, 'Tool buttons and chips').locator('[data-lies=light] .part-tool');
  expect(await looks(tools.nth(3))).not.toBe(await looks(tools.nth(0)));
  const faces = page.locator('[data-lies=light] .part-segment-face');
  expect(await looks(faces.nth(0))).not.toBe(await looks(faces.nth(1)));
  await opener(page, 'sheet').focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(opener(page, 'sheet')).toHaveCSS('outline-style', 'solid');
});

test('the page of the parts is not for search engines, and no page leads to it', async ({
  request,
}) => {
  expect(await (await request.get(PARTS)).text()).toMatch(/<meta name="robots" content="noindex/);
  expect(await (await request.get('/en/')).text()).not.toContain(PARTS);
});

test('the icons stay in their box, and no two are alike', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'The drawing that is compared needs another canvas there');
  await open(page);
  const icons = await page.locator('[data-part-icon]').evaluateAll((all) =>
    all.map((one) => {
      const path = one.querySelector('path');
      if (path === null) throw new Error('No icon');
      const { x, y, width, height } = path.getBBox();
      return {
        name: one.getAttribute('data-part-icon') ?? '',
        path: path.getAttribute('d') ?? '',
        // With half of the line.
        reach: [x, y, 24 - x - width, 24 - y - height].map((side) => side - 1),
      };
    }),
  );
  expect(icons.length).toBeGreaterThan(50);
  expect(icons.filter(({ reach }) => Math.min(...reach) < 0).map(({ name }) => name)).toEqual([]);
  const all = await likenessOf(
    page,
    Object.fromEntries(icons.map(({ name, path }) => [name, { path }])),
  );
  expect(all.filter(({ alike }) => alike >= 0.8)).toEqual([]);
});
