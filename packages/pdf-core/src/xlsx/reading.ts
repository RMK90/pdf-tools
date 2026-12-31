import type * as mupdf from 'mupdf';
import {
  partsOfRecognised,
  readPages,
  recognisedProblems,
  withDots,
  type Letter,
  type PageParts,
  type PageText,
  type RecognisedPage,
  type ScannedTables,
  type Table,
} from '@pdf-tools/reading';
import { drawnOnce } from '../text/drawn-twice.ts';
import { BlocksReading } from '../blocks/index.ts';
import { PagesSeen, seenIn } from '../docx/look.ts';
import { piecesOn } from '../docx/read/tables.ts';
import type { OnProgress } from '../engine.ts';
import { lettersOf } from '../text/letters.ts';
import { checkXlsx, seenOn, type PageSeen, type WantedSheet } from './read/check.ts';
import type { ExcelFile, ExcelLook, ExcelPages, ExcelWish } from './report.ts';
import { isWorthASheet, sheetOfLines, sheetOfTable, type Sheet } from './write/sheet.ts';
import { writeXlsx } from './write/write.ts';

/** Reading the pages takes about this share of the work, and the repair of Arabic this share of that. */
const READING = 0.85;
const REPAIR = 0.3;

interface FoundTable extends WantedSheet {
  readonly table: Table;
}

/**
 * The tables of one document. What is read to show where they are is kept, and so the file needs no
 * second reading. No picture is drawn for it. A page that was read from its picture comes with that text
 * (docs/tools/scan-to-excel.md).
 */
export class TablesReading {
  readonly #document: mupdf.PDFDocument;
  readonly #seen = new PagesSeen();
  /** For the check, by page. */
  readonly #pages: PageSeen[] = [];
  readonly #count: number;
  /** What was read from the picture of a page stands for all that is on it. */
  readonly #recognised: ReadonlyMap<number, PageParts>;
  #reading: BlocksReading | undefined;
  #isRepaired = false;
  #tables: readonly FoundTable[] = [];
  #found: Pick<ExcelPages, 'tables' | 'unsure'> = { tables: [], unsure: [] };

