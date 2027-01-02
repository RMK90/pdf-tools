import { putOnPage } from './put-on-page.ts';
import { createTranslator } from '@pdf-tools/i18n';
import type { Frame } from '@playwright/test';
import * as mupdf from 'mupdf';
import { readFileSync, writeFileSync } from 'node:fs';
import { longFormPdf } from '../fixtures/long-form.ts';
import { photoJpeg } from '../fixtures/pictures.ts';
import { REAL_SIZE, toolCases } from '../scripts/bench/tool-cases.ts';

/**
 * The main way of every tool with a file as people have them. What that is follows from the 63 public files
 * (scripts/public-files): three of four are no larger than 3 MB and 70 pages. A form is as large as the largest
 * of them, 450 fields on 12 pages, since the fault in Safari came most of all with large files. A photograph is
 * one of a phone, of 12 megapixels. A scan is three pages, since each takes seconds to read. See
 * docs/TESTING.md, "The main way with a real file".
 *
 * This file imports nothing that needs a build, so that a unit test can ask which tools it has.
 */
export interface RealFile {
  /** Writes the files into a folder that is empty, and returns their paths. */
  readonly files: (folder: string) => string[] | Promise<string[]>;
  /** Before the files are chosen. */
  readonly before?: (frame: Frame) => Promise<void>;
  /** What people do between choosing the files and the main button. */
  readonly prepare?: (frame: Frame) => Promise<void>;
  /** Its work begins with the files, without a button. */
  readonly startsItself?: boolean;
  /** How the file that comes out begins, or what the screen shows where none does. */
  readonly gives: 'pdf' | 'zip' | 'jpg' | 'png' | 'text' | { readonly says: string };
}

const t = createTranslator('en');
const button = (frame: Frame, name: string) => frame.getByRole('button', { name, exact: true });

/** The files, and mostly the steps, of the benchmark of this tool. */
function measured(id: string, size = REAL_SIZE): Omit<RealFile, 'gives'> {
  const found = toolCases[id];
  if (found === undefined) throw new Error(`scripts/bench/tool-cases.ts has no "${id}"`);
  const { files, prepare, startsItself = false } = found;
  return {
    files: (folder) => files(folder, size),
    ...(prepare && { [startsItself ? 'before' : 'prepare']: prepare }),
    startsItself,
  };
}
const { files: report } = measured('crop');
const { files: twoReports } = measured('compare');
const { files: photo } = measured('crop-image', '1 photo');

const saved = (name: string, make: () => Uint8Array) => (folder: string) => {
  const path = `${folder}/${name}`;
  writeFileSync(path, make());
  return [path];
};
const form = saved('form.pdf', longFormPdf);
const twoPhotos = (folder: string) =>
  ['first.jpg', 'second.jpg'].flatMap((name, at) =>
    saved(name, () => photoJpeg({ size: [4000, 3000], noise: 40, orientation: at === 0 ? 6 : 1 }))(
      folder,
    ),
  );

