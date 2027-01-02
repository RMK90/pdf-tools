import { readFileSync } from 'node:fs';
import { setTimeout } from 'node:timers/promises';
import { isLocale, locales } from '@pdf-tools/i18n';
import { buildPages, tools } from '@pdf-tools/tools';
import type { Browser, Locator } from '@playwright/test';
import { draw } from '../../e2e/draw.ts';
import { phonePhoto, PHONE_PHOTO } from '../../fixtures/everyday.ts';
import { resizePlan } from '../../apps/tool-frame/src/pictures/resize-plan.ts';
import { jpegQuality } from './jpeg-quality.ts';
import type {
  FormatResult,
  MeasuredPictures,
  PictureKind,
  PictureResult,
  WideShape,
} from './plan.ts';

/**
 * Puts photographs of a phone through the pages of resize-image and images-to-pdf, as a person
 * does. The browser makes the pictures there, so only a browser can say what they come to.
 */
// A size that is asked for in one language alone has no English page, so the first language counts.
const every = buildPages(tools, Object.keys(locales).filter(isLocale));
const pages = every.filter(({ id }, at) => every.findIndex((page) => page.id === id) === at);
const LIMIT = 90_000;

const upright = [PHONE_PHOTO[1], PHONE_PHOTO[0]] as const;

interface Chosen {
  readonly name: string;
  readonly mimeType: string;
  readonly buffer: Buffer;
}

export async function measurePictures(browser: Browser, shell: string): Promise<MeasuredPictures> {
  const targets = pages.flatMap(({ tool, variant }) =>
    tool?.id === 'resize-image' && variant ? [variant.id] : [],
  );
  const jpegs = (['busy', 'calm'] as const).map((kind) => {
    // The page for 480 by 640 is about an upright picture, and shape changes nothing elsewhere.
    const pixmap = phonePhoto(kind, 200, upright);
    const buffer = Buffer.from(pixmap.asJPEG(92).slice());
    const png = kind === 'busy' ? Buffer.from(pixmap.asPNG().slice()) : undefined;
    pixmap.destroy();
    return { kind, buffer, png };
  });

  const resize = async (kind: PictureKind, buffer: Buffer): Promise<PictureResult[]> => {
    const results: PictureResult[] = [];
    for (const target of targets) {
      const file = { name: `${kind}.jpg`, mimeType: 'image/jpeg', buffer };
      const bytes = await useTool(browser, shell + pathOf(`resize-image/${target}`), file);
      const [width, height] = sizeOf(bytes);
      const quality = jpegQuality(bytes);
      const [before, after] = [buffer.length, bytes.length];
      results.push({ kind, target, before, after, width, height, quality });
    }
    return results;
  };
  const [busy] = jpegs;
  if (busy?.png === undefined) throw new Error('No photograph');
  const formats = async (jpg: Buffer, png: Buffer): Promise<FormatResult[]> => {
    const webp = await asWebp(browser, jpg);
    const results: FormatResult[] = [];
    for (const [format, buffer] of Object.entries({ jpg, png, webp })) {
      const file = {
        name: `photo.${format}`,
        mimeType: `image/${format.replace('jpg', 'jpeg')}`,
        buffer,
      };
      const pdf = await useTool(browser, shell + pathOf(`images-to-pdf/${format}`), file);
      results.push({
        format: format as FormatResult['format'],
        before: buffer.length,
        pdf: pdf.length,
      });
    }
    return results;
  };
  const [first, second, made] = await Promise.all([
    ...jpegs.map(({ kind, buffer }) => resize(kind, buffer)),
    formats(busy.buffer, busy.png),
  ] as [Promise<PictureResult[]>, Promise<PictureResult[]>, Promise<FormatResult[]>]);
  const [width, height] = upright;
  return {
    photo: { width, height },
    wide: wideShape(),
    pictures: [...first, ...second],
    formats: made,
  };
}

function wideShape(): WideShape {
  const [width, height] = PHONE_PHOTO;
  const target = { width: 480, height: 640 };
  const all = resizePlan({ width, height }, { type: 'fit', ...target });
  const filled = resizePlan({ width, height }, { type: 'crop', ...target });
  return {
    shownHeight: Math.round(all.to[3]),
    keptWidth: Math.round((filled.from[2] / width) * 100),
  };
}

function pathOf(id: string): string {
  const found = pages.find((page) => page.id === id);
  if (found === undefined) throw new Error(`No page "${id}"`);
  return found.path;
}

/** Opens a tool page, gives it the file, starts it and takes the result. */
async function useTool(browser: Browser, address: string, file: Chosen): Promise<Buffer> {
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(LIMIT);
    await page.goto(address);
    const frame = page.frameLocator('#tool-frame iframe');
    await frame.locator('input[type=file]').setInputFiles(file);
    await press(frame.locator('[data-action=start]:not([aria-disabled=true])'));
    const link = frame.locator('a[download][data-kind=main]');
    await link.waitFor();
    const event = page.waitForEvent('download');
    await press(link);
    return readFileSync(await (await event).path());
  } finally {
    await page.close();
  }
}

/** Longest wait for a drawn frame. WebKit on Windows can stop drawing for a minute. */
const DRAWN_WITHIN = 5_000;

/**
 * Acts once the control is enabled and the frame is drawn where it scrolled to, as the test for
 * dropped files does. A frame that is still not drawn after a while does not stop the measurement:
 * the click then needs no mouse and so no drawn page. What is measured here is files;
 * e2e/pictures.spec.ts clicks as people do.
 */
async function press(control: Locator): Promise<void> {
  await control.waitFor();
  await Promise.race([draw(control).catch(() => undefined), setTimeout(DRAWN_WITHIN)]);
  await control.dispatchEvent('click');
}

/** Width and height in the frame header of a JPEG. */
function sizeOf(bytes: Buffer): [number, number] {
  for (let at = 2; at < bytes.length; at += 2 + bytes.readUInt16BE(at + 2)) {
    const marker = bytes[at + 1] ?? 0;
    if (marker >= 0xc0 && marker <= 0xc2)
      return [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)];
  }
  throw new Error('The JPEG has no size');
}

/** As a browser saves it, at the quality it takes when nobody says otherwise. */
async function asWebp(browser: Browser, jpeg: Buffer): Promise<Buffer> {
  const page = await browser.newPage();
  try {
    const address = `data:image/jpeg;base64,${jpeg.toString('base64')}`;
    const webp = await page.evaluate<string>(
      `(async () => {
        const image = new Image();
        image.src = ${JSON.stringify(address)};
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.getContext('2d').drawImage(image, 0, 0);
        return canvas.toDataURL('image/webp');
      })()`,
    );
    if (!webp.startsWith('data:image/webp')) throw new Error('This browser saves no WebP');
    return Buffer.from(webp.slice(webp.indexOf(',') + 1), 'base64');
  } finally {
    await page.close();
  }
}
