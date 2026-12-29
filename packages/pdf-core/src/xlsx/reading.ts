import type * as mupdf from 'mupdf';
import { readPages, type Letter, type PageText, type Table } from '@pdf-tools/reading';
import { drawnOnce } from '../blocks/drawn-twice.ts';
import { BlocksReading } from '../blocks/index.ts';
import { PagesSeen, seenIn } from '../docx/look.ts';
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
 * second reading. No picture is drawn for it.
 */
export class TablesReading {
  readonly #document: mupdf.PDFDocument;
  readonly #seen = new PagesSeen();
  /** For the check, by page. */
  readonly #pages: PageSeen[] = [];
  readonly #count: number;
  #reading: BlocksReading | undefined;
  #isRepaired = false;
  #tables: readonly FoundTable[] = [];
  #found: Pick<ExcelPages, 'tables' | 'unsure'> = { tables: [], unsure: [] };

  constructor(mu: typeof mupdf, open: () => mupdf.PDFDocument) {
    this.#reading = new BlocksReading(mu, open, {
      withoutPictures: true,
      change: (parts) => ({ ...parts, letters: withCommas(parts.letters) }),
      onPage: (page, parts) => {
        this.#seen.add(page, seenIn(parts));
        this.#pages.push(seenOn(parts.letters));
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
    { what, name }: ExcelWish,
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
    const { file, places, numbers, differs } = await this.#checked(sheets, name, wanted);
    say(1);
    return {
      outcome: 'done',
      file,
      sheets: places.length,
      numbers,
      ...found,
      ...this.#found,
      differs,
    };
  }

  /**
   * A number that does not stand on its page like that was read wrong, or runs over two lines. It becomes
   * text, since nobody should count with it, and its page is named all the same.
   */
  async #checked(sheets: readonly Sheet[], name: string, wanted: readonly WantedSheet[]) {
    const nothing: PageSeen = { text: '', numbers: '' };
    const seen = (page: number) => this.#pages[page] ?? nothing;
    const made = writeXlsx(sheets, name);
    const { differs, strange } = await checkXlsx(made.file, wanted, made.places, seen);
    if (strange.length === 0) return { ...made, differs };
    const texts = new Set(strange.map(({ of, row, column }) => [of, row, column].join()));
    const again = writeXlsx(
      sheets.map((sheet, of) => ({
        ...sheet,
        cells: sheet.cells.map((cell) =>
          texts.has([of, cell.row, cell.column].join()) ? { ...cell, staysText: true } : cell,
        ),
      })),
      name,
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
          ...(others.get(page) ?? { page, cells: 0, missing: 0, added: 0 }),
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

  /** Those of a page at a time. Only the digits are kept, for their size. */
  *#letters(digits: Letter[][], onProgress: OnProgress): Generator<Letter[]> {
    for (let at = 0; at < this.#count; at++) {
      const page = this.#document.loadPage(at);
      let letters: Letter[];
      try {
        letters = drawnOnce(withCommas(lettersOf(page)));
      } finally {
        page.destroy();
      }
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

/**
 * Some fonts give a low quotation mark for the comma in a number. For the reader it is no part of one, and
 * in an Arabic line it would turn 46.3 into 3.46. A file can have a space between them that stands elsewhere.
 */
function withCommas<Own extends Letter>(letters: readonly Own[]): Own[] {
  const isDigit = (step: 1 | -1, from: number) => {
    let at = from + step;
    while (letters[at]?.text.trim() === '') at += step;
    return /^\p{Nd}$/u.test(letters[at]?.text ?? '');
  };
  return letters.map((letter, at) =>
    letter.text === '\u201A' && isDigit(-1, at) && isDigit(1, at)
      ? { ...letter, text: ',' }
      : letter,
  );
}
