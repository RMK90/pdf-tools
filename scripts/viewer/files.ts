import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, expect, type Frame, type Page } from '@playwright/test';
import { createSays } from '@pdf-tools/i18n';
import {
  chooseFiles,
  fixtureFile,
  openTab,
  openTool,
  pdfFile,
  resultLink,
} from '../../e2e/frame.ts';
import { controls, download, press, pull, tick, tool } from '../../e2e/pages-ui.ts';
import { config } from '../../e2e/site.ts';
import { linePages, linesPdf } from '../../fixtures/letters-invoices.ts';
import { marksPdf } from '../../fixtures/marks.ts';
import { manyHiddenPdf } from '../../fixtures/hidden.ts';
import { photoJpeg } from '../../fixtures/pictures.ts';

/**
 * Saves one file with each part of "Edit PDF", through the tool itself, to open them in another viewer:
 * docs/tools/edit-pdf.md, "In another viewer". Needs "pnpm build" first.
 *
 *   node scripts/viewer/files.ts --out=<folder> [--only=draw,line]
 */
const { values } = parseArgs({
  options: { out: { type: 'string' }, only: { type: 'string' } },
});
const { out } = values;
if (out === undefined) throw new Error('Say where the files go: --out=<folder>');
mkdirSync(out, { recursive: true });

const ID = 'edit-pdf';
const photo = {
  name: 'photo.jpg',
  mimeType: 'image/jpeg',
  buffer: Buffer.from(photoJpeg({ size: [300, 200] })),
};
const asPdf = (name: string, bytes: Uint8Array) => ({
  ...{ name, mimeType: 'application/pdf' },
  buffer: Buffer.from(bytes),
});
const letter = asPdf('letter.pdf', linesPdf());

function editor(page: Page, frame: Frame) {
  const ui = controls(frame, 'en', ID);
  const stage = frame.locator('.stage');
  const strip = frame.locator('.editor-strip');
  return {
    ...ui,
    page,
    frame,
    strip,
    says: createSays('en', ui.labels.says),
    open: (tab: string) => openTab(frame, tab),
    choose: (value: string) => strip.locator(`label:has(input[value="${value}"])`).first().click(),
    act: (name: string) => press(frame.locator(`[data-action="${name}"]`)),
    /** From one place of the open page to another, in shares of it. */
    async drag(from: readonly [number, number], to: readonly [number, number]) {
      const box = await stage.boundingBox();
      if (box === null) throw new Error('No page is open');
      const [start, end] = [from, to].map(([x, y]) => ({
        x: box.x + x * box.width,
        y: box.y + y * box.height,
      })) as [{ x: number; y: number }, { x: number; y: number }];
      await pull(page, start, end);
    },
    /** What was put there, which is chosen then. */
    placed: frame.locator('.stage [data-placed]'),
  };
}
type Editor = ReturnType<typeof editor>;

