import { EngineError, type FormInfo } from '@pdf-tools/pdf-core';
import {
  checkIntake,
  editPages,
  keyOnCopy,
  originOf,
  turnShape,
  typeOf,
  type Adding,
  type PagePlace,
  type PageShape,
  type PagesState,
  type RefusedPages,
  type ToolErrorCode,
} from '@pdf-tools/ui';
import { pdfOfPictures } from '../pictures/operations.ts';
import type { AddedFile, AddedPages, AddingHost } from '../workspace.ts';
import { fieldOf, keyOfAdded } from './added-fields.ts';
import { blankPage } from './blank-page.ts';

/** What can be chosen. Images are turned into pages with what "images-to-pdf" begins with. */
const ACCEPTS = ['application/pdf', 'image/*'];

/** Open, and not among the pages yet. */
interface OpenFile extends Pick<AddedFile, 'key' | 'file'> {
  readonly shapes: readonly PageShape[];
  readonly form: FormInfo;
}

const NONE: Adding = { isOpening: false, refused: [], bytes: 0 };
const NO_FORM: FormInfo = { kind: 'none', fields: [] };

/**
 * Pages of other files, images and empty pages, in the file that is open (docs/tools/edit-pdf-add-pages.md).
 * Every one of them stays a file of its own in the engine until the save. An image is a page of its own file,
 * so that one that cannot be read keeps none of the others out.
 */
export class PagesFromElsewhere implements AddedPages {
  readonly #host: AddingHost;
  /** In the order of the numbers of their pages. */
  #files: readonly (AddedFile & Pick<OpenFile, 'form'>)[] = [];
  /** Of the file itself, before anything came to it. */
  #ownForm: FormInfo | undefined;
  #lastKey = 0;
  /** Tells what is wanted now from what was given up, with another file or none. */
  #run = 0;
  #asked: PromiseWithResolvers<string | undefined> | undefined;

  constructor(host: AddingHost) {
    this.#host = host;
  }

