import { expect, test, type Frame, type Page } from '@playwright/test';
import { fingersOn, pinch, slideTwo } from './fingers.ts';
import { chooseFiles, openTool, pdfFile, press, toolPages } from './frame.ts';
import { photoJpeg } from '../fixtures/pictures.ts';
import { picture } from './picture-ui.ts';

/** Every tool with a box on a page or a picture. */
const TOOLS = ['crop', 'crop-image', 'redact'] as const;
type Tool = (typeof TOOLS)[number];
type Point = readonly [x: number, y: number];

/** What each part of a box does to its sides when it is pulled. */
const PULLS = {
  'top-left': ['left', 'top'],
  top: ['top'],
  'top-right': ['right', 'top'],
  left: ['left'],
  right: ['right'],
  'bottom-left': ['left', 'bottom'],
  bottom: ['bottom'],
  'bottom-right': ['right', 'bottom'],
} as const;
/** A drag has to end this close to the pointer, in pixels. */
const CLOSE = 2;
const STEPS = 30;

const box = (frame: Frame) => frame.locator('[data-box]');

async function open(page: Page, id: Tool, locale = 'en') {
  const path = toolPages.find((item) => item.id === id && item.locale === locale)?.path;
  const frame = await openTool(page, path);
  await chooseFiles(frame, [
    id === 'crop-image'
      ? picture('photo.jpg', photoJpeg({ size: [1200, 800] }), 'image/jpeg')
      : pdfFile('report.pdf', 2),
  ]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible({ timeout: 30_000 });
  return frame;
}

async function rectOf(at: ReturnType<typeof box>) {
  const rect = await at.boundingBox();
  if (rect === null) throw new Error('Not in view');
  const { x, y, width, height } = rect;
  return { left: x, top: y, right: x + width, bottom: y + height };
}
const middle = async (at: ReturnType<typeof box>): Promise<Point> => {
  const { left, top, right, bottom } = await rectOf(at);
  return [(left + right) / 2, (top + bottom) / 2];
};

type Drag = (from: Point, by: Point) => Promise<void>;

const byMouse =
  (page: Page): Drag =>
  async ([x, y], [across, down]) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + across, y + down, { steps: STEPS });
    await page.mouse.up();
  };

/** Playwright has no finger that moves, so this asks Chromium for one. */
const byFinger = async (page: Page): Promise<Drag> => {
  const session = await page.context().newCDPSession(page);
  return async ([x, y], [across, down]) => {
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: Point[]) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(([left, top]) => ({ x: left, y: top })),
      });
    await touch('touchStart', [[x, y]]);
    for (let step = 1; step <= STEPS; step++) {
      await touch('touchMove', [[x + (across * step) / STEPS, y + (down * step) / STEPS]]);
    }
    await touch('touchEnd', []);
  };
};

/** Draws a box over the middle of what is shown. */
async function drawFirst(frame: Frame, drag: Drag) {
  const area = await rectOf(frame.locator('.stage'));
  const [wide, high] = [area.right - area.left, area.bottom - area.top];
  await drag([area.left + wide * 0.25, area.top + high * 0.25], [wide * 0.45, high * 0.45]);
  await expect(box(frame)).toHaveCount(1);
  const drawn = await rectOf(box(frame));
  expect(Math.abs(drawn.right - (area.left + wide * 0.7))).toBeLessThanOrEqual(CLOSE);
  expect(Math.abs(drawn.bottom - (area.top + high * 0.7))).toBeLessThanOrEqual(CLOSE);
}

/** Three times in a row, each from where the last one ended. Together they lead back, away from the edges. */
const THREE: readonly Point[] = [
  [-26, -19],
  [17, 23],
  [9, -4],
];

