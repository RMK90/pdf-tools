import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { similarity } from '@pdf-tools/golden/likeness';
import {
  drawingPng,
  nearness,
  photograph,
  scan,
  screenshot,
  type Drawing,
} from '../fixtures/quality.ts';
import { stepsOf } from '@pdf-tools/pdf-core/jpeg-steps';
import { howWritten } from '../apps/tool-frame/src/pictures/jpeg/source.ts';
import { startJpeg } from '../apps/tool-frame/src/pictures/jpeg/write.ts';
import { chooseFiles, resultLink } from './frame.ts';
import { press } from './pages-ui.ts';
import { colourAt, decoded, expectNear, open, picture, result, WORK } from './picture-ui.ts';
import { p3Profile } from '../apps/tool-frame/src/pictures/profile.ts';

/**
 * A picture that is cut, resized or converted is never written worse than its source allows
 * (docs/tools/images.md, "Writing a JPG"). Read back by libjpeg, not by the browser that made it.
 */
const SIZE = [1200, 800] as const;
const drawings = {
  photograph: photograph(...SIZE),
  screenshot: screenshot(...SIZE),
  scan: scan(...SIZE),
};
const folder = new URL('../apps/tool-frame/src/pictures/jpeg/', import.meta.url);
const writing = startJpeg(readFileSync(new URL('encoder.wasm', folder)));

async function jpegOf(drawing: Drawing, quality: number, share: 1 | 2) {
  const write = await writing;
  const { width, pixels } = drawing;
  const rows = (from: number, count: number) =>
    pixels.subarray(from * width * 4, (from + count) * width * 4);
  const steps = stepsOf(quality);
  const blob = await write(rows, drawing, { steps, sampling: [share, share] });
  return new Uint8Array(await blob.arrayBuffer());
}

/** RGBA of a part, from what libjpeg or the PNG reader gives. */
function pixelsOf(bytes: Uint8Array, [x, y, width, height]: readonly number[] = [0, 0, ...SIZE]) {
  const image = decoded(bytes);
  const [stride, all] = [image.getStride(), image.getPixels()];
  const samples = stride / image.getWidth();
  const pixels = new Uint8ClampedArray((width ?? 0) * (height ?? 0) * 4).fill(255);
  for (let row = 0, to = 0; row < (height ?? 0); row++)
    for (let column = 0; column < (width ?? 0); column++, to += 4)
      for (let colour = 0; colour < 3; colour++)
        pixels[to + colour] =
          all[(row + (y ?? 0)) * stride + (column + (x ?? 0)) * samples + colour] ?? 0;
  return { width: width ?? 0, height: height ?? 0, pixels };
}

interface Floor {
  readonly decibels: number;
  readonly likeness: number;
}
/**
 * A little under what was measured, the same in every browser. A colour shared by four dots is spread
 * over them when a browser reads it, so written once more it loses again, most on lines of one pixel.
 */
const FLOORS: Readonly<Record<keyof typeof drawings, Readonly<Record<1 | 2, Floor>>>> = {
  photograph: { 1: { decibels: 53, likeness: 0.998 }, 2: { decibels: 47, likeness: 0.998 } },
  screenshot: { 1: { decibels: 50, likeness: 0.999 }, 2: { decibels: 26, likeness: 0.997 } },
  scan: { 1: { decibels: 53, likeness: 0.998 }, 2: { decibels: 37, likeness: 0.998 } },
};
/** From a PNG, at the quality that is the least. Against every pixel, also the grain of a camera. */
const FROM_PNG: Readonly<Record<keyof typeof drawings, Floor>> = {
  photograph: { decibels: 40, likeness: 0.95 },
  screenshot: { decibels: 35, likeness: 0.998 },
  scan: { decibels: 38, likeness: 0.98 },
};

function compare(what: string, one: Drawing, other: Drawing, floor: Floor) {
  const [decibels, likeness] = [nearness(one.pixels, other.pixels), similarity(one, other)];
  const said = `${what}: ${decibels.toFixed(1)} dB, ${likeness.toFixed(4)}`;
  test.info().annotations.push({ type: 'measured', description: said });
  if (process.env.SHOW_QUALITY) console.log(`${test.info().project.name} | ${said}`);
  expect.soft(decibels, said).toBeGreaterThan(floor.decibels);
  expect.soft(likeness, said).toBeGreaterThan(floor.likeness);
}

type Opened = Awaited<ReturnType<typeof open>>;

async function made(
  page: Page,
  id: string,
  file: Parameters<typeof chooseFiles>[1][number],
  prepare: (ui: Opened['ui'], frame: Opened['frame']) => Promise<void>,
) {
  const { frame, ui } = await open(page, id);
  await chooseFiles(frame, [file]);
  await expect(ui.start).toBeVisible(WORK);
  await prepare(ui, frame);
  await press(ui.start);
  return (await result(page, resultLink(frame))).bytes;
}

