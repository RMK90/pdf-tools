import { readFileSync } from 'node:fs';
import { expect, type Download, type Frame, type Page } from '@playwright/test';
import { collect, generatePdf } from '../fixtures/pdf.ts';
import { config, pages } from './site.ts';

export const toolOrigin = config.origins.tool;

/** Tool pages without a variant, one per locale. */
export const toolPages = pages.filter((page) => page.tool !== undefined && !page.variant);
export const toolPath = toolPages[0]?.path ?? '';

/** Every path the tool origin serves, written by the build. */
export const manifest = JSON.parse(
  readFileSync(new URL('../apps/tool-frame/dist/asset-manifest.json', import.meta.url), 'utf8'),
) as string[];

/** Opens a tool page and waits until the tool in its frame can be used. */
export async function openTool(page: Page, path = toolPath): Promise<Frame> {
  await page.goto(path);
  await expect(page.frameLocator('#tool-frame iframe').locator('input[type=file]')).toBeVisible();
  const frame = page.frames().find((candidate) => candidate.url().startsWith(toolOrigin));
  if (frame === undefined) throw new Error('The tool frame did not load');
  return frame;
}

export const pdfFile = (name: string, pageCount: number) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(
    collect(generatePdf({ kind: 'mixed', pages: pageCount, bytes: 60_000, label: name })),
  ),
});

export async function chooseFiles(frame: Frame, files: ReturnType<typeof pdfFile>[]) {
  await frame.locator('input[type=file]').setInputFiles(files);
  await expect(frame.locator('body')).toHaveAttribute('data-engine', 'ready');
}

export async function merge(frame: Frame): Promise<void> {
  await frame.locator('button').click();
  await expect(frame.locator('main a[download]')).toBeVisible();
}

export async function download(page: Page, frame: Frame): Promise<Buffer> {
  const event = page.waitForEvent('download');
  await frame.locator('main a[download]').click();
  return readDownload(await event);
}

async function readDownload(file: Download): Promise<Buffer> {
  return readFileSync(await file.path());
}