async function pullEverything(frame: Frame, drag: Drag) {
  await drawFirst(frame, drag);
  for (const [grip, sides] of Object.entries(PULLS)) {
    for (const by of THREE) {
      const before = await rectOf(box(frame));
      await drag(await middle(frame.locator(`[data-grip=${grip}]`)), by);
      const after = await rectOf(box(frame));
      for (const side of ['left', 'top', 'right', 'bottom'] as const) {
        const isPulled = (sides as readonly string[]).includes(side);
        const wanted = isPulled ? by[side === 'left' || side === 'right' ? 0 : 1] : 0;
        const apart = Math.abs(after[side] - before[side] - wanted);
        expect(apart, `${grip} by ${by.join()}: ${side}`).toBeLessThanOrEqual(CLOSE);
      }
    }
  }
  for (const by of THREE) {
    const before = await rectOf(box(frame));
    await drag(await middle(box(frame)), by);
    const after = await rectOf(box(frame));
    for (const side of ['left', 'top', 'right', 'bottom'] as const) {
      const wanted = by[side === 'left' || side === 'right' ? 0 : 1];
      const apart = Math.abs(after[side] - before[side] - wanted);
      expect(apart, `move by ${by.join()}: ${side}`).toBeLessThanOrEqual(CLOSE);
    }
  }
}

for (const id of TOOLS) {
  test(`${id}: a new box is there from the first movements, also along a line`, async ({
    page,
  }) => {
    const frame = await open(page, id);
    const area = await rectOf(frame.locator('.stage'));
    const [wide, high] = [area.right - area.left, area.bottom - area.top];
    // Until it is let go, `redact` has it beside its boxes.
    const drawn = frame.locator(id === 'redact' ? '.redact-layer > .placed' : '[data-box]').last();
    for (const [across, down] of [
      [0.2, 0.3],
      [0.2, 0.7],
    ] as const) {
      const [x, y] = [area.left + wide * across, area.top + high * down];
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (const far of [8, 16, 24, 80]) {
        await page.mouse.move(x + far, y);
        await expect
          .poll(async () => Math.abs((await rectOf(drawn)).right - x - far))
          .toBeLessThanOrEqual(CLOSE);
      }
      await page.mouse.up();
    }
  });

  test(`${id}: every part of the box follows the pointer, three times in a row @cross`, async ({
    page,
  }) => {
    await pullEverything(await open(page, id), byMouse(page));
  });

  test(`${id}, ar: a corner follows the pointer in a page that mirrors @cross`, async ({
    page,
  }) => {
    const frame = await open(page, id, 'ar');
    const drag = byMouse(page);
    await drawFirst(frame, drag);
    for (const [across, down] of THREE) {
      const before = await rectOf(box(frame));
      await drag(await middle(frame.locator('[data-grip=bottom-right]')), [across, down]);
      const after = await rectOf(box(frame));
      expect(Math.abs(after.right - before.right - across)).toBeLessThanOrEqual(CLOSE);
      expect(Math.abs(after.bottom - before.bottom - down)).toBeLessThanOrEqual(CLOSE);
      expect(Math.abs(after.left - before.left)).toBeLessThanOrEqual(CLOSE);
    }
  });

  test(`${id}: the parts to pull are large enough for a finger`, async ({ page }) => {
    const frame = await open(page, id);
    await drawFirst(frame, byMouse(page));
    const sizes = await frame
      .locator('[data-grip]')
      .evaluateAll((grips) =>
        grips.map(({ clientWidth, clientHeight }) => [clientWidth, clientHeight]),
      );
    expect(sizes).toHaveLength(8);
    for (const size of sizes.flat()) expect(size).toBeGreaterThanOrEqual(44);
  });
}

test.describe('with a finger', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium can be told to drag.');
  for (const id of TOOLS) {
    test(`${id}: every part of the box follows it, three times in a row`, async ({ page }) => {
      await pullEverything(await open(page, id), await byFinger(page));
    });
  }
});