function open(path: string): mupdf.PDFDocument {
  const pdf = mupdf.Document.openDocument(readFileSync(path), 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
}
/** The second has a page less. */
async function twoVersions(folder: string): Promise<string[]> {
  const [before = ''] = await report(folder);
  const pdf = open(before);
  pdf.deletePage(40);
  const after = `${folder}/after.pdf`;
  writeFileSync(after, pdf.saveToBuffer('').asUint8Array());
  return [before, after];
}

const PASSWORD = 'Open Sesame 7!';
async function locked(folder: string): Promise<string[]> {
  const [path = ''] = await report(folder);
  const pdf = open(path);
  const options = `encrypt=aes-256,user-password=${PASSWORD},owner-password=${PASSWORD}`;
  writeFileSync(path, pdf.saveToBuffer(options).asUint8Array());
  return [path];
}

/** The page that is worked on has to be drawn before something is put on it. */
const drawn = (frame: Frame) => frame.locator('.stage[data-drawn=true]').waitFor();
const ranges = (pages: string) => (frame: Frame) =>
  frame.getByRole('textbox', { name: t('pages.ranges'), exact: true }).fill(pages);

async function typeName(frame: Frame) {
  await frame.locator('input[value=type]').press('Space');
  await frame.getByLabel(t('sign.name'), { exact: true }).fill('Ann Example');
  await frame.locator('[data-action=add-name]').click();
  await frame.locator('[data-placed]').waitFor();
}

export const realFiles: Readonly<Record<string, RealFile>> = {
  merge: { files: twoReports, gives: 'pdf' },
  split: {
    files: report,
    prepare: (frame) => frame.locator('[data-way=every] input').check(),
    gives: 'zip',
  },
  'extract-pages': { files: report, prepare: ranges('2-40'), gives: 'pdf' },
  'delete-pages': { files: report, prepare: ranges('2-40'), gives: 'pdf' },
  reorder: {
    files: report,
    prepare: (frame) => button(frame, t('pages.later')).click(),
    gives: 'pdf',
  },
  rotate: {
    files: report,
    prepare: (frame) => frame.locator('.page-action').first().click(),
    gives: 'pdf',
  },
  compress: { files: report, gives: 'pdf' },
  'compress-to-size': { files: report, gives: 'pdf' },
  'images-to-pdf': { files: twoPhotos, gives: 'pdf' },
  'pdf-to-images': { files: report, gives: 'zip' },
  'resize-image': {
    files: photo,
    prepare: (frame) => frame.getByRole('spinbutton').first().fill('2000'),
    gives: 'jpg',
  },
  protect: {
    files: report,
    prepare: async (frame) => {
      for (const field of await frame.locator('.new-password input[type=password]').all())
        await field.fill(PASSWORD);
    },
    gives: 'pdf',
  },
  unlock: {
    files: locked,
    prepare: (frame) => frame.locator('input[type=password]').first().fill(PASSWORD),
    gives: 'pdf',
  },
  sign: {
    files: report,
    prepare: async (frame) => {
      await drawn(frame);
      await typeName(frame);
    },
    gives: 'pdf',
  },
  'add-text': {
    files: report,
    prepare: async (frame) => {
      await drawn(frame);
      await frame.locator('label:has(input[value=tick])').click();
      await putOnPage(frame);
    },
    gives: 'pdf',
  },
  'fill-form': {
    files: form,
    prepare: async (frame) => {
      await drawn(frame);
      await frame.locator('.form-control').first().fill('Mona Ahmad');
    },
    gives: 'pdf',
  },
  flatten: { files: form, gives: 'pdf' },
  watermark: {
    files: report,
    prepare: (frame) => frame.locator('[data-start-text]').first().click(),
    gives: 'pdf',
  },
  'page-numbers': { files: report, gives: 'pdf' },
  bates: { ...measured('bates'), files: twoReports, gives: 'zip' },
  'header-footer': { ...measured('header-footer'), gives: 'pdf' },
  // The form, since the editor opens the fields of every page. An answer, and a page that moves.
  'edit-pdf': {
    files: form,
    prepare: async (frame) => {
      await drawn(frame);
      await frame.locator('.form-control').first().fill('Mona Ahmad');
      await frame.locator('[data-action=organise]').click();
      await frame.locator('[data-organise] .tile[data-position="0"]').press('Alt+ArrowRight');
      await frame.locator('[data-organise] [data-action=done]').click();
    },
    gives: 'pdf',
  },
  crop: { ...measured('crop'), gives: 'pdf' },
  metadata: {
    files: report,
    prepare: (frame) =>
      frame.getByRole('textbox', { name: t('properties.title'), exact: true }).fill('A new title'),
    gives: 'pdf',
  },
  repair: { ...measured('repair'), gives: 'pdf' },
  'convert-image': { ...measured('convert-image', '1 photo'), gives: 'png' },
  'compress-image': { ...measured('compress-image', '1 photo'), gives: 'jpg' },
  'pdf-to-text': { ...measured('pdf-to-text'), gives: 'text' },
  'pdf-to-word': { ...measured('pdf-to-word'), gives: 'zip' },
  'pdf-to-excel': { ...measured('pdf-to-excel'), gives: 'zip' },
  ocr: { ...measured('ocr', '3 pages'), gives: 'pdf' },
  compare: { files: twoVersions, gives: { says: t('compare.step', { number: 1, total: 1 }) } },
  'crop-image': { ...measured('crop-image', '1 photo'), gives: 'jpg' },
  redact: { ...measured('redact'), gives: 'pdf' },
  inspect: { ...measured('inspect'), gives: 'pdf' },
  'repair-arabic': { ...measured('repair-arabic'), gives: 'pdf' },
  zip: { ...measured('zip'), gives: 'zip' },
  unzip: { ...measured('unzip'), gives: 'pdf' },
};