/** Enter on the page puts something where there is room. */
const frameStage = (ui: Editor) => ui.frame.locator('.stage-scroller');
async function typed(ui: Editor, text: string) {
  await ui.open('text');
  await frameStage(ui).press('Enter');
  await ui.page.keyboard.insertText(text);
  await ui.page.keyboard.press('Escape');
}
async function signed(ui: Editor) {
  await ui.open('sign');
  await ui.choose('type');
  await ui.strip.locator('input[type=text]').first().fill('Ada Gale');
  await ui.page.keyboard.press('Enter');
  await expect(ui.placed).toHaveCount(1);
}
async function drawn(ui: Editor) {
  await ui.open('draw');
  await ui.drag([0.12, 0.12], [0.4, 0.16]);
  const shapes = [
    ['arrow', [0.5, 0.1], [0.8, 0.16]],
    ['box', [0.12, 0.2], [0.35, 0.28]],
    ['oval', [0.45, 0.2], [0.7, 0.28]],
  ] as const;
  for (const [name, from, to] of shapes) {
    await ui.choose(name);
    if (name === 'oval') await ui.choose('yellow');
    await ui.drag(from, to);
  }
  await ui.choose('note');
  await frameStage(ui).press('Enter');
  await ui.page.keyboard.insertText('A note: ask Ada.');
  await ui.page.keyboard.press('Escape');
  await ui.choose('stamp');
  await press(ui.strip.locator('[data-stamp]').first());
  await ui.choose('image');
  await ui.strip.locator('input[type=file]').setInputFiles(photo);
  await expect(ui.placed).toHaveCount(7);
}
/** By itself: what has an address in it is not clicked in the other viewer, which would ask for the network. */
async function coded(ui: Editor) {
  await ui.open('draw');
  await ui.choose('code');
  await ui.frame.locator('.editor-strip input[inputmode=url]').fill('example.com');
  await ui.act('add-code');
  await expect(ui.placed).toHaveCount(1);
}
async function line(ui: Editor, from: string, to: string) {
  await ui.open('text');
  await ui.frame.getByRole('button', { name: from, exact: true }).first().click();
  const field = ui.frame.getByRole('textbox', { name: ui.says('lineField') });
  await field.fill(to);
  // A line in another font is shown before it can be kept.
  if (/[^\x20-\x7e]/.test(to)) await expect(ui.frame.locator('.line-preview')).toBeVisible();
  await field.press('Enter');
  await expect(field).toHaveCount(0);
}
/** Marks along words, each on a line of its own. */
async function marked(ui: Editor) {
  const words = ui.frame.locator('.stage-page[data-number="0"] [data-word]');
  const names = ['highlight', 'underline', 'strike', 'note'];
  for (const [at, name] of names.entries()) {
    const [from, to] = [words.nth(at * 14), words.nth(at * 14 + 3)];
    const [start, end] = [await from.boundingBox(), await to.boundingBox()];
    if (start === null || end === null) throw new Error('No words there');
    const middle = start.y + start.height / 2;
    await pull(
      ui.page,
      { x: start.x + 1, y: middle },
      { x: end.x + end.width * 0.9, y: end.y + end.height / 2 },
    );
    await press(ui.frame.locator(`[data-action=${name}]`));
    await expect(ui.placed).toHaveCount(at + 1);
  }
  await ui.page.keyboard.insertText('A note on these words');
  await ui.page.keyboard.press('Escape');
}
/** The marks that a file had: one gets another colour, one goes. */
async function remarked(ui: Editor) {
  const mark = (name: string) => ui.frame.locator(`.stage [data-placed][aria-label^="${name}"]`);
  await mark('Highlight').first().focus();
  await ui.frame.locator('.item-tools label:has(input[value=blue])').click();
  await mark('Note').first().focus();
  await press(ui.frame.locator('[data-item=delete]'));
}
async function added(ui: Editor) {
  await ui.open('pages');
  await press(ui.button(ui.says('addPages')));
  await ui.frame
    .locator('.page-panel input[type=file]')
    .setInputFiles([fixtureFile('collision-first'), photo]);
  await expect(ui.cells).toHaveCount(5);
}

async function cropped(ui: Editor) {
  await ui.open('pages');
  await press(ui.frame.locator('[data-panel=crop]'));
  const box = ui.frame.locator('.box-kept');
  await expect(box).toBeVisible();
  await box.focus();
  for (let step = 0; step < 6; step++) await ui.page.keyboard.press('Shift+ArrowUp');
  await press(ui.frame.locator('[data-action=crop-all]'));
}
/** What can be done with the finished file. With a password the other viewer asks for it, so that is a file of its own. */
async function finished(ui: Editor, hasPassword: boolean) {
  await typed(ui, 'Typed on the page');
  await press(ui.frame.locator('[data-action=finish]'));
  await tick(ui.frame.locator('.finish-panel input[value=smaller]'));
  await tick(ui.frame.locator('[data-option=hidden]'));
  if (!hasPassword) return;
  await tick(ui.frame.locator('[data-option=password]'));
  for (const field of await ui.frame.locator('.new-password input').all())
    if ((await field.getAttribute('type')) !== 'checkbox') await field.fill('made for a test');
}

