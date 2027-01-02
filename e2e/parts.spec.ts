import { expect, test, type Page } from '@playwright/test';

/** The parts of the new look on their own page, which staging alone has (docs/design/parts.md). */
const PARTS = '/en/parts/';

async function open(page: Page, dir: 'ltr' | 'rtl' = 'ltr'): Promise<void> {
  await page.goto(PARTS);
  await expect(page.locator('[data-section]').first()).toBeVisible();
  if (dir === 'rtl') await page.getByRole('radio', { name: 'Arabic' }).check({ force: true });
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
