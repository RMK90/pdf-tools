import type { Frame } from '@playwright/test';
import {
  fontFiles,
  openFile,
  readText,
  type ByteSource,
  type Engine,
} from '@pdf-tools/pdf-core/node';
import { writeFileSync } from 'node:fs';
import { photoJpeg } from '../../fixtures/pictures.ts';
import { generatePdf, writeFile, type PdfOptions } from '../../fixtures/pdf.ts';

/** What "pnpm bench:tools" measures, by the id of the tool. */
export interface ToolCase {
  /** What it is measured with in browsers, when not with the PDF files of "sizes". */
  readonly inputs?: readonly string[];
  /**
   * Its work needs a canvas in a worker, which every current browser has. Playwright's WebKit on Windows
   * has none, like Safari before 16.4. There the page does the work and stands still meanwhile, which is
   * reported and not held against the budget (docs/tools/images.md).
   */
  readonly needsWorkerCanvas?: boolean;
  /** Writes the files that people would choose, and returns their paths. */
  readonly files: (folder: string, size: string) => string[];
  /** What people do between choosing the files and starting. */
  readonly prepare?: (frame: Frame) => Promise<void>;
  /** The work of the tool in the engine alone, for its memory with 200 MB. */
  readonly engine?: (engine: Engine, files: readonly ByteSource[]) => void;
}

const MB = 1_000_000;
export const sizes = {
  '10 MB': { kind: 'mixed', pages: 50, bytes: 10 * MB },
  '100 MB': { kind: 'mixed', pages: 200, bytes: 100 * MB },
  '200 MB': { kind: 'mixed', pages: 400, bytes: 200 * MB },
  '2,000 pages': { kind: 'text', pages: 2000 },
} as const satisfies Record<string, PdfOptions>;
export type SizeName = keyof typeof sizes;

const sizeOf = (size: string): PdfOptions => {
  const found = Object.entries(sizes).find(([name]) => name === size);
  if (found === undefined) throw new Error(`There is no size "${size}"`);
  return found[1];
};

const pathOf = (folder: string, size: string, label: string) =>
  `${folder}/${size.replace(/\W+/g, '-')}-${label}.pdf`;

/** The trailer is lost, so that the engine has to look for every object. */
function damaged(folder: string, size: string): string[] {
  const path = pathOf(folder, size, 'damaged');
  const chunks = [...generatePdf(sizeOf(size))];
  writeFile(path, chunks.slice(0, -1));
  return [path];
}

/** With an author, added at the end as an editor does, so that there is something to take out. */
function withAuthor(folder: string, size: string): string[] {
  const path = pathOf(folder, size, 'author');
  const chunks = [...generatePdf(sizeOf(size))];
  const length = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const end = Buffer.from(chunks.at(-1) ?? []).toString('latin1');
  const [, count = '', root = '', table = ''] =
    /\/Size (\d+).*?\/Root (\d+ 0 R)[\s\S]*startxref\s+(\d+)/.exec(end) ?? [];
  if (table === '') throw new Error('The end of the file looks different');
  const object = `\n${count} 0 obj\n<< /Author (Somebody) >>\nendobj\n`;
  const update = `${object}xref\n${count} 1\n${String(length + 1).padStart(10, '0')} 00000 n \ntrailer\n<< /Size ${String(Number(count) + 1)} /Root ${root} /Info ${count} 0 R /Prev ${table} >>\nstartxref\n${String(length + object.length)}\n%%EOF\n`;
  writeFile(path, [...chunks, Buffer.from(update)]);
  return [path];
}

function whole(folder: string, size: string): string[] {
  const path = pathOf(folder, size, 'whole');
  writeFile(path, generatePdf(sizeOf(size)));
  return [path];
}

const isNew = (path: string, at: number, all: readonly string[]) => all.indexOf(path) === at;