/** A file, and what is done with it. */
const parts: Record<
  string,
  readonly [ReturnType<typeof fixtureFile>, (ui: Editor) => Promise<void>]
> = {
  text: [pdfFile('report.pdf', 2), (ui) => typed(ui, 'Typed on the page, مرحبا too')],
  sign: [pdfFile('report.pdf', 2), signed],
  draw: [pdfFile('report.pdf', 2), drawn],
  code: [pdfFile('report.pdf', 2), coded],
  marks: [pdfFile('report.pdf', 2), marked],
  'marks-of-the-file': [asPdf('marked.pdf', marksPdf()), remarked],
  line: [letter, (ui) => line(ui, '27 Mill Road', '84 Mill Road')],
  // The font of the letter has no Polish letters, so this line goes into one of ours.
  'line-own-font': [letter, (ui) => line(ui, '27 Mill Road', '27 Żółw Road')],
  pages: [pdfFile('report.pdf', 2), added],
  form: [
    fixtureFile('forms'),
    async (ui) => {
      await ui.frame.locator('.stage [data-field="name"]').fill('Ada Gale');
    },
  ],
  'form-permanent': [
    fixtureFile('forms'),
    async (ui) => {
      await ui.frame.locator('.stage [data-field="name"]').fill('Ada Gale');
      await ui.frame.locator('[data-option=permanent]').check();
    },
  ],
  cropped: [pdfFile('report.pdf', 3), cropped],
  finished: [asPdf('offer.pdf', manyHiddenPdf()), (ui) => finished(ui, false)],
  password: [asPdf('offer.pdf', manyHiddenPdf()), (ui) => finished(ui, true)],
  all: [
    letter,
    async (ui) => {
      await line(ui, '27 Mill Road', '84 Mill Road');
      await typed(ui, 'Typed beside it');
      await ui.open('draw');
      await ui.choose('arrow');
      await ui.drag([0.35, 0.2], [0.6, 0.24]);
      // The text and the arrow.
      await expect(ui.placed).toHaveCount(2);
      await ui.open('pages');
      // The grid goes by clicks and arrow keys, not by where the focus was put.
      await press(ui.cells.nth(linePages.invoice));
      await ui.page.keyboard.press('Delete');
      await expect(ui.cells).toHaveCount(6);
      await press(ui.cells.first());
    },
  ],
};

const servers = [
  ['web', config.origins.shell],
  ['tool-frame', config.origins.tool],
].map(([app = '', origin = '']) =>
  spawn(process.execPath, [
    'scripts/static-server/serve.ts',
    `apps/${app}/dist`,
    new URL(origin).port,
  ]),
);
const browser = await chromium.launch();
try {
  const names = values.only?.split(',') ?? Object.keys(parts);
  for (const name of names) {
    const part = parts[name];
    if (part === undefined) throw new Error(`There is no part "${name}"`);
    const [file, work] = part;
    const page = await browser.newPage({
      baseURL: config.origins.shell,
      viewport: { width: 1280, height: 900 },
    });
    const frame = await openTool(page, tool(ID));
    await chooseFiles(frame, [file]);
    await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible({ timeout: 30_000 });
    const ui = editor(page, frame);
    await work(ui);
    await page.screenshot({ path: path.join(out, `${name}-here.png`) });
    await press(ui.start);
    await expect(resultLink(frame)).toBeVisible({ timeout: 30_000 });
    const { bytes } = await download(page, resultLink(frame));
    writeFileSync(path.join(out, `${name}.pdf`), bytes);
    console.log(`${name}: ${String(bytes.length)} bytes`);
    await page.close();
  }
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}
