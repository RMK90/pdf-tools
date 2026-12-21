import { readFileSync } from 'node:fs';
import { expect, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, isolate, toolContent, type Locale } from '@pdf-tools/i18n';
import { collect, generatePdf } from '../fixtures/pdf.ts';
import { fixture } from '../fixtures/index.ts';
import { config, pages } from './site.ts';

export const toolOrigin = config.origins.tool;

/** Tool pages without a variant, one per locale. */
export const toolPages = pages.filter((page) => page.tool !== undefined && !page.variant);
export const mergePages = toolPages.filter((page) => page.id === 'merge');

/** The build the tests run against. The live tests set another one. */
export const toolBuild = new URL(
  `../apps/tool-frame/${process.env.TOOL_BUILD ?? 'dist'}/`,
  import.meta.url,
);

/** Every path the tool origin serves, written by the build. */
export const manifest = JSON.parse(
  readFileSync(new URL('asset-manifest.json', toolBuild), 'utf8'),
) as string[];

/** A tool inside a shell page, or alone on its own page. The interface is the same in both. */
export const modes = ['embedded', 'standalone'] as const;
export type Mode = (typeof modes)[number];

/** Opens a tool and waits until it can be used. */
export async function openTool(
  page: Page,
  path = mergePages[0]?.path ?? '',
  mode: Mode = 'embedded',
): Promise<Frame> {
  await page.goto(mode === 'embedded' ? path : toolOrigin + path);
  if (mode === 'standalone') {
    await expect(page.locator('input[type=file]')).toBeAttached();
    return page.mainFrame();
  }
  await expect(page.frameLocator('#tool-frame iframe').locator('input[type=file]')).toBeAttached();
  const frame = page.frames().find((candidate) => candidate.url().startsWith(toolOrigin));
  if (frame === undefined) throw new Error('The tool frame did not load');
  return frame;
}

const asFile = (name: string, bytes: Uint8Array) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(bytes),
});

export const pdfFile = (name: string, pageCount: number) =>
  asFile(
    name,
    collect(generatePdf({ kind: 'mixed', pages: pageCount, bytes: 60_000, label: name })),
  );

/** A file from the fixtures, see fixtures/index.ts. */
export const fixtureFile = (name: Parameters<typeof fixture>[0], fileName = `${name}.pdf`) =>
  asFile(fileName, fixture(name).make());

/** The controls of the tool, by the names that people see or hear. */
export function controls(frame: Frame, locale: Locale) {
  const t = createTranslator(locale);
  const { labels } = toolContent.merge ?? {};
  if (labels === undefined) throw new Error('The merge tool has no texts');
  const button = (name: string) => frame.getByRole('button', { name, exact: true });
  return {
    input: frame.locator('input[type=file]'),
    rows: frame.locator('[data-file]'),
    names: frame.locator('[data-file] [data-name]'),
    start: button(labels[locale].start),
    cancel: button(t('progress.cancel')),
    change: button(t('result.change')),
    restart: button(t('result.restart')),
    result: frame.getByRole('link', { name: t('result.download', { name: 'merged.pdf' }) }),
    status: frame.getByRole('status'),
    moveUp: (name: string) => button(t('files.moveUp', { name: isolate(name) })),
    moveDown: (name: string) => button(t('files.moveDown', { name: isolate(name) })),
    remove: (name: string) => button(t('files.remove', { name: isolate(name) })),
    password: (name: string) => frame.getByLabel(t('password.label', { name })),
    unlock: button(t('password.submit')),
    outline: (choice: 'keep' | 'nest' | 'none') =>
      frame.getByLabel(labels[locale].options.outline?.choices?.[choice] ?? '', { exact: true }),
    texts: labels[locale],
    t,
  };
}

/** Adds files and waits until each one is open, or known not to open. */
export async function chooseFiles(
  frame: Frame,
  files: readonly ReturnType<typeof pdfFile>[],
): Promise<void> {
  const rows = frame.locator('[data-file]');
  const before = await rows.count();
  await frame.locator('input[type=file]').setInputFiles([...files]);
  await expect(rows).toHaveCount(before + files.length);
  await expect(frame.locator('[data-file=opening]')).toHaveCount(0);
}

export const resultLink = (frame: Frame): Locator => frame.locator('#tool a[download]');

export async function merge(frame: Frame): Promise<void> {
  await frame.locator('[data-action=start]').click();
  await expect(resultLink(frame)).toBeVisible();
}

export async function download(page: Page, frame: Frame): Promise<Buffer> {
  const event = page.waitForEvent('download');
  await resultLink(frame).click();
  return readFileSync(await (await event).path());
}