/** Photographs as a phone takes them, of 12 megapixels each. */
const photos = {
  needsWorkerCanvas: true,
  inputs: ['1 photo', '10 photos'],
  files: (folder: string, size: string) =>
    Array.from({ length: parseInt(size, 10) }, (_, at) => {
      const path = `${folder}/photo-${String(at)}.jpg`;
      writeFileSync(path, photoJpeg({ size: [4000, 3000], noise: 40, orientation: 6 }));
      return path;
    }),
} satisfies ToolCase;

export const toolCases: Readonly<Record<string, ToolCase>> = {
  repair: {
    files: damaged,
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const { outcome } = engine.repair(engine.openDamaged(file));
      if (outcome !== 'whole') throw new Error(`Not repaired: ${outcome}`);
    },
  },
  'convert-image': {
    ...photos,
    prepare: (frame) => frame.locator('input[value=png]').check(),
  },
  'compress-image': photos,
  'crop-image': {
    ...photos,
    inputs: ['1 photo'],
    // Not by the pointer: the picture may still be coming, and moves what is below it.
    prepare: (frame) => frame.locator('input[value="4x6cm"]').press('Space'),
  },
  bates: {
    // Two files, so that there is a sequence and a ZIP.
    files: (folder, size) => [...whole(folder, size), ...whole(folder, '10 MB')].filter(isNew),
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const font = (path: string) => openFile(path).source;
      const { arabic, latin, arabicBold, latinBold } = fontFiles;
      engine.useFonts({
        arabic: font(arabic),
        latin: font(latin),
        arabicBold: font(arabicBold),
        latinBold: font(latinBold),
      });
      const id = engine.open(file);
      const text = { type: 'text', text: 'ABC-000001', size: 10, color: [0, 0, 0] } as const;
      const places = Array.from({ length: engine.pageCount(id) }, (_, page) => ({
        content: 0,
        page,
        at: [20, 20] as const,
      }));
      engine.save(
        engine.stamp(id, [{ ...text, direction: 'ltr', align: 'start', bold: false }], places),
      );
    },
  },
  crop: {
    files: whole,
    prepare: async (frame) => {
      await frame.locator('[data-fold=margins] > summary').click();
      const top = frame.getByLabel('Top in mm', { exact: true });
      await top.fill('20');
      await top.press('Enter');
    },
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const id = engine.open(file);
      const crops = engine.pageSizes(id).map(([width, height], page) => ({
        page,
        box: [20, 20, width - 40, height - 40] as const,
      }));
      engine.save(engine.crop(id, crops));
    },
  },
  'header-footer': {
    files: whole,
    // A number on every page, and the date.
    prepare: (frame) =>
      frame.getByRole('button', { name: 'Date at the top, page number at the bottom' }).click(),
  },
  compare: {
    // The same content twice, so that every page is read and drawn, as for two versions.
    files: (folder, size) => {
      const copy = pathOf(folder, size, 'copy');
      writeFile(copy, generatePdf(sizeOf(size)));
      return [...whole(folder, size), copy];
    },
    engine: (engine, [before, after]) => {
      if (before === undefined || after === undefined) throw new Error('No files');
      const { total } = engine.compare(engine.open(before), engine.open(after));
      if (total > 0) throw new Error(`${String(total)} differences`);
    },
  },
  redact: {
    files: whole,
    prepare: async (frame) => {
      await frame.getByRole('button', { name: 'Add box' }).click();
    },
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const box = { x: 0.1, y: 0.05, width: 0.3, height: 0.3 };
      const marks = [0, 1, 2, 3].map((page) => ({ page, box }));
      const { outcome } = engine.redact(engine.open(file), marks, { colour: 'black' });
      if (outcome !== 'done') throw new Error('Refused');
    },
  },
  inspect: {
    files: withAuthor,
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const id = engine.open(file);
      const count = engine.pageCount(id);
      for (let page = 0; page < count;) page = engine.inspectPages(id, page, 1000).next;
      const { outcome } = engine.cleanCopy(id, ['hidden-text', 'properties']);
      if (outcome !== 'done') throw new Error('Refused');
    },
  },
  'pdf-to-text': {
    files: whole,
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      if (readText(engine, engine.open(file)).pages.length === 0) throw new Error('No pages');
    },
  },
};
