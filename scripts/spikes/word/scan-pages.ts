import { fork } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import type { RecogniserLanguage } from '../../../apps/tool-frame/src/recognise/languages.ts';
import { nodeTesseract } from '../../../apps/tool-frame/src/recognise/node.ts';
import { greyOf, scaleFor, type Drawn } from '../../../apps/tool-frame/src/recognise/picture.ts';
import { readPage } from '../../../apps/tool-frame/src/recognise/read-page.ts';
import { pagePartsOf } from '../../../packages/pdf-core/src/blocks/page-parts.ts';
import { PictureStore } from '../../../packages/pdf-core/src/blocks/pictures.ts';
import { tagSource } from '../../../packages/pdf-core/src/blocks/tags.ts';
import { planRepair, writeTables } from '../../../packages/pdf-core/src/repair-arabic/plan.ts';
import { writeTable } from '../../../packages/pdf-core/src/repair-arabic/table.ts';
import {
  readBlocks,
  type PageBlocks,
  type PageParts,
  type RecognisedPage,
} from '../../../packages/reading/src/index.ts';
import { poorScan } from '../ocr/pictures.mjs';
import { publicFiles } from './files.ts';

/**
 * Pages as text recognition reads them, kept in a folder, since reading takes minutes and scoring seconds.
 * "public" are three pages in a row from the middle of each public file, drawn as if they were scans. "real"
 * are pages of paper that was scanned, from the lists that say where each file comes from.
 *
 * The two "aside" are for judging, and nobody looks at them while making rules: other pages of the same files,
 * and pages of the files in five languages, whose tables nobody looked at as scans.
 */
export type ScanSet = 'public' | 'real' | 'public-aside' | 'real-aside';
export type ScanState = 'clean' | 'poor';

export interface KeptScan {
  /** What the tool finds in the text of the same pages. Empty where a scan is all there is. */
  readonly own: PageBlocks[];
  /** Counted from 0 in this list, and not in the file. */
  readonly read: RecognisedPage[];
  readonly hasFields: boolean;
}

interface FileToRead {
  readonly name: string;
  readonly file: string;
  readonly pages: (count: number) => readonly number[];
  readonly language?: RecogniserLanguage;
  /** Its own text says what is on its pages. */
  readonly hasText?: boolean;
}

const PROCESSES = 4;
const IN_A_ROW = 3;
const root = path.dirname(publicFiles);

const publicSet = (): FileToRead[] =>
  readdirSync(publicFiles)
    .filter((name) => name.endsWith('.pdf'))
    .sort()
    .map((name) => ({
      name: name.slice(0, -4),
      file: path.join(publicFiles, name),
      pages: (count) => {
        const first = Math.max(0, Math.floor((count - IN_A_ROW) / 2));
        return Array.from({ length: Math.min(IN_A_ROW, count) }, (_, nth) => first + nth);
      },
    }));

/** From the first quarter of each public file, and from the first third of those in five languages. */
const publicAside = (): FileToRead[] => {
  const from = (share: number) => (count: number) => {
    const first = Math.floor(count * share);
    const own = first + IN_A_ROW > (count - IN_A_ROW) / 2 ? 0 : first;
    return Array.from({ length: Math.min(IN_A_ROW, count) }, (_, nth) => own + nth);
  };
  return [
    // A file of fewer pages than this was seen as good as whole.
    ...publicSet().map((own) => ({
      ...own,
      pages: (count: number) => (count < IN_A_ROW * 4 ? [] : from(1 / 4)(count)),
    })),
    ...realPages('../../public-files/languages.txt', /^(\w\w) \| text \| ([\w-]+) \|/gm).map(
      ([language = '', name = '']): FileToRead => ({
        name,
        file: path.join(root, 'spike-files/languages', `${name}.pdf`),
        pages: from(1 / 3),
        language: language as RecogniserLanguage,
        hasText: true,
      }),
    ),
  ];
};

