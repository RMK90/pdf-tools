import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator } from '@pdf-tools/i18n';
import { between, dragTouch, fingersOn, slideTwo, type Spot } from './fingers.ts';
import { chooseFiles, openTool, pdfFile, press, toolPages } from './frame.ts';
import { tick } from './pages-ui.ts';

/** How things on a page are handled: docs/tools/signing.md, "Handling". */
const WORK = { timeout: 30_000 };
const PHONE = { width: 390, height: 844 };
const t = createTranslator('en');

interface Box extends Spot {
  readonly width: number;
  readonly height: number;
}
const boxOf = async (locator: Locator): Promise<Box> => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('Not visible');
  return box;
};
const middleOf = ({ x, y, width, height }: Box): Spot => ({ x: x + width / 2, y: y + height / 2 });
/** Two places with a middle between them, this far apart on a slant. */
const around = ({ x, y }: Spot, apart: number): readonly [Spot, Spot] => {
  const by = apart / 2 / Math.SQRT2;
  return [
    { x: x - by, y: y - by },
    { x: x + by, y: y + by },
  ];
};
const near = (one: number, other: number, by = 2) => {
  expect(Math.abs(one - other), `${String(one)} and ${String(other)}`).toBeLessThanOrEqual(by);
};

function controls(frame: Frame) {
  return {
    frame,
    stage: frame.locator('.stage'),
    scroller: frame.locator('.stage-scroller'),
    placed: frame.locator('[data-placed]'),
    handle: (name: string) => frame.locator(`.placed-handle[data-handle="${name}"]`),
    larger: frame.locator('[data-zoom=plus]'),
    undo: frame.getByRole('button', { name: t('pages.undo'), exact: true }),
  };
}
type Ui = ReturnType<typeof controls>;

async function open(page: Page, id: 'sign' | 'add-text'): Promise<Ui> {
  const path = toolPages.find((one) => one.id === id && one.locale === 'en')?.path;
  const frame = await openTool(page, path);
  await chooseFiles(frame, [pdfFile('report.pdf', 2)]);
  const ui = controls(frame);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  return ui;
}
/** With a typed signature on the page, chosen, and all of the page in the window. */
async function signed(page: Page): Promise<Ui> {
  const ui = await open(page, 'sign');
  await tick(ui.frame.getByRole('radio', { name: t('sign.type'), exact: true }));
  await ui.frame.getByLabel(t('sign.name'), { exact: true }).fill('Ann Example');
  await press(ui.frame.locator('[data-action=add-name]'));
  await expect(ui.placed).toBeFocused();
  await ui.stage.hover();
  return ui;
}

