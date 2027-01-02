import { readFileSync } from 'node:fs';
import { expect, type Frame, type Locator, type Page } from '@playwright/test';
import { createTranslator, isolate, toolContent, type Locale } from '@pdf-tools/i18n';
import { collect, generatePdf } from '../fixtures/pdf.ts';
import { fixture } from '../fixtures/index.ts';
import { draw } from './draw.ts';
import { config, pages, toolLocales } from './site.ts';

export { draw };

export const toolOrigin = config.origins.tool;

/** Tool pages without a variant, in the languages in which the tools are tested. */
export const toolPages = pages.filter(
  (page) =>
    page.tool !== undefined &&
    !page.variant &&
    toolLocales.some((locale) => locale === page.locale),
);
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

/** Opens a tool inside its shell page and waits until it can be used. */
export async function openTool(page: Page, path = mergePages[0]?.path ?? ''): Promise<Frame> {
  await page.goto(path);
  return toolFrame(page);
}

/** The frame of the tool page that is open, once it takes files. */
export async function toolFrame(page: Page): Promise<Frame> {
  await expect(
    page.frameLocator('#tool-frame iframe').locator('input[type=file]').first(),
  ).toBeAttached();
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
    input: frame.locator('input[type=file]').first(),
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
  // The first of the two places of a comparison takes both files.
  await frame
    .locator('input[type=file]')
    .first()
    .setInputFiles([...files]);
  await expect(rows).toHaveCount(before + files.length);
  await expect(frame.locator('[data-file=opening]')).toHaveCount(0);
}

/** Opens everything that is folded away beside a page or a list of files, such as "More options". */
export async function unfold(frame: Frame): Promise<void> {
  await expect(frame.locator('.stage, .zip-files')).toBeAttached({ timeout: 30_000 });
  // What was folded away can hold something folded itself.
  await expect(async () => {
    await frame.locator('details[data-fold]').evaluateAll((folds) => {
      for (const fold of folds) (fold as HTMLDetailsElement).open = true;
    });
    await expect(frame.locator('details[data-fold]:not(:has(> .fold-content))')).toHaveCount(0, {
      timeout: 500,
    });
  }).toPass();
}

/** Chooses a tool of the editor, in its bar or behind "More", as the width of the window has it. */
export async function useTool(frame: Frame, tool: string): Promise<void> {
  const editor = frame.locator('[data-editor]');
  const isOn = () => editor.getAttribute('data-tool');
  if ((await isOn()) === tool) return;
  const own = editor.locator(`[data-tool="${tool}"]`);
  const more = editor.locator('[data-tool=more]');
  await expect(own.or(more).first()).toBeVisible();
  // On a phone nothing stands for it: the tool that is on ends with another press.
  if (tool === 'select' && (await own.count()) === 0) {
    await press(editor.locator('[data-action=tool-done]'));
  } else if (tool === 'draw' && (await own.count()) === 0) {
    // "Mark" holds the pen as well.
    if ((await isOn()) !== 'highlight') await press(editor.locator('[data-tool=highlight]'));
    await press(editor.locator('.tool-settings label:has(input[value=pen])'));
  } else if ((await own.count()) > 0) await press(own);
  else {
    await press(more);
    await press(frame.locator(`[data-more="${tool}"], [data-item="${tool}"]`));
  }
  await expect(editor).toHaveAttribute('data-tool', tool);
}

/** The tools of the editor by the names of the tabs that did the same work before S47. */
const TAB_TOOLS: Readonly<Record<string, string>> = {
  ...{ text: 'text', sign: 'sign', draw: 'draw', pages: 'organise', form: 'select' },
};

/** Opens what was a tab of the editor. Nothing for another tool. */
export async function openTab(frame: Frame, name: string): Promise<void> {
  if ((await frame.locator('[data-editor]').count()) === 0) return;
  await useTool(frame, TAB_TOOLS[name] ?? name);
}

/** The button of the editor that saves, or on a phone the one that opens the choices for it. */
export const saveButton = (frame: Frame): Locator =>
  frame.locator(':is([data-split=main], [data-action=save-sheet])');

/** Saves in the editor: with one press, and on a phone with a second one in its sheet. */
export async function pressSave(frame: Frame): Promise<void> {
  const open = frame.locator('[data-action=start]');
  if ((await open.count()) === 0) {
    await press(saveButton(frame));
    if ((await frame.locator('[data-action=save-sheet]').count()) === 0) return;
  }
  await press(open);
}

/** The same, until the file is there. */
export async function saveFile(frame: Frame): Promise<void> {
  await pressSave(frame);
  await expect(resultLink(frame)).toBeVisible({ timeout: 30_000 });
}

/** Whether there is anything to save in the editor. Its button can always be pressed, and says what is missing. */
export async function expectWork(frame: Frame, hasWork = true): Promise<void> {
  // While pages are cropped on a phone, the bar with the button lies behind that.
  await expect(frame.locator(`.save-place[data-has-work="${String(hasWork)}"]`)).toBeAttached();
}

/** Which tool of the editor is on. */
export async function expectTool(frame: Frame, name: string): Promise<void> {
  await expect(frame.locator('[data-editor]')).toHaveAttribute(
    'data-tool',
    TAB_TOOLS[name] ?? name,
  );
}

/** Opens the pages where they are folded away, as those of "PDF to images" are on a phone. */
export async function openPages(frame: Frame): Promise<void> {
  await expect(
    frame.locator('.page-cell, details[data-fold=pages], [data-editor]').first(),
  ).toBeAttached();
  await openTab(frame, 'pages');
  await frame.locator('details[data-fold=pages]').evaluateAll((folds) => {
    for (const fold of folds) (fold as HTMLDetailsElement).open = true;
  });
}

/** The main link of the result: the file, or the ZIP of several. */
export const resultLink = (frame: Frame): Locator =>
  frame.locator('#tool a[download][data-kind=main]');

export async function merge(frame: Frame): Promise<void> {
  await frame.locator('[data-action=start]').click();
  await expect(resultLink(frame)).toBeVisible();
}

export async function download(page: Page, frame: Frame): Promise<Buffer> {
  const event = page.waitForEvent('download');
  await press(resultLink(frame));
  return readFileSync(await (await event).path());
}

/**
 * Clicks a control of the tool frame once the frame has been drawn where it scrolled to. Chromium
 * gives a click on a cross-origin frame that is not drawn yet to the page around it, and under
 * load a long page can scroll faster than the frame draws.
 */
export async function press(control: Locator): Promise<void> {
  await draw(control);
  await control.click();
}