/** Three pages between those of the set "real", of every file that has as many. */
const realAside = (): FileToRead[] =>
  realSet().map((own) => ({
    ...own,
    pages: (count: number) => {
      const seen = new Set(own.pages(count));
      const free = Array.from({ length: count }, (_, at) => at).filter((at) => !seen.has(at));
      return free.length < 6 ? [] : spread(3)(free.length).map((at) => free[at] ?? 0);
    },
  }));

/** So many pages, spread over the file. */
const spread = (most: number) => (count: number) => {
  const step = Math.max(1, count / most);
  return Array.from({ length: Math.min(most, count) }, (_, nth) => Math.floor((nth + 0.5) * step));
};
const realPages = (list: string, line: RegExp) =>
  [...readFileSync(path.join(import.meta.dirname, list), 'utf8').matchAll(line)].map((one) =>
    one.slice(1),
  );
const realSet = (): FileToRead[] => [
  ...realPages('../ocr/real-scans.txt', /^([\w-]+) \| (\d+) \|/gm).map(
    ([name = '', page = '1']): FileToRead => ({
      name,
      file: path.join(root, 'spike-files/ocr/real', name, `${name}.pdf`),
      // The page of the list first, then others of the same file.
      pages: (count) => {
        const own = Number(page) - 1;
        return [own, ...spread(5)(count).filter((one) => one !== own)];
      },
      language: 'ar',
    }),
  ),
  ...realPages('../../public-files/languages.txt', /^(\w\w) \| scan \| ([\w-]+) \|/gm).map(
    ([language = '', name = '']): FileToRead => ({
      name,
      file: path.join(root, 'spike-files/languages', `${name}.pdf`),
      pages: spread(5),
      language: language as RecogniserLanguage,
    }),
  ),
  ...[
    'ntrs-nasa-gov-api-citations-19930091059-downloads-19930091059-pdf',
    'treaties-un-org-doc-publication-ctc-uncharter-pdf',
    'www-legislation-gov-uk-ukpga-1998-42-pdfs-ukpga-19980042-en-pdf',
    'www-govinfo-gov-content-pkg-CDOC-110hdoc50-pdf-CDOC-110hdoc50-pdf',
  ].map((name): FileToRead => ({
    name,
    file: path.join(publicFiles, `${name}.pdf`),
    pages: spread(6),
    language: 'en',
  })),
];

export const filesOf = (set: ScanSet): FileToRead[] =>
  sets[set]().filter(({ file }) => existsSync(file));
const sets: Readonly<Record<ScanSet, () => FileToRead[]>> = {
  public: publicSet,
  real: realSet,
  'public-aside': publicAside,
  'real-aside': realAside,
};

export const keptAs = (folder: string, set: ScanSet, name: string, what: string) =>
  path.join(folder, set, `${name}.${what}.json`);

/** Reads what the folder does not have, four files at a time, and gives all of it. */
export async function keptScans(
  folder: string,
  set: ScanSet,
  state: ScanState,
): Promise<{ readonly name: string; readonly kept: KeptScan }[]> {
  mkdirSync(path.join(folder, set), { recursive: true });
  const files = filesOf(set);
  if (files.some(({ name }) => !existsSync(keptAs(folder, set, name, state))))
    await Promise.all(
      Array.from(
        { length: PROCESSES },
        (_, part) =>
          new Promise<void>((resolve, reject) => {
            const child = fork(import.meta.filename, [folder, set, state, String(part)]);
            child.on('exit', (code) => {
              if (code === 0) resolve();
              else reject(new Error(`Part ${String(part)} failed`));
            });
          }),
      ),
    );
  return files.map(({ name }) => ({
    name,
    kept: JSON.parse(readFileSync(keptAs(folder, set, name, state), 'utf8')) as KeptScan,
  }));
}

export function openPdf(file: string): mupdf.PDFDocument {
  const document = mupdf.Document.openDocument(readFileSync(file), 'application/pdf').asPDF();
  if (document === null) throw new Error(`${file} is no PDF`);
  return document;
}