test.describe('with the mouse', () => {
  for (const [name, across, down] of [
    ['top-left', -1, -1],
    ['top-right', 1, -1],
    ['bottom-left', -1, 1],
    ['bottom-right', 1, 1],
  ] as const) {
    test(`the corner ${name} resizes, and the one across from it stays @cross`, async ({
      page,
    }) => {
      const ui = await signed(page);
      const before = await boxOf(ui.placed);
      const grip = middleOf(await boxOf(ui.handle(name)));
      await page.mouse.move(grip.x, grip.y);
      await page.mouse.down();
      await page.mouse.move(grip.x + 40 * across, grip.y + 10 * down, { steps: 6 });
      await page.mouse.up();
      const after = await boxOf(ui.placed);
      near(after.width, before.width + 40, 4);
      near(after.width / after.height, before.width / before.height, 0.1);
      if (across > 0) near(after.x, before.x);
      else near(after.x + after.width, before.x + before.width);
      if (down > 0) near(after.y, before.y);
      else near(after.y + after.height, before.y + before.height);
    });
  }

  test('a thing stays under the pointer, and never jumps when it is let go @cross', async ({
    page,
  }) => {
    const ui = await signed(page);
    const before = await boxOf(ui.placed);
    const from = middleOf(before);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 50, from.y - 60, { steps: 6 });
    const held = ui.frame.locator('.placed[data-held=true]');
    await expect(held).toHaveCount(1);
    await expect.poll(async () => Math.round((await boxOf(ui.placed)).x - before.x)).toBe(50);
    // Where it is in every frame from here on.
    await ui.frame.evaluate(() => {
      const seen: number[] = [];
      (window as unknown as { seen: number[] }).seen = seen;
      const look = () => {
        seen.push(document.querySelector('[data-placed]')?.getBoundingClientRect().x ?? NaN);
        if (seen.length < 30) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.mouse.up();
    await expect(held).toHaveCount(0);
    const seen = async () =>
      ui.frame.evaluate(() => (window as unknown as { seen: number[] }).seen);
    await expect.poll(async () => (await seen()).length).toBe(30);
    const places = await seen();
    expect(Math.max(...places) - Math.min(...places)).toBeLessThanOrEqual(1.5);
  });

  test('Escape puts a thing back while it is held @cross', async ({ page }) => {
    const ui = await signed(page);
    const before = await boxOf(ui.placed);
    const from = middleOf(before);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 50, from.y - 60, { steps: 6 });
    await page.keyboard.press('Escape');
    await expect(ui.frame.locator('.placed[data-held=true]')).toHaveCount(0);
    await page.mouse.up();
    const after = await boxOf(ui.placed);
    near(after.x, before.x, 1);
    near(after.y, before.y, 1);
  });

  test('the page scrolls under a thing that is held at its edge @cross', async ({ page }) => {
    const ui = await signed(page);
    await press(ui.larger);
    await press(ui.larger);
    await ui.placed.scrollIntoViewIfNeeded();
    const view = await boxOf(ui.scroller);
    const from = middleOf(await boxOf(ui.placed));
    const top = () => ui.scroller.evaluate((element) => element.scrollTop);
    const before = await top();
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    const edge = { x: from.x, y: view.y + view.height - 6 };
    await page.mouse.move(edge.x, edge.y, { steps: 8 });
    await expect.poll(top).toBeGreaterThan(before + 100);
    // The page still moves, and a slow computer sees the thing one picture behind it now and then. At the end of the
    // page the pointer goes on without it.
    await expect(async () => {
      const middle = middleOf(await boxOf(ui.placed));
      const [{ height }, sheet] = [await boxOf(ui.placed), await boxOf(ui.stage)];
      near(middle.x, edge.x, 3);
      near(middle.y, Math.min(edge.y, sheet.y + sheet.height - height / 2), 30);
    }).toPass();
    await page.mouse.up();
    const now = await top();
    await page.waitForTimeout(150);
    expect(await top()).toBe(now);
  });
});

test.describe('with fingers', () => {
  test.use({ hasTouch: true, viewport: PHONE });

  test('two fingers on a thing resize it around the middle between them @cross', async ({
    page,
  }) => {
    const ui = await signed(page);
    const [before, sheet] = [await boxOf(ui.placed), await boxOf(ui.stage)];
    const middle = middleOf(before);
    await slideTwo(page, around(middle, 40), around(middle, 60));
    const after = await boxOf(ui.placed);
    near(after.width / before.width, 1.5, 0.06);
    near(after.width / after.height, before.width / before.height, 0.1);
    near(middleOf(after).x, middle.x, 3);
    near(middleOf(after).y, middle.y, 3);
    // And the page stays as large as it is.
    near((await boxOf(ui.stage)).width, sheet.width, 1);
  });

  test('two fingers carry it along as well @cross', async ({ page }) => {
    const ui = await signed(page);
    const before = await boxOf(ui.placed);
    const middle = middleOf(before);
    const to = { x: middle.x + 20, y: middle.y - 50 };
    await slideTwo(page, around(middle, 50), around(to, 50));
    const after = await boxOf(ui.placed);
    near(after.width, before.width, 2);
    near(middleOf(after).x, to.x, 3);
    near(middleOf(after).y, to.y, 3);
  });

  test('what two fingers did last counts, also when they go before the next picture @cross', async ({
    page,
  }) => {
    const ui = await signed(page);
    const before = await boxOf(ui.placed);
    const middle = middleOf(before);
    const to = { x: middle.x + 20, y: middle.y - 50 };
    const fingers = await fingersOn(page, { isMade: true });
    const putAround = async (at: Spot) => {
      const [one, other] = around(at, 50);
      await fingers.putAll({ 0: one, 1: other });
    };
    await putAround(middle);
    await putAround(between(middle, to, 0.5));
    await expect
      .poll(async () => Math.round(middle.y - middleOf(await boxOf(ui.placed)).y))
      .toBe(25);
    // No picture comes until the fingers are gone.
    await ui.frame.evaluate(() => {
      const own = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = () => 1;
      addEventListener('touchend', () => (window.requestAnimationFrame = own), { capture: true });
    });
    await putAround(to);
    // One after the other, as a hand does.
    await fingers.lift(0);
    await fingers.lift(1);
    const after = await boxOf(ui.placed);
    near(after.width, before.width, 2);
    near(middleOf(after).x, to.x, 3);
    near(middleOf(after).y, to.y, 3);
  });

  test('two fingers beside it make the page larger, and leave the thing alone @cross', async ({
    page,
  }) => {
    const ui = await signed(page);
    const [before, sheet] = [await boxOf(ui.placed), await boxOf(ui.stage)];
    const beside = { x: sheet.x + sheet.width / 2, y: sheet.y + sheet.height * 0.85 };
    await slideTwo(page, around(beside, 50), around(beside, 90));
    await expect.poll(async () => (await boxOf(ui.stage)).width).toBeGreaterThan(sheet.width * 1.6);
    const [after, larger] = [await boxOf(ui.placed), await boxOf(ui.stage)];
    near(after.width / larger.width, before.width / sheet.width, 0.01);
  });

  test('two fingers that move together scroll the page @cross', async ({ page }) => {
    const ui = await open(page, 'add-text');
    await press(ui.larger);
    await press(ui.larger);
    await press(ui.larger);
    const view = await boxOf(ui.scroller);
    const [sheet, middle] = [await boxOf(ui.stage), middleOf(view)];
    await slideTwo(page, around(middle, 60), around({ x: middle.x - 40, y: middle.y - 90 }, 60));
    await expect.poll(async () => Math.round(sheet.y - (await boxOf(ui.stage)).y)).toBe(90);
    const after = await boxOf(ui.stage);
    near(sheet.x - after.x, 40);
    near(after.width, sheet.width, 1);
  });

  test('a second finger goes on from a drag, and the one that remains moves nothing by itself @cross', async ({
    page,
  }) => {
    const ui = await open(page, 'add-text');
    const sheet = await boxOf(ui.stage);
    const at = { x: sheet.x + sheet.width * 0.3, y: sheet.y + sheet.height * 0.5 };
    await page.touchscreen.tap(at.x, at.y);
    await page.keyboard.type('Ann Example');
    await page.keyboard.press('Escape');
    await expect(ui.placed.locator('canvas')).toBeVisible();
    const before = await boxOf(ui.placed);
    const from = middleOf(before);
    const hand = await fingersOn(page, { isMade: true });
    await hand.put(0, from);
    const to = { x: from.x + 30, y: from.y - 40 };
    for (const share of [0.25, 0.5, 0.75, 1]) await hand.put(0, between(from, to, share));
    const second = { x: to.x + 40, y: to.y + 40 };
    const rest = { x: second.x + 20, y: second.y + 20 };
    await hand.put(1, second);
    for (const share of [0.25, 0.5, 0.75, 1]) await hand.put(1, between(second, rest, share));
    const apart = 60 / 40;
    await expect
      .poll(async () => Math.abs((await boxOf(ui.placed)).width / before.width - apart))
      .toBeLessThan(0.02);
    const held = await boxOf(ui.placed);
    // The first finger is lifted, and the other one trembles.
    await hand.lift(0);
    await hand.put(1, { x: rest.x + 3, y: rest.y + 3 });
    await hand.lift(1);
    await expect(ui.frame.locator('.placed[data-held=true]')).toHaveCount(0);
    const after = await boxOf(ui.placed);
    near(after.x, held.x, 1.5);
    near(after.y, held.y, 1.5);
    near(after.width, held.width, 2);
    // All of it was one movement.
    await press(ui.undo);
    await expect(ui.placed).toHaveCount(1);
    await expect
      .poll(async () => Math.abs((await boxOf(ui.placed)).width - before.width))
      .toBeLessThan(2);
    near((await boxOf(ui.placed)).x, before.x, 2);
  });

  test('a finger scrolls over a thing until a tap has chosen it @cross', async ({ page }) => {
    const ui = await signed(page);
    const placed = await boxOf(ui.placed);
    const sheet = await boxOf(ui.stage);
    // Beside it, nothing is chosen any more.
    await page.touchscreen.tap(sheet.x + sheet.width / 2, sheet.y + sheet.height * 0.9);
    await expect(ui.frame.locator('.placed-frame')).toHaveCount(0);
    const from = middleOf(placed);
    await dragTouch(page, from, { x: from.x, y: from.y - 60 });
    near((await boxOf(ui.placed)).y, placed.y, 1);
    await expect(ui.frame.locator('.placed-frame')).toHaveCount(0);
    await page.touchscreen.tap(from.x, from.y);
    await expect(ui.frame.locator('.placed-frame')).toHaveCount(1);
    await dragTouch(page, from, { x: from.x, y: from.y - 60 });
    near((await boxOf(ui.placed)).y, placed.y - 60, 2);
  });

  test('a corner can be hit with a finger, and is 44 pixels large', async ({ page }) => {
    const ui = await signed(page);
    const before = await boxOf(ui.placed);
    const corner = await boxOf(ui.handle('bottom-right'));
    expect(corner.width).toBeGreaterThanOrEqual(44);
    expect(corner.height).toBeGreaterThanOrEqual(44);
    const from = { x: corner.x + 36, y: corner.y + 36 };
    const down = (30 * before.height) / before.width;
    await dragTouch(page, from, { x: from.x + 30, y: from.y + down });
    near((await boxOf(ui.placed)).width, before.width + 30, 2);
  });
});

test('a hand that rests beside a pen moves nothing', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium takes a pen from a test.');
  const ui = await signed(page);
  const before = await boxOf(ui.placed);
  const from = middleOf(before);
  const cdp = await page.context().newCDPSession(page);
  const pen = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', { x, y }: Spot) =>
    cdp.send('Input.dispatchMouseEvent', {
      ...{ type, x, y, pointerType: 'pen', button: 'left', clickCount: 1 },
      buttons: type === 'mouseReleased' ? 0 : 1,
    });
  await pen('mousePressed', from);
  const hand = await fingersOn(page);
  const palm = { x: from.x + 20, y: from.y + 5 };
  await hand.put(0, palm);
  await pen('mouseMoved', { x: from.x + 20, y: from.y });
  await hand.put(0, { x: palm.x, y: palm.y + 90 });
  await pen('mouseMoved', { x: from.x + 40, y: from.y });
  await hand.liftAll();
  await pen('mouseReleased', { x: from.x + 40, y: from.y });
  const after = await boxOf(ui.placed);
  near(after.x, before.x + 40, 2);
  near(after.y, before.y, 2);
  near(after.width, before.width, 1);
});
