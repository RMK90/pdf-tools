import type { Frame } from '@playwright/test';
import {
  bytesSource,
  fontFiles,
  openFile,
  readText,
  type ByteSource,
  type Engine,
} from '@pdf-tools/pdf-core/node';
import { readFileSync, writeFileSync } from 'node:fs';
import { photoJpeg } from '../../fixtures/pictures.ts';
import { generatePdf, writeFile, type PdfOptions } from '../../fixtures/pdf.ts';
import { filePdf, scans } from '../../fixtures/scans.ts';
import { makeZip } from '../../fixtures/zips.ts';

/** What "pnpm bench:tools" measures, by the id of the tool. */
export interface ToolCase {
  /** The tool or its page, for a second case of one tool. */
  readonly page?: string;
  /** What it is measured with in browsers, when not with the PDF files of "sizes". */
  readonly inputs?: readonly string[];
  /**
   * Its work needs a canvas in a worker, which every current browser has. Playwright's WebKit on Windows
   * has none, like Safari before 16.4. There the page does the work and stands still meanwhile, which is
   * reported and not held against the budget (docs/tools/images.md).
   */
  readonly needsWorkerCanvas?: boolean;
  /** Writes the files that people would choose, and returns their paths. */
  readonly files: (folder: string, size: string) => string[] | Promise<string[]>;
  /** What has to be there before the files, so that it is not in their time. */
  readonly beforeFiles?: (frame: Frame) => Promise<void>;
  /** What people do between choosing the files and starting. */
  readonly prepare?: (frame: Frame) => Promise<void>;
  /** It has no button: "prepare" comes before the files, and its work begins with them. */
  readonly startsItself?: boolean;
  /** The work of the tool in the engine alone, for its memory with 200 MB. */
  readonly engine?: (engine: Engine, files: readonly ByteSource[]) => void | Promise<void>;
}

const MB = 1_000_000;
export const sizes = {
  '10 MB': { kind: 'mixed', pages: 50, bytes: 10 * MB },
  '100 MB': { kind: 'mixed', pages: 200, bytes: 100 * MB },
  '200 MB': { kind: 'mixed', pages: 400, bytes: 200 * MB },
  '2,000 pages': { kind: 'text', pages: 2000 },
} as const satisfies Record<string, PdfOptions>;
export type SizeName = keyof typeof sizes;

/** What e2e/real-files.ts opens. No time is taken with it, so it is not among "sizes". */
export const REAL_SIZE = 'real';
const real: PdfOptions = { kind: 'mixed', pages: 70, bytes: 3 * MB };