  constructor(
    mu: typeof mupdf,
    open: () => mupdf.PDFDocument,
    recognised: readonly RecognisedPage[] = [],
    tables?: ScannedTables,
  ) {
    if (recognisedProblems({ languages: ['und'], pages: recognised }).length > 0)
      throw new Error('Not as the contract says');
    // Where nothing was read, the page stays a picture.
    const read = withDots(recognised).filter(({ lines }) => lines.length > 0);
    this.#recognised = partsOfRecognised(read, tables);
    this.#reading = new BlocksReading(mu, open, {
      withoutPictures: true,
      recognised: this.#recognised,
      onPage: (page, parts) => {
        this.#seen.add(page, seenIn(parts));
        this.#pages.push({ ...seenOn(parts.letters), pieces: piecesOn(parts) });
      },
    });
    this.#document = this.#reading.document;
    this.#count = this.#reading.count;
  }

  /** Reads on for about so many milliseconds. The first time it repairs Arabic, which can take longer. */
  look(time: number, onProgress: OnProgress = () => undefined): ExcelLook {
    const end = performance.now() + time;
    this.#repair(onProgress);
    while (this.#step() && performance.now() < end);
    return {
      ...this.#seen.found,
      ...this.#found,
      readable: this.#seen.readable,
      looked: this.#pages.length,
      isDone: this.#reading === undefined,
    };
  }

  /** The file, opened again and held against the tables and the pages before it is handed over. */
  async write(
    { what, name, together }: ExcelWish,
    onProgress: OnProgress = () => undefined,
  ): Promise<ExcelFile> {
    const say = inPercents(onProgress);
    const reading = what === 'rows' ? READING / 2 : READING;
    this.#repair((share) => {
      say(share * REPAIR * reading);
    });
    while (this.#step())
      say((REPAIR + (this.#pages.length / this.#count) * (1 - REPAIR)) * reading);
    const { readable, found } = this.#seen;
    if (readable === 0)
      return { outcome: 'nothing', why: found.scans.length > 0 ? 'pictures' : 'empty' };
    if (what === 'tables' && this.#tables.length === 0)
      return { outcome: 'nothing', why: 'tables' };
    const wanted: readonly WantedSheet[] =
      what === 'tables'
        ? this.#tables
        : this.#pages.flatMap(({ text }, page) => (text.trim() === '' ? [] : [{ page }]));
    const sheets =
      what === 'tables'
        ? this.#tables.map(({ page, table }) => sheetOfTable(page, table))
        : this.#rows((share) => {
            say(reading + share * reading);
          });
    const { file, places, numbers, byFile, differs } = await this.#checked(
      (own) => writeXlsx(own, name, undefined, what === 'tables' ? together : undefined),
      sheets,
      wanted,
    );
    say(1);
    return {
      outcome: 'done',
      file,
      sheets: new Set(places.map(({ sheet }) => sheet)).size,
      ...{ numbers, byFile },
      ...found,
      ...this.#found,
      differs,
    };
  }

  /**
   * A number that does not stand on its page like that was read wrong, or runs over two lines. It becomes
   * text, since nobody should count with it, and its page is named all the same.
   */
  async #checked(
    write: (sheets: readonly Sheet[]) => ReturnType<typeof writeXlsx>,
    sheets: readonly Sheet[],
    wanted: readonly WantedSheet[],
  ) {
    const nothing: PageSeen = { text: '', numbers: '' };
    const seen = (page: number) => this.#pages[page] ?? nothing;
    const made = write(sheets);
    const { differs, strange } = await checkXlsx(made.file, wanted, made.places, seen);
    if (strange.length === 0) return { ...made, differs };
    const texts = new Set(strange.map(({ of, row, column }) => [of, row, column].join()));
    const again = write(
      sheets.map((sheet, of) => ({
        ...sheet,
        cells: sheet.cells.map((cell) =>
          texts.has([of, cell.row, cell.column].join()) ? { ...cell, staysText: true } : cell,
        ),
      })),
    );
    const last = await checkXlsx(again.file, wanted, again.places, seen);
    const counts = new Map(differs.map(({ page, numbers }) => [page, numbers]));
    const others = new Map(last.differs.map((own) => [own.page, own]));
    const all = new Set([...counts.keys(), ...others.keys()]);
    return {
      ...again,
      differs: [...all]
        .sort((a, b) => a - b)
        .map((page) => ({
          ...(others.get(page) ?? { page, cells: 0, missing: 0, added: 0, tables: 0 }),
          numbers: counts.get(page) ?? 0,
        })),
    };
  }

  close(): void {
    this.#document.destroy();
  }

  #repair(onProgress: OnProgress): void {
    if (this.#isRepaired) return;
    this.#reading?.repair(onProgress);
    this.#isRepaired = true;
  }

  /** The next page. False once all are read. */
  #step(): boolean {
    const reading = this.#reading;
    if (reading === undefined) return false;
    if (reading.next < reading.count) {
      reading.step();
      this.#find(reading.read);
      return true;
    }
    const { pages } = reading.end();
    this.#tables = pages.flatMap(({ page, sections }) =>
      sections
        .flatMap(({ blocks }) => blocks)
        .flatMap((block) =>
          block.kind === 'table' && isWorthASheet(block) ? [{ page, table: block }] : [],
        ),
    );
    this.#find(pages);
    // Everything but the tables can leave the memory.
    this.#reading = undefined;
    return false;
  }

  #find(pages: BlocksReading['read']): void {
    const [tables, unsure] = [[...this.#found.tables], [...this.#found.unsure]];
    for (const { notes, sections } of pages.slice(this.#looked)) {
      const page = this.#looked++;
      const hasTable = sections.some(({ blocks }) =>
        blocks.some((block) => block.kind === 'table' && isWorthASheet(block)),
      );
      if (hasTable) tables.push(page);
      if (notes.includes('table-as-text')) unsure.push(page);
    }
    this.#found = { tables, unsure };
  }
  /** How many pages were searched for tables. The last ones wait for those after them. */
  #looked = 0;

  #rows(onProgress: OnProgress): Sheet[] {
    const digits: Letter[][] = [];
    const texts: PageText[] = readPages(this.#letters(digits, onProgress));
    return texts.flatMap((text, page) =>
      text.lines.length === 0 ? [] : [sheetOfLines(page, text, digits[page] ?? [])],
    );
  }

  #lettersOn(at: number): Letter[] {
    const page = this.#document.loadPage(at);
    try {
      return drawnOnce(lettersOf(page));
    } finally {
      page.destroy();
    }
  }

  /** Those of a page at a time. Only the digits are kept, for their size. */
  *#letters(digits: Letter[][], onProgress: OnProgress): Generator<Letter[]> {
    for (let at = 0; at < this.#count; at++) {
      const read = this.#recognised.get(at);
      const letters = read === undefined ? this.#lettersOn(at) : [...read.letters];
      digits.push(letters.filter(({ text }) => /\p{Nd}/u.test(text)));
      yield letters;
      onProgress((at + 1) / this.#count);
    }
  }
}

/** One for each percent: every message costs time. */
function inPercents(onProgress: OnProgress): OnProgress {
  let said = 0;
  return (share) => {
    const percent = Math.floor(share * 100);
    if (percent > said) onProgress((said = percent) / 100);
  };
}