test.describe('with two fingers', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  for (const id of TOOLS) {
    test(`${id}: what the fingers did last counts, also if the screen had no time to show it @cross`, async ({
      page,
    }) => {
      const frame = await open(page, id);
      const area = await rectOf(frame.locator('.stage'));
      const [wide, high] = [area.right - area.left, area.bottom - area.top];
      const finger = await fingersOn(page);
      const at = (share: number) => ({
        x: area.left + wide * share,
        y: area.top + high * share * 0.6,
      });
      for (const share of [0.25, 0.4, 0.5, 0.6]) await finger.put(0, at(share));
      await finger.liftAll();
      const before = await rectOf(box(frame));
      const [x, y] = await middle(box(frame));
      // No picture of the screen comes until the fingers are gone, as on a slow phone.
      await frame.evaluate(() => {
        const own = Object.getOwnPropertyDescriptors(window);
        const waiting = new Map<number, FrameRequestCallback>();
        window.requestAnimationFrame = (act) => {
          waiting.set(-1 - waiting.size, act);
          return -waiting.size;
        };
        window.cancelAnimationFrame = (id) => {
          waiting.delete(id);
        };
        addEventListener('touchend', () => {
          setTimeout(() => {
            Object.defineProperty(window, 'requestAnimationFrame', own.requestAnimationFrame);
            Object.defineProperty(window, 'cancelAnimationFrame', own.cancelAnimationFrame);
            for (const act of waiting.values()) requestAnimationFrame(act);
          });
        });
      });
      await pinch(page, { on: { x, y }, from: 50, to: 70, angle: 45 });
      await expect
        .poll(async () => {
          const after = await rectOf(box(frame));
          return Math.round(((after.right - after.left) / (before.right - before.left)) * 10) / 10;
        })
        .toBe(1.4);
    });
    test(`${id}: on the box they resize it, and beside it the page @cross`, async ({ page }) => {
      const frame = await open(page, id);
      const area = await rectOf(frame.locator('.stage'));
      const [wide, high] = [area.right - area.left, area.bottom - area.top];
      // Small enough to leave room beside it.
      const finger = await fingersOn(page);
      const at = (across: number, down: number) => ({
        x: area.left + wide * across,
        y: area.top + high * down,
      });
      await finger.put(0, at(0.25, 0.2));
      for (const share of [0.3, 0.4, 0.5, 0.6]) await finger.put(0, at(share, share * 0.6));
      await finger.liftAll();
      await expect(box(frame)).toHaveCount(1);
      const before = await rectOf(box(frame));
      const [x, y] = await middle(box(frame));
      await pinch(page, { on: { x, y }, from: 50, to: 70, angle: 45 });
      const after = await rectOf(box(frame));
      const [width, height] = [before.right - before.left, before.bottom - before.top];
      expect((after.right - after.left) / width).toBeCloseTo(1.4, 1);
      expect((after.bottom - after.top) / height).toBeCloseTo(1.4, 1);
      expect(Math.abs((after.left + after.right) / 2 - x)).toBeLessThanOrEqual(CLOSE + 1);
      expect(Math.abs((after.top + after.bottom) / 2 - y)).toBeLessThanOrEqual(CLOSE + 1);
      expect((await rectOf(frame.locator('.stage'))).right).toBeCloseTo(area.right, 0);
      // Beside it: another size of the page, and no new box.
      const beside = { x: area.left + wide / 2, y: area.top + high * 0.85 };
      await pinch(page, { on: beside, from: 50, to: 90, angle: 10 });
      await expect(box(frame)).toHaveCount(1);
      await expect
        .poll(async () => {
          const larger = await rectOf(frame.locator('.stage'));
          return (larger.right - larger.left) / wide;
        })
        .toBeGreaterThan(1.5);
      const larger = await rectOf(frame.locator('.stage'));
      const grown = await rectOf(box(frame));
      const shareOf = (one: typeof larger, whole: typeof larger) =>
        (one.right - one.left) / (whole.right - whole.left);
      expect(shareOf(grown, larger)).toBeCloseTo(shareOf(after, area), 2);
    });
  }

  test('redact: two fingers go through the page while drawing is on @cross', async ({ page }) => {
    const frame = await open(page, 'redact');
    for (let step = 0; step < 3; step++) await press(frame.locator('[data-zoom=plus]'));
    const view = await rectOf(frame.locator('.stage-scroller'));
    const on = { x: (view.left + view.right) / 2, y: (view.top + view.bottom) / 2 };
    const before = await rectOf(frame.locator('.stage'));
    const two = (up: number) =>
      [
        { x: on.x - 30, y: on.y - up },
        { x: on.x + 30, y: on.y - up },
      ] as const;
    await slideTwo(page, two(0), two(80));
    await expect
      .poll(async () => Math.round(before.top - (await rectOf(frame.locator('.stage'))).top))
      .toBe(80);
    await expect(box(frame)).toHaveCount(0);
  });
});