const sizeOf = (size: string): PdfOptions => {
  const found = Object.entries({ ...sizes, [REAL_SIZE]: real }).find(([name]) => name === size);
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

/** With an author, so that there is something to take out. */
const withAuthor = (folder: string, size: string) =>
  changed(folder, size, 'author', (count) => ({
    objects: new Map([[count, '<< /Author (Somebody) >>']]),
    trailer: `/Info ${String(count)} 0 R `,
  }));

/**
 * All text on all pages in one font, which has names for its Arabic letters and no table. That is the
 * most there can be to do: every letter gets an entry, and every page is compared.
 */
const withoutTable = (folder: string, size: string) =>
  changed(folder, size, 'arabic', (count) => {
    const file = readFileSync(fontFiles.arabic);
    const names = Array.from({ length: 95 }, (_, at) =>
      at === 0 ? '/space' : `/uni0${(0x628 + (at % 18)).toString(16).toUpperCase()}`,
    );
    const [descriptor, program] = [String(count), String(count + 1)];
    return {
      objects: new Map([
        // The font of every page, see "generatePdf".
        [
          3,
          `<< /Type /Font /Subtype /TrueType /BaseFont /Arabic /FirstChar 32 /LastChar 126 ` +
            `/Widths [${names.map(() => '500').join(' ')}] /FontDescriptor ${descriptor} 0 R ` +
            `/Encoding << /Differences [32 ${names.join(' ')}] >> >>`,
        ],
        [
          count,
          '<< /Type /FontDescriptor /FontName /Arabic /Flags 4 /FontBBox [0 -500 1000 1000] ' +
            `/ItalicAngle 0 /Ascent 1000 /Descent -500 /CapHeight 700 /StemV 80 /FontFile2 ${program} 0 R >>`,
        ],
        [
          count + 1,
          `<< /Length ${String(file.length)} >>\nstream\n${file.toString('latin1')}\nendstream`,
        ],
      ]),
      trailer: '',
    };
  });

/** A field on every page, which is the most there can be to read, to write and to take along. */
const withForm = (folder: string, size: string) =>
  changed(folder, size, 'form', (count) => {
    const fields = Array.from({ length: sizeOf(size).pages }, (_, page) => count + page);
    const list = fields.map((field) => `${String(field)} 0 R`).join(' ');
    return {
      // The catalogue, the pages and the fonts are where "generatePdf" puts them.
      objects: new Map([
        [
          1,
          `<< /Type /Catalog /Pages 2 0 R /AcroForm << /Fields [${list}] ` +
            '/DR << /Font << /F 3 0 R >> >> /DA (/F 11 Tf 0 g) >> >>',
        ],
        ...fields.flatMap((field, page): [number, string][] => {
          const id = 4 + page * 3;
          return [
            [
              id,
              `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${String(id + 1)} 0 R ` +
                `/Resources << /Font << /F 3 0 R >> /XObject << /Im ${String(id + 2)} 0 R >> >> ` +
                `/Annots [${String(field)} 0 R] >>`,
            ],
            [
              field,
              `<< /Type /Annot /Subtype /Widget /F 4 /P ${String(id)} 0 R /Rect [350 700 560 724] ` +
                `/FT /Tx /T (answer ${String(page + 1)}) >>`,
            ],
          ];
        }),
      ]),
      trailer: '',
    };
  });

/** Objects added at the end or in place of others, as an editor does. No engine makes the file. */
function changed(
  folder: string,
  size: string,
  label: string,
  change: (count: number) => { objects: ReadonlyMap<number, string>; trailer: string },
): string[] {
  const path = pathOf(folder, size, label);
  const chunks = [...generatePdf(sizeOf(size))];
  const length = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const tail = Buffer.from(chunks.at(-1) ?? []).toString('latin1');
  const [, count = '', root = '', table = ''] =
    /\/Size (\d+).*?\/Root (\d+ 0 R)[\s\S]*startxref\s+(\d+)/.exec(tail) ?? [];
  if (table === '') throw new Error('The end of the file looks different');
  const { objects, trailer } = change(Number(count));
  let update = '\n';
  const entries = Array.from(objects, ([id, body]) => {
    const at = String(length + update.length).padStart(10, '0');
    update += `${String(id)} 0 obj\n${body}\nendobj\n`;
    return `${String(id)} 1\n${at} 00000 n \n`;
  });
  const all = String(Math.max(Number(count), ...[...objects.keys()].map((id) => id + 1)));
  const end =
    `xref\n${entries.join('')}trailer\n<< /Size ${all} /Root ${root} ${trailer}/Prev ${table} >>\n` +
    `startxref\n${String(length + update.length)}\n%%EOF\n`;
  writeFile(path, [...chunks, Buffer.from(update + end, 'latin1')]);
  return [path];
}

function whole(folder: string, size: string): string[] {
  const path = pathOf(folder, size, 'whole');
  writeFile(path, generatePdf(sizeOf(size)));
  return [path];
}

/** A tick on the open page of the editor, with its tool for text. */
const addMark = async (frame: Frame) => {
  await frame.locator('[data-tool=text]').click();
  await frame.locator('.tool-settings label:has(input[value=tick])').click();
  await frame.locator('.stage-scroller').press('Enter');
  await frame.locator('[data-placed]').first().waitFor();
};
/** Something in "Organise pages" of the editor, and back to the page. */
const organise = async (frame: Frame, work: () => Promise<void>) => {
  await frame.locator('[data-action=organise]').click();
  await frame.locator('[data-organise] .tile').first().waitFor();
  await work();
  const done = frame.locator('[data-organise] [data-action=done]');
  if ((await done.count()) > 0) await done.click();
};
const moveFirst = (frame: Frame) =>
  organise(frame, async () => {
    const first = frame.locator('[data-organise] .tile').first();
    await first.press('Space');
    await first.press('Alt+ArrowRight');
  });

/** A form in the editor. Run "pnpm bench:tools edit-pdf-form edit-pdf-form-permanent". */
const editorForm = (flatten: boolean): ToolCase => ({
  page: 'edit-pdf',
  files: withForm,
  prepare: async (frame) => {
    await frame.locator('.stage[data-drawn=true]').waitFor();
    await frame.locator('.form-control').fill('Mona Ahmad');
    await addMark(frame);
    await moveFirst(frame);
    if (!flatten) return;
    await frame.locator('[data-split=more]').click();
    await frame.locator('[data-option=permanent]').check();
  },
  engine: (engine, [file]) => {
    if (file === undefined) throw new Error('No file');
    const id = engine.open(file);
    const [field] = engine.formFields(id).fields;
    if (field === undefined) throw new Error('No field');
    // The mark goes into the same copy, so that no more than three documents are open at once.
    const copy = engine.fillForm(id, { [field.key]: 'Mona Ahmad' }, { flatten });
    const curves = [[5, 5, 15, 15, 20, 20]] as const;
    const line = { type: 'strokes', size: [20, 20], color: [0, 0, 0] } as const;
    const strokes = [{ width: 2, start: [0, 0], curves }] as const;
    engine.stamp(copy, [{ ...line, strokes }], [{ content: 0, page: 0, at: [100, 100] }]);
    const pages = Array.from({ length: engine.pageCount(id) }, (_, page) => ({
      document: copy,
      page,
    }));
    engine.save(engine.assemble([...pages.slice(1), ...pages.slice(0, 1)]), { protectLike: id });
  },
});

/** With an author, and white words on every tenth page: something to take out of the file and of its pages. */
const withUnseen = (folder: string, size: string) =>
  changed(folder, size, 'unseen', (count) => {
    const pages = Array.from({ length: Math.ceil(sizeOf(size).pages / 10) }, (_, at) => at * 10);
    const words = 'q 1 g BT /F 11 Tf 60 30 Td (Nobody sees these words) Tj ET Q';
    return {
      objects: new Map([
        [count, '<< /Author (Somebody) >>'],
        [count + 1, `<< /Length ${String(words.length)} >>\nstream\n${words}\nendstream`],
        // The pages are where "generatePdf" puts them.
        ...pages.map((page): [number, string] => {
          const id = 4 + page * 3;
          return [
            id,
            `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents [${String(id + 1)} 0 R ${String(count + 1)} 0 R] ` +
              `/Resources << /Font << /F 3 0 R >> /XObject << /Im ${String(id + 2)} 0 R >> >> >>`,
          ];
        }),
      ]),
      trailer: `/Info ${String(count)} 0 R `,
    };
  });

interface Finishing {
  readonly size?: 'smaller' | 'email';
  readonly hidden?: boolean;
  readonly password?: string;
}

/**
 * A mark, a cropped page, and then "More options" at the save. The engine does what "finish.ts" of the tool frame
 * has it do, in that order, since what it holds at once is what counts. Run "pnpm bench:tools edit-pdf-finish".
 */
const editorFinish = ({ size, hidden = false, password }: Finishing): ToolCase => ({
  page: 'edit-pdf',
  files: withUnseen,
  prepare: async (frame) => {
    await frame.locator('.stage[data-drawn=true]').waitFor();
    await addMark(frame);
    await organise(frame, async () => {
      await frame.locator('[data-organise] .tile').first().press('Space');
      await frame.locator('[data-action=crop]').click();
      await frame.locator('.box-kept').press('Shift+ArrowUp');
      await frame.locator('[data-action=crop-done]').click();
    });
    await frame.locator('[data-split=more]').click();
    if (hidden) await frame.locator('[data-option=hidden]').check();
    if (size !== undefined) await frame.locator(`.finish-size input[value=${size}]`).check();
    if (password === undefined) return;
    await frame.locator('[data-option=password]').check();
    await frame.locator('[data-option=new-password]').fill(password);
  },
  engine: async (engine, [file]) => {
    if (file === undefined) throw new Error('No file');
    const sourceOf = async (blob: Blob) => bytesSource(new Uint8Array(await blob.arrayBuffer()));
    const id = engine.open(file);
    const like = async (blob: Blob) => engine.openLike(await sourceOf(blob), id);
    const curves = [[5, 5, 15, 15, 20, 20]] as const;
    const line = { type: 'strokes', size: [20, 20], color: [0, 0, 0] } as const;
    const strokes = [{ width: 2, start: [0, 0], curves }] as const;
    const copy = engine.stamp(
      id,
      [{ ...line, strokes }],
      [{ content: 0, page: 0, at: [100, 100] }],
    );
    const cropped = engine.crop(copy, [{ page: 0, box: [0, 0, 600, 700] }]);
    let blob = engine.save(cropped, { protectLike: id });
    for (const one of new Set([copy, cropped])) engine.close(one);
    const gone = ['properties', 'hidden-text'] as const;
    if (hidden) {
      const before = await like(blob);
      engine.inspectFile(before);
      for (let page = 0; page < engine.pageCount(before);)
        page = engine.inspectPages(before, page, 250).next;
      const clean = engine.cleanCopy(before, gone);
      if (clean.outcome === 'refused') throw new Error('Something is left');
      engine.close(before);
      blob = clean.file;
    }
    const lock = password === undefined ? {} : { password };
    const whole = await like(blob);
    if (size === 'smaller') blob = engine.compress(whole, { preset: 'balanced', ...lock }).file;
    else if (size === 'email')
      blob = engine.compressToSize(whole, { target: Math.floor((25 * MB) / 1.37), ...lock }).file;
    else if (password !== undefined)
      blob = engine.protect(whole, {
        password,
        forbid: { print: false, copy: false, edit: false },
      });
    engine.close(whole);
    const opened =
      password === undefined ? await like(blob) : engine.open(await sourceOf(blob), password);
    if (!hidden) return;
    const promised = { without: ['properties'] } as const;
    const left = await engine.lookAgain([{ source: await sourceOf(blob), promised }], opened);
    if (left.length > 0) throw new Error('Something is left');
    for (let page = 0; page < engine.pageCount(opened); page += 10)
      engine.extractText(opened, page);
  },
});

const withoutLastWord = (text: string) => text.replace(/ \S+$/, '');
// A line and a moved page: the line is looked at in the file, in the copy and in the finished file.
const editorLine = (toOther: (text: string) => string): ToolCase => {
  const isInOurs = toOther('').includes('ż');
  return {
    page: 'edit-pdf',
    files: whole,
    prepare: async (frame) => {
      await frame.locator('.stage[data-drawn=true]').waitFor();
      await frame.locator('[data-tool=line]').click();
      const line = frame.locator('[data-line]').first();
      const words = await line.getAttribute('aria-label');
      await line.click();
      await frame.locator('.line-field input').fill(toOther(words ?? ''));
      if (isInOurs) await frame.locator('.line-preview').waitFor();
      await frame.locator('.line-field input').press('Enter');
      await frame.locator('[data-line-picture]').waitFor();
      await moveFirst(frame);
    },
    engine: async (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const id = engine.open(file);
      const [first] = engine.textLines(id, 0).lines;
      if (first === undefined) throw new Error('No line');
      const text = toOther(first.text);
      const typed = { page: 0, line: first.line, text };
      const answer = engine.tryLine(id, typed, []);
      if (answer.outcome !== 'fits' || (answer.ours !== undefined) !== isInOurs)
        throw new Error(answer.outcome);
      const change = { ...typed, ...(answer.ours && { inOurs: answer.ours.fonts }) };
      engine.drawLines(id, 0, [change], 2);
      const copy = engine.changeLines(id, [change]);
      const order = Array.from({ length: engine.pageCount(id) }, (_, page) => page);
      const pages = [...order.slice(1), 0].map((page) => ({ document: copy, page }));
      const all = engine.assemble(pages);
      const saved = engine.save(all, { protectLike: id });
      engine.close(all);
      const { isAsPromised } = engine.lookAtLines(
        id,
        bytesSource(new Uint8Array(await saved.arrayBuffer())),
        [{ page: pages.length - 1, from: 0, changes: [change] }],
        { document: copy, isMoved: true },
      );
      if (!isAsPromised) throw new Error('Not as promised');
    },
  };
};
/** The file whose pages come into the other one, written beside it. The tool opens with one file alone. */
let addedPath = '';
const ADDED = { kind: 'mixed', pages: 40, bytes: 20 * MB } as const;

/** 40 pages of another file in the editor, with a mark in each file. Run "pnpm bench:tools edit-pdf-add". */
const editorAdds: ToolCase = {
  page: 'edit-pdf',
  files: (folder, size) => {
    addedPath = `${folder}/added.pdf`;
    writeFile(addedPath, generatePdf({ ...ADDED, label: 'added' }));
    return whole(folder, size);
  },
  prepare: async (frame) => {
    await frame.locator('.stage[data-drawn=true]').waitFor();
    await addMark(frame);
    await organise(frame, async () => {
      const tiles = frame.locator('[data-organise] .tile[aria-selected=true]');
      await frame.locator('[data-organise] input[type=file]').setInputFiles(addedPath);
      // The new pages are chosen then, and a press of Enter opens one.
      await tiles.first().waitFor();
      await tiles.first().press('Enter');
    });
    await addMark(frame);
  },
  engine: (engine, [file]) => {
    if (file === undefined) throw new Error('No file');
    const curves = [[5, 5, 15, 15, 20, 20]] as const;
    const line = { type: 'strokes', size: [20, 20], color: [0, 0, 0] } as const;
    const strokes = [{ width: 2, start: [0, 0], curves }] as const;
    const place = { content: 0, page: 0, at: [100, 100] } as const;
    const pagesOf = (id: number) => {
      const document = engine.stamp(id, [{ ...line, strokes }], [place]);
      return Array.from({ length: engine.pageCount(id) }, (_, page) => ({ document, page }));
    };
    const [id, added] = [engine.open(file), engine.open(openFile(addedPath).source)];
    const [first = [], more = []] = [id, added].map(pagesOf);
    const picks = [...first.slice(0, 1), ...more, ...first.slice(1)];
    engine.save(engine.assemble(picks), { protectLike: id });
  },
};

/** Every page a second time in the editor. Run "pnpm bench:tools edit-pdf-copies". */
const editorCopies: ToolCase = {
  page: 'edit-pdf',
  files: whole,
  prepare: async (frame) => {
    await frame.locator('.stage[data-drawn=true]').waitFor();
    await frame.locator('[data-action=organise]').click();
    const tiles = frame.locator('[data-organise] .tile');
    await tiles.first().press('ControlOrMeta+a');
    await frame.locator('[data-action=duplicate]').click();
    await frame.locator('[data-action=done]').click();
  },
  engine: (engine, [file]) => {
    if (file === undefined) throw new Error('No file');
    const id = engine.open(file);
    const count = engine.pageCount(id);
    const twice = engine.openWithCopies(
      id,
      Array.from({ length: count }, (_, page) => page),
    );
    const curves = [[5, 5, 15, 15, 20, 20]] as const;
    const line = { type: 'strokes', size: [20, 20], color: [0, 0, 0] } as const;
    const strokes = [{ width: 2, start: [0, 0], curves }] as const;
    const place = { content: 0, page: count, at: [100, 100] } as const;
    const document = engine.stamp(twice, [{ ...line, strokes }], [place]);
    const pages = Array.from({ length: count * 2 }, (_, page) => ({ document, page }));
    engine.save(engine.assemble(pages), { protectLike: id });
  },
};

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

/** Pages of clear English print. In "Work" are also opening the file, writing the text and the check. */
const scanned = {
  inputs: ['1 page', '12 pages'],
  files: async (folder: string, size: string) => {
    const one = scans.find(({ name }) => name === 'english');
    if (one === undefined) throw new Error('No scan');
    const path = `${folder}/${size.replace(' ', '-')}-scanned.pdf`;
    const file = await filePdf(Array.from({ length: parseInt(size, 10) }, () => one));
    writeFileSync(path, Buffer.from(await file.arrayBuffer()));
    return [path];
  },
  startsItself: true,
  prepare: (frame: Frame) => frame.locator('.scan-languages[data-language=ready]').waitFor(),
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
  // Both of its changes, so that it writes on a copy and then makes new pages of that.
  'edit-pdf': {
    files: whole,
    prepare: async (frame) => {
      await frame.locator('.stage[data-drawn=true]').waitFor();
      await addMark(frame);
      await moveFirst(frame);
    },
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const id = engine.open(file);
      const curves = [[5, 5, 15, 15, 20, 20]] as const;
      const line = { type: 'strokes', size: [20, 20], color: [0, 0, 0] } as const;
      const strokes = [{ width: 2, start: [0, 0], curves }] as const;
      const place = { content: 0, page: 0, at: [100, 100] } as const;
      const copy = engine.stamp(id, [{ ...line, strokes }], [place]);
      const pages = Array.from({ length: engine.pageCount(id) }, (_, page) => ({
        document: copy,
        page,
      }));
      engine.save(engine.assemble([...pages.slice(1), ...pages.slice(0, 1)]), { protectLike: id });
    },
  },
  'edit-pdf-finish': editorFinish({ size: 'email', hidden: true, password: 'bench' }),
  'edit-pdf-finish-locked': editorFinish({ password: 'bench' }),
  'edit-pdf-finish-smaller': editorFinish({ size: 'smaller' }),
  'edit-pdf-finish-email': editorFinish({ size: 'email' }),
  'edit-pdf-finish-hidden': editorFinish({ hidden: true }),
  // Read first: scrolled through, searched to the end and its contents asked for. Then a mark is saved.
  'edit-pdf-read': {
    page: 'edit-pdf',
    files: whole,
    prepare: async (frame) => {
      await frame.locator('.stage[data-drawn=true]').waitFor();
      await frame.locator('[data-reader=search]').click();
      await frame.locator('[data-panel=search] input').fill('no page has this');
      // The last answer comes when every page was looked through.
      await frame.locator('.reader-said', { hasText: 'Not in the text' }).waitFor();
      await frame.locator('[data-panel=search] [data-reader=close]').click();
      for (let view = 0; view < 40; view++)
        await frame.locator('.stage-scroller').press('PageDown');
      await frame.locator('.stage[data-drawn=true]').waitFor();
      await addMark(frame);
    },
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const id = engine.open(file);
      const count = engine.pageCount(id);
      for (let page = 0; page < count; page++) engine.pageToRead(id, page);
      for (let page = 0; page < count;) page = engine.textsFrom(id, page, 50).next;
      engine.outline(id);
      const curves = [[5, 5, 15, 15, 20, 20]] as const;
      const line = { type: 'strokes', size: [20, 20], color: [0, 0, 0] } as const;
      const strokes = [{ width: 2, start: [0, 0], curves }] as const;
      const place = { content: 0, page: 0, at: [100, 100] } as const;
      const copy = engine.stamp(id, [{ ...line, strokes }], [place]);
      const pages = Array.from({ length: count }, (_, page) => ({ document: copy, page }));
      engine.save(engine.assemble([...pages.slice(1), ...pages.slice(0, 1)]), { protectLike: id });
    },
  },
  // Turned and not moved, so that the page is turned in the copy that holds the signature.
  'edit-pdf-signed': {
    page: 'edit-pdf',
    files: whole,
    prepare: async (frame) => {
      await frame.locator('.stage[data-drawn=true]').waitFor();
      await frame.locator('[data-tool=sign]').click();
      await frame.locator('[data-sheet] input[value=type]').press('Space');
      await frame.getByLabel('Your name', { exact: true }).fill('Ann Example');
      await frame.locator('[data-action=add-name]').click();
      await frame.locator('[data-placed]').waitFor();
      await organise(frame, async () => {
        await frame.locator('[data-organise] .tile').first().press('Space');
        await frame.locator('[data-action=rotate]').click();
      });
    },
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const id = engine.open(file);
      const curves = [[5, 5, 15, 15, 20, 20]] as const;
      const line = { type: 'strokes', size: [20, 20], color: [0, 0, 0] } as const;
      const strokes = [{ width: 2, start: [0, 0], curves }] as const;
      const place = { content: 0, page: 0, at: [100, 100] } as const;
      const copy = engine.stamp(id, [{ ...line, strokes }], [place]);
      engine.save(engine.turn(copy, [{ page: 0, by: 90 }]), { protectLike: id });
    },
  },
  // A box and a stamp on a page that moves, so that both copies are made.
  'edit-pdf-drawn': {
    page: 'edit-pdf',
    files: whole,
    prepare: async (frame) => {
      await frame.locator('.stage[data-drawn=true]').waitFor();
      await frame.locator('[data-tool=shape]').click();
      await frame.locator('.tool-settings input[value=box]').press('Space');
      await frame.locator('.stage-scroller').press('Enter');
      await frame.locator('[data-tool=stamp]').click();
      await frame.locator('[data-stamp=Paid]').click();
      await frame.locator('[data-placed]').nth(1).waitFor();
      await moveFirst(frame);
    },
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const id = engine.open(file);
      const look = { page: 0, color: [0.7, 0.05, 0.05], line: 2 } as const;
      const area = { x: 100, y: 100, width: 120, height: 60 };
      const curves = [[5, 5, 15, 15, 20, 20]] as const;
      const line = { type: 'strokes', size: [20, 20], color: [0, 0, 0] } as const;
      const stamp = { ...line, strokes: [{ width: 2, start: [0, 0], curves }] } as const;
      const copy = engine.annotate(
        id,
        [stamp],
        [
          { ...look, kind: 'box', area, fill: 'yellow' },
          { page: 0, kind: 'stamp', content: 0, at: [200, 200], size: [20, 20], name: 'Paid' },
        ],
      );
      const pages = Array.from({ length: engine.pageCount(id) }, (_, page) => ({
        document: copy,
        page,
      }));
      engine.save(engine.assemble([...pages.slice(1), ...pages.slice(0, 1)]), { protectLike: id });
    },
  },
  // Marked words with a note on a page that moves. The file has no marks of its own, so those are not looked for.
  'edit-pdf-marks': {
    page: 'edit-pdf',
    files: whole,
    prepare: async (frame) => {
      await frame.locator('.stage[data-drawn=true]').waitFor();
      await frame.locator('.stage [data-word]').first().waitFor({ state: 'attached' });
      await frame.locator('.stage-scroller').press('Shift+ArrowRight');
      await frame.locator('.word-bar-room [data-action=note]').click();
      await frame.locator('.mark-box textarea').fill('Is this right?');
      await moveFirst(frame);
    },
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const id = engine.open(file);
      const areas = [{ x: 100, y: 100, width: 120, height: 12 }];
      const copy = engine.annotate(
        id,
        [],
        [{ page: 0, kind: 'highlight', fill: 'yellow', areas, text: 'Is this right?' }],
      );
      const pages = Array.from({ length: engine.pageCount(id) }, (_, page) => ({
        document: copy,
        page,
      }));
      engine.save(engine.assemble([...pages.slice(1), ...pages.slice(0, 1)]), { protectLike: id });
    },
  },
  // An answer, a mark and a moved page, so that all three copies are made.
  'edit-pdf-form': editorForm(false),
  'edit-pdf-form-permanent': editorForm(true),
  'edit-pdf-line': editorLine(withoutLastWord),
  // The same with a letter that the font lacks, so that the line goes into a font of ours.
  'edit-pdf-own-font': editorLine((text) => `${withoutLastWord(text)} ż`),
  'edit-pdf-add': editorAdds,
  'edit-pdf-copies': editorCopies,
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
  'repair-arabic': {
    files: withoutTable,
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const id = engine.open(file);
      if (engine.arabicReport(id).repairs === 0) throw new Error('Nothing to repair');
      const { outcome } = engine.repairArabic(id);
      if (outcome !== 'done') throw new Error(`Not repaired: ${outcome}`);
    },
  },
  // In the browser with what stands there at first, which is the layout in every build but the public one.
  'pdf-to-word': {
    files: whole,
    engine: async (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const id = engine.open(file);
      const count = engine.pageCount(id);
      for (let page = 0; page < count;) page = engine.lookForWord(id, page, 250).next;
      const { outcome } = await engine.toWordWithLayout(id);
      if (outcome !== 'done') throw new Error(`No Word file: ${outcome}`);
    },
  },
  // Whole pages: every line a row, which is the most cells that a file can give.
  'pdf-to-excel': {
    files: whole,
    prepare: (frame) => frame.locator('input[value=rows]').check(),
    engine: async (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const id = engine.open(file);
      while (!engine.lookForTables(id, 250).isDone);
      const { outcome } = await engine.toExcel(id, { what: 'rows', name: 'Page {page}' });
      if (outcome !== 'done') throw new Error(`No Excel file: ${outcome}`);
    },
  },
  // Most of its work is the same for any file: reading, squeezing, locking and the check.
  zip: {
    files: whole,
    prepare: async (frame) => {
      await frame.locator('input[value=aes]').press('Space');
      for (const field of await frame.locator('.new-password input[type=password]').all())
        await field.fill('Open Sesame 7!');
      // The names hidden: everything is packed twice, and both ZIPs are opened again.
      await frame.locator('.options .part-check-row input').first().check();
    },
  },
  unzip: {
    files: (folder, size) => {
      const path = pathOf(folder, size, 'packed').replace('.pdf', '.zip');
      const content = Buffer.concat([...generatePdf(sizeOf(size))]);
      writeFileSync(path, makeZip([{ name: 'whole.pdf', content }]));
      return [path];
    },
  },
  ocr: scanned,
  // The same pages and then the Word file, with its check.
  'pdf-to-word/scan': {
    inputs: scanned.inputs,
    files: scanned.files,
    beforeFiles: scanned.prepare,
  },
  'pdf-to-text': {
    files: whole,
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      if (readText(engine, engine.open(file)).pages.length === 0) throw new Error('No pages');
    },
  },
};