/** A PDF has no other pages, which the types of the engine do not say. */
export function pageOf(document: mupdf.PDFDocument, at: number): mupdf.PDFPage {
  const page = document.loadPage(at);
  if (!(page instanceof mupdf.PDFPage)) throw new Error('Not the page of a PDF');
  return page;
}

export function sizeOf(page: mupdf.PDFPage): readonly [width: number, height: number] {
  const [left, top, right, bottom] = page.getBounds();
  return [right - left, bottom - top];
}

/** A page as the tool draws it before it reads it. */
export function drawnPage(page: mupdf.PDFPage, state: ScanState): Drawn {
  const scale = scaleFor(sizeOf(page));
  const pixmap = page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, true);
  const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
  const own = pixmap.getPixels();
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let at = 0; at < width * height; at++) {
    const alpha = own[at * 4 + 3] ?? 255;
    for (let colour = 0; colour < 3; colour++)
      pixels[at * 4 + colour] = (own[at * 4 + colour] ?? 0) + 255 - alpha;
    pixels[at * 4 + 3] = 255;
  }
  pixmap.destroy();
  if (state === 'clean') return { width, height, pixels };
  const { dots } = greyOf({ width, height, pixels });
  const poor = poorScan({ width, height, data: Float32Array.from(dots) }, scale * 72);
  for (const [at, light] of poor.data.entries()) pixels.fill(light, at * 4, at * 4 + 3);
  return { width, height, pixels };
}

async function read(folder: string, set: ScanSet, state: ScanState, part: number): Promise<void> {
  const engines = new Map<string, Awaited<ReturnType<typeof nodeTesseract>>>();
  for (const [at, own] of filesOf(set).entries()) {
    const { name, file } = own;
    if (at % PROCESSES !== part || existsSync(keptAs(folder, set, name, state))) continue;
    const document = openPdf(file);
    const pages = own.pages(document.countPages());
    const hasText = own.language === undefined || own.hasText === true;
    const truth = hasText ? truthOf(document, pages) : undefined;
    const arabic = truth?.text.match(/\p{Script=Arabic}/gu)?.length ?? 0;
    const language =
      own.language ??
      (arabic * 2 > (truth?.text.match(/\p{L}/gu)?.length ?? 0)
        ? 'ar'
        : /^www-boe/.test(name)
          ? 'es'
          : 'en');
    const engine = engines.get(language) ?? (await nodeTesseract([language]));
    engines.set(language, engine);
    const kept: KeptScan = {
      own: truth?.own ?? [],
      read: pages.map((page, nth) => {
        const loaded = pageOf(document, page);
        const size = sizeOf(loaded);
        return readPage(engine, { page: nth, size, drawn: drawnPage(loaded, state) }, language);
      }),
      hasFields: truth?.hasFields ?? false,
    };
    writeFileSync(keptAs(folder, set, name, state), JSON.stringify(kept));
    document.destroy();
  }
}

function truthOf(document: mupdf.PDFDocument, pages: readonly number[]) {
  const { fonts } = planRepair(mupdf, document, () => undefined);
  if (fonts.length > 0) writeTables(document, fonts, ({ after, size }) => writeTable(after, size));
  const store = new PictureStore(mupdf);
  const tags = tagSource(document);
  const parts = pages.map((page) => pagePartsOf(pageOf(document, page), store, tags));
  return {
    text: parts.flatMap(({ letters }) => letters.map((one) => one.text)).join(''),
    own: readBlocks(parts, store.pictures).pages.map((page) => page),
    hasFields: parts.some((one: PageParts) => one.hasFields),
  };
}

if (process.argv[1] === import.meta.filename && process.send !== undefined) {
  const [folder = '', set, state, part] = process.argv.slice(2);
  await read(folder, set as ScanSet, state as ScanState, Number(part));
}