  async add(what: readonly File[] | 'blank', place: PagePlace): Promise<readonly number[]> {
    const { pages, adding = NONE } = this.#host.state();
    if (pages === undefined || adding.isOpening || adding.locked !== undefined) return [];
    const at = positionOf(pages, place);
    const run = ++this.#run;
    const isCurrent = () => run === this.#run;
    const { files, refused } = what === 'blank' ? blankAt(pages, place) : this.#taken(what);
    if (files.length === 0) {
      if (refused.length > 0) this.#tell({ isOpening: false, refused });
      return [];
    }
    this.#tell({ isOpening: true, refused: [] });
    const opened: OpenFile[] = [];
    for (const file of files) {
      const key = keyOfAdded(++this.#lastKey);
      try {
        const found = await this.#open(key, file, isCurrent);
        if (found !== undefined) opened.push(found);
      } catch (error) {
        this.#host.close(key);
        const code = codeOf(error);
        if (isCurrent() && (code === 'engine-failure' || code === 'not-loaded'))
          this.#host.giveUp();
        refused.push({ why: 'failed', name: file.name, code });
      }
      // Its documents went with the file that they were for, or are closed here.
      if (!isCurrent()) {
        for (const { key: one } of opened) this.#host.close(one);
        this.#host.close(key);
        return [];
      }
    }
    return this.#insert(opened, place, at, refused);
  }

  answer(password: string | undefined): void {
    this.#asked?.resolve(password);
    this.#asked = undefined;
  }

  sourceOf(page: number): AddedFile | undefined {
    return this.#files.find(({ first, count }) => page >= first && page < first + count);
  }

  follow(): void {
    const { pages, form } = this.#host.state();
    if (pages === undefined || (this.#files.length === 0 && pages.copies.size === 0)) return;
    this.#ownForm ??= form;
    const known = [pages, ...pages.past, ...pages.future];
    const mayComeBack = new Set(
      known.flatMap(({ items }) => items.map(({ page }) => originOf(pages, page))),
    );
    const has = ({ first, count }: AddedFile, numbers: ReadonlySet<number>) =>
      Array.from({ length: count }, (_, at) => first + at).some((page) => numbers.has(page));
    const gone = this.#files.filter((file) => !has(file, mayComeBack));
    for (const { key } of gone) this.#host.close(key);
    if (gone.length > 0) this.#files = this.#files.filter((file) => !gone.includes(file));
    this.#host.update({ form: this.#formOf(pages) });
    if (gone.length > 0) this.#tell({});
  }

  end(): void {
    this.#run++;
    this.answer(undefined);
    for (const { key } of this.#files) this.#host.close(key);
    this.#files = [];
    this.#ownForm = undefined;
    if (this.#host.state().adding !== undefined) this.#host.update({ adding: undefined });
  }

  /** What is chosen, up to the limit that merging has: for all files together. */
  #taken(files: readonly File[]) {
    const { maxBytes, state } = this.#host;
    const [open] = state().files;
    const usedBytes = (open?.file.size ?? 0) + this.#bytes();
    const { accepted, wrongType, isTooLarge } = checkIntake(files, {
      accepts: ACCEPTS,
      usedBytes,
      maxBytes,
    });
    const refused: RefusedPages[] = [];
    if (isTooLarge) refused.push({ why: 'limit', limit: maxBytes });
    if (wrongType > 0) refused.push({ why: 'type', count: wrongType });
    return { files: accepted, refused };
  }

  async #open(key: string, chosen: File, isCurrent: () => boolean): Promise<OpenFile | undefined> {
    const { engine, open } = this.#host;
    const isPicture = typeOf(chosen).startsWith('image/');
    const file = isPicture
      ? new File([(await pdfOfPictures(engine(), [chosen])).blob], chosen.name, {
          type: 'application/pdf',
        })
      : chosen;
    if (!isCurrent()) return undefined;
    let password: string | undefined;
    for (;;) {
      try {
        const id = await open(key, file, password);
        const sizes = await engine().pageSizes(id);
        const form = isPicture ? NO_FORM : await engine().formFields(id);
        if (password !== undefined && isCurrent()) {
          this.#tell({ isOpening: true, locked: undefined });
        }
        return { key, file, form, shapes: sizes.map(([width, height]) => ({ width, height })) };
      } catch (error) {
        if (codeOf(error) !== 'encrypted-needs-password' || !isCurrent()) throw error;
        const locked = (isWrong: boolean, isChecking: boolean) =>
          ({ name: chosen.name, state: { type: 'locked', isWrong, isChecking } }) as const;
        this.#tell({ isOpening: false, locked: locked(password !== undefined, false) });
        this.#asked = Promise.withResolvers();
        password = await this.#asked.promise;
        if (!isCurrent()) return undefined;
        if (password === undefined) {
          this.#tell({ isOpening: true, locked: undefined });
          return undefined;
        }
        this.#tell({ isOpening: true, locked: locked(false, true) });
      }
    }
  }

  /** All of them in one step, for one undo. */
  #insert(
    opened: readonly OpenFile[],
    place: PagePlace,
    before: number,
    refused: readonly RefusedPages[],
  ): readonly number[] {
    const { pages, form } = this.#host.state();
    if (pages === undefined) return [];
    if (opened.length === 0) {
      this.#tell({ isOpening: false, locked: undefined, refused });
      return [];
    }
    this.#ownForm ??= form;
    const shapes = opened.flatMap((file) => file.shapes);
    // Somebody may have gone on with the pages while a file was opened.
    const at = pages.items.some(({ page }) => page === place.page)
      ? positionOf(pages, place)
      : before;
    let first = pages.shapes.length;
    const added = opened.map(({ key, file, form: own, shapes: { length: count } }) => {
      const one = { key, file, form: own, first, count, hasFields: own.kind === 'fields' };
      first += count;
      return one;
    });
    this.#files = [...this.#files, ...added];
    const { state: after } = editPages(pages, { type: 'insert', at, shapes });
    this.#host.update({ pages: after });
    this.follow();
    this.#tell({ isOpening: false, locked: undefined, refused });
    return shapes.map((_, index) => pages.shapes.length + index);
  }

  /** The fields of the file, and those of the files whose pages are in it now, and of copies of pages. */
  #formOf(pages: PagesState): FormInfo | undefined {
    if (this.#ownForm === undefined) return undefined;
    const added = this.#files.flatMap((file) =>
      file.form.fields.map((field) => fieldOf(file, field)),
    );
    const numbers = new Set(pages.items.map(({ page }) => page));
    const more = added.filter(({ page }) => numbers.has(page));
    const byPage = Map.groupBy([...this.#ownForm.fields, ...added], ({ page }) => page);
    const copied = [...pages.copies].flatMap(([copy, page]) =>
      numbers.has(copy)
        ? (byPage.get(page) ?? []).map((field) => ({
            ...field,
            ...{ page: copy, key: keyOnCopy(copy, field.key) },
          }))
        : [],
    );
    return more.length + copied.length === 0
      ? this.#ownForm
      : { kind: 'fields', fields: [...this.#ownForm.fields, ...more, ...copied] };
  }

  #bytes = () => this.#files.reduce((sum, { file }) => sum + file.size, 0);

  #tell(change: Partial<Adding>): void {
    const { adding = NONE } = this.#host.state();
    this.#host.update({ adding: { ...adding, ...change, bytes: this.#bytes() } });
  }
}

/** Where pages beside this one begin, from 0. At the end if it is gone. */
function positionOf({ items }: PagesState, { page, side }: PagePlace): number {
  const at = items.findIndex((item) => item.page === page);
  if (at < 0) return items.length;
  return side === 'before' ? at : at + 1;
}

/** As large as the page beside it, the way that one is turned now. */
function blankAt({ items, shapes }: PagesState, { page }: PagePlace) {
  const { width, height } = shapes[page] ?? { width: 595, height: 842 };
  const rotation = items.find((item) => item.page === page)?.rotation ?? 0;
  const refused: RefusedPages[] = [];
  return { files: [blankPage(turnShape({ width, height }, rotation))], refused };
}

const codeOf = (error: unknown): ToolErrorCode =>
  error instanceof EngineError ? error.code : 'engine-failure';