for (const [name, drawing] of Object.entries(drawings) as [keyof typeof drawings, Drawing][])
  for (const share of [1, 2] as const) {
    const source = `${name}, ${share === 1 ? '4:4:4' : '4:2:0'}`;
    test(`${source}: cut and written anew, a JPG keeps its colours and its quality @cross`, async ({
      page,
    }) => {
      const jpeg = await jpegOf(drawing, 0.97, share);
      const file = picture('a.jpg', jpeg, 'image/jpeg');
      const cut = await made(page, 'crop-image', file, async (ui) => {
        await press(ui.choice('shape', '1x1'));
      });
      const same = await made(page, 'resize-image', file, async (ui, frame) => {
        await press(frame.locator('[data-lock]'));
        // Room above and below, and the picture itself in its own size.
        await ui.number('width').fill('1200');
        await ui.number('height').fill('864');
      });
      for (const [tool, bytes, part, place] of [
        ['crop-image', cut, [200, 0, 800, 800], [0, 0, 800, 800]],
        ['resize-image', same, [0, 0, ...SIZE], [0, 32, ...SIZE]],
      ] as const) {
        const found = howWritten(bytes);
        const what = `${tool}, ${source}, ${String(found?.sampling)}, ${String(bytes.length)} bytes`;
        compare(what, pixelsOf(jpeg, part), pixelsOf(bytes, place), FLOORS[name][share]);
        expect.soft(found, what).toEqual({ sampling: [share, share], steps: stepsOf(0.97) });
      }
    });
  }

for (const [name, drawing] of Object.entries(drawings) as [keyof typeof drawings, Drawing][])
  test(`${name}: a PNG loses nothing as a PNG, and no colour as a JPG @cross`, async ({ page }) => {
    const file = picture('a.png', drawingPng(drawing), 'image/png');
    const cut = await made(page, 'crop-image', file, async (ui) => {
      await press(ui.choice('shape', '1x1'));
    });
    const part = [200, 0, 800, 800];
    const kept = Buffer.compare(
      Buffer.from(pixelsOf(cut, [0, 0, 800, 800]).pixels),
      Buffer.from(pixelsOf(file.buffer, part).pixels),
    );
    expect(kept, 'every pixel').toBe(0);

    const jpeg = await made(page, 'convert-image', file, () => Promise.resolve());
    const found = howWritten(jpeg);
    const what = `convert-image, ${name} as PNG, ${String(found?.sampling)}, ${String(jpeg.length)} bytes`;
    compare(what, drawing, pixelsOf(jpeg), FROM_PNG[name]);
    expect.soft(found, what).toEqual({ sampling: [1, 1], steps: stepsOf(0.92) });
  });

test('the strong colours of a phone stay, or become those of a screen, and the file says which @cross', async ({
  page,
}) => {
  // A red that no ordinary screen has, and a grey.
  const width = 320;
  const pixels = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let at = 0; at < pixels.length; at += 4)
    pixels.set(at < pixels.length / 2 ? [250, 20, 20] : [128, 128, 128], at);
  const write = await writing;
  const blob = await write(
    (from, count) => pixels.subarray(from * width * 4, (from + count) * width * 4),
    { width, height: width },
    { steps: stepsOf(0.97), sampling: [1, 1], profile: p3Profile() },
  );
  const file = picture('p3.jpg', new Uint8Array(await blob.arrayBuffer()), 'image/jpeg');
  const bytes = await made(page, 'crop-image', file, async (ui) => {
    await press(ui.choice('shape', '16x9'));
  });
  const isKept = bytes.includes('ICC_PROFILE');
  const image = decoded(bytes);
  const at = (share: number) => colourAt(image, 0.5, share);
  test.info().annotations.push({
    type: 'measured',
    description: `P3 kept: ${String(isKept)}, red ${at(0.2).join()}`,
  });
  if (process.env.SHOW_QUALITY)
    console.log(`${test.info().project.name} | P3 kept: ${String(isKept)}, ${at(0.2).join()} dB`);
  // A browser that converts takes the nearest red of an ordinary screen. WebKit on Linux does so before
  // it draws on a canvas for the strong colours, and there that red has other numbers.
  const nearest = isKept ? [234, 51, 35] : [255, 0, 0];
  const isStrong = isKept && Math.abs((at(0.2)[1] ?? 0) - 20) <= 6;
  expectNear(at(0.2), isStrong ? [250, 20, 20] : nearest, 'red', 6);
  expectNear(at(0.9), [128, 128, 128], 'grey', 3);
});

test('a small part made larger says that it may look soft', async ({ page }) => {
  const file = picture('a.jpg', await jpegOf(photograph(300, 300), 0.92, 1), 'image/jpeg');
  const { frame, ui } = await open(page, 'crop-image');
  await chooseFiles(frame, [file]);
  await press(ui.choice('shape', '4x6cm'));
  await press(ui.start);
  await expect(ui.report).toContainText(ui.t('picture.enlarged'), WORK);
  await press(frame.getByRole('button', { name: ui.t('result.change') }));
  await press(ui.choice('shape', '1x1'));
});

test('a phone cuts a large JPG without making it smaller @cross', async ({ page }) => {
  test.slow();
  // What a phone is told by: how it is operated.
  await page.addInitScript(() => {
    const ask = window.matchMedia.bind(window);
    window.matchMedia = (query) => ask(query.includes('pointer: coarse') ? 'all' : query);
  });
  const drawing = photograph(6000, 4000);
  const jpeg = await jpegOf(drawing, 0.92, 2);
  const bytes = await made(page, 'crop-image', picture('a.jpg', jpeg, 'image/jpeg'), async (ui) => {
    await press(ui.choice('shape', '16x9'));
  });
  const part = [0, 313, 6000, 3375];
  const cut = pixelsOf(bytes, [0, 0, 6000, 3375]);
  expect(decoded(bytes).getWidth()).toBe(6000);
  expect(decoded(bytes).getHeight()).toBe(3375);
  // Each strip has its place, so no line runs across where two of them meet.
  compare('crop-image, a phone, 20 megapixels', pixelsOf(jpeg, part), cut, {
    decibels: 38,
    likeness: 0.9,
  });
});
