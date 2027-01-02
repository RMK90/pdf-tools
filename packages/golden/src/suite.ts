import type {
  Comparison,
  DocumentBlocks,
  ShareBox,
  CompressSettings,
  Forbidden,
  DocumentId,
  MergeOptions,
  PagePick,
  PictureFormat,
  PictureLayout,
  PicturePixels,
  RenderedPage,
  SaveOptions,
  SizeSettings,
  DocumentProperties,
  PageCrop,
  PageTurn,
  FileMarkChange,
  FileMarkKind,
  FileMarkOnPage,
  FileText,
  FlattenSettings,
  FontSet,
  LineFontSet,
  FormInfo,
  FormValues,
  RemoteContent,
  RepairedFile,
  SizedParts,
  PageAnnotation,
  StampPlace,
  RedactColour,
  Redacted,
  RedactMark,
  CleanCopy,
  Finding,
  Inspected,
  InspectedPages,
  ArabicReport,
  RepairedArabic,
  RecognisedText,
  TextLayer,
  TextState,
  LineChange,
  LineTry,
  LooksAtLines,
  DrawnCopy,
  PromisedPage,
  TextLines,
  Thing,
  ExcelFile,
  ExcelWish,
  OutlineEntry,
  PageToRead,
  WordFile,
} from '@pdf-tools/pdf-core';
import { linesOfBlocks } from './block-lines.ts';
import { snapshotPdf, type PdfSnapshot } from './snapshot.ts';
import { linesOfExcel } from './excel-lines.ts';
import { linesOfReader } from './reader-lines.ts';
import { linesOfWord } from './word-lines.ts';

/** What the suite needs from an engine. Fits the one in a worker and one that is called directly. */
export interface SuiteEngine {
  readonly open: (file: Blob, password?: string) => Promise<DocumentId>;
  readonly openLike: (file: Blob, like: DocumentId) => Promise<DocumentId>;
  readonly openDamaged: (file: Blob, password?: string) => Promise<DocumentId>;
  readonly repair: (id: DocumentId) => RepairedFile | Promise<RepairedFile>;
  readonly compare: (before: DocumentId, after: DocumentId) => Comparison | Promise<Comparison>;
  readonly redact: (
    id: DocumentId,
    marks: readonly RedactMark[],
    settings: { readonly colour: RedactColour },
  ) => Redacted | Promise<Redacted>;
  readonly pageCount: (id: DocumentId) => number | Promise<number>;
  readonly inspectFile: (id: DocumentId) => Inspected | Promise<Inspected>;
  readonly inspectPages: (
    id: DocumentId,
    from: number,
    time: number,
  ) => InspectedPages | Promise<InspectedPages>;
  readonly arabicReport: (id: DocumentId) => ArabicReport | Promise<ArabicReport>;
  readonly repairArabic: (id: DocumentId) => RepairedArabic | Promise<RepairedArabic>;
  readonly textOnPages: (id: DocumentId) => readonly TextState[] | Promise<readonly TextState[]>;
  readonly addTextLayer: (
    id: DocumentId,
    recognised: RecognisedText,
  ) => TextLayer | Promise<TextLayer>;
  readonly documentBlocks: (
    id: DocumentId,
    keepsLayout?: boolean,
  ) => DocumentBlocks | Promise<DocumentBlocks>;
  readonly toWord: (id: DocumentId, recognised?: RecognisedText['pages']) => Promise<WordFile>;
  readonly toWordWithLayout: (id: DocumentId) => Promise<WordFile>;
  readonly toExcel: (id: DocumentId, wish: ExcelWish) => Promise<ExcelFile>;
  readonly cleanCopy: (id: DocumentId, choices: readonly Thing[]) => CleanCopy | Promise<CleanCopy>;
  readonly merge: (
    ids: readonly DocumentId[],
    options?: MergeOptions,
  ) => DocumentId | Promise<DocumentId>;
  readonly assemble: (
    pages: readonly PagePick[],
    options?: MergeOptions,
  ) => DocumentId | Promise<DocumentId>;
  readonly assembleEach: (
    id: DocumentId,
    groups: readonly (readonly number[])[],
  ) => readonly Blob[] | Promise<readonly Blob[]>;
  readonly partsBySize: (id: DocumentId, maxBytes: number) => SizedParts | Promise<SizedParts>;
  readonly readText: (id: DocumentId) => FileText | Promise<FileText>;
  readonly pageToRead: (id: DocumentId, index: number) => PageToRead | Promise<PageToRead>;
  readonly outline: (id: DocumentId) => readonly OutlineEntry[] | Promise<readonly OutlineEntry[]>;
  readonly save: (id: DocumentId, options?: SaveOptions) => Blob | Promise<Blob>;
  readonly compress: (
    id: DocumentId,
    settings: CompressSettings,
  ) => { readonly file: Blob } | Promise<{ readonly file: Blob }>;
  readonly compressToSize: (
    id: DocumentId,
    settings: SizeSettings,
  ) => { readonly file: Blob } | Promise<{ readonly file: Blob }>;
  readonly renderPage: (
    id: DocumentId,
    index: number,
    scale: number,
  ) => RenderedPage | Promise<RenderedPage>;
  readonly protect: (
    id: DocumentId,
    lock: { readonly password: string; readonly forbid: Forbidden },
  ) => Blob | Promise<Blob>;
  readonly unlock: (id: DocumentId) => { readonly file: Blob } | Promise<{ readonly file: Blob }>;
  readonly newDocument: () => DocumentId | Promise<DocumentId>;
  readonly addPicture: (
    id: DocumentId,
    picture: Blob | PicturePixels,
    layout: PictureLayout,
  ) => unknown;
  readonly renderPicture: (
    id: DocumentId,
    index: number,
    format: PictureFormat,
  ) => Blob | Promise<Blob>;
  readonly useFonts: (files: FontSet<Blob>) => unknown;
  readonly useLineFonts: (files: LineFontSet<Blob>) => unknown;
  readonly stamp: (
    id: DocumentId,
    contents: readonly RemoteContent[],
    places: readonly StampPlace[],
  ) => DocumentId | Promise<DocumentId>;
  readonly annotate: (
    id: DocumentId,
    contents: readonly RemoteContent[],
    annotations: readonly PageAnnotation[],
  ) => DocumentId | Promise<DocumentId>;
  readonly marksOn: (
    id: DocumentId,
    page: number,
  ) => readonly FileMarkOnPage[] | Promise<readonly FileMarkOnPage[]>;
  readonly changeMarks: (
    id: DocumentId,
    changes: readonly FileMarkChange[],
  ) => DocumentId | Promise<DocumentId>;
  readonly formFields: (id: DocumentId) => FormInfo | Promise<FormInfo>;
  readonly fillForm: (
    id: DocumentId,
    values: FormValues,
    options: { readonly flatten: boolean },
  ) => DocumentId | Promise<DocumentId>;
  readonly flatten: (id: DocumentId, settings: FlattenSettings) => DocumentId | Promise<DocumentId>;
  readonly textLines: (id: DocumentId, page: number) => TextLines | Promise<TextLines>;
  readonly tryLine: (
    id: DocumentId,
    change: LineChange,
    others: readonly LineChange[],
  ) => LineTry | Promise<LineTry>;
  readonly changeLines: (
    id: DocumentId,
    changes: readonly LineChange[],
  ) => DocumentId | Promise<DocumentId>;
  readonly lookAtLines: (
    id: DocumentId,
    finished: Blob,
    pages: readonly PromisedPage[],
    drawn?: DrawnCopy,
  ) => LooksAtLines | Promise<LooksAtLines>;
  readonly openWithCopies: (
    id: DocumentId,
    pages: readonly number[],
  ) => DocumentId | Promise<DocumentId>;
  readonly crop: (id: DocumentId, crops: readonly PageCrop[]) => DocumentId | Promise<DocumentId>;
  readonly turn: (id: DocumentId, turns: readonly PageTurn[]) => DocumentId | Promise<DocumentId>;
  readonly setProperties: (
    id: DocumentId,
    properties: DocumentProperties | 'remove',
  ) => DocumentId | Promise<DocumentId>;
  readonly closeAll: () => unknown;
}

export interface SuiteInput {
  readonly bytes: Uint8Array<ArrayBuffer>;
  readonly password?: string | undefined;
}

/** A page for "assemble": page "page" of input "input", both counted from 0. */
export interface PlannedPage {
  readonly input: number;
  readonly page: number;
  readonly rotation?: number;
}

export type Operation =
  | { readonly type: 'save' }
  | { readonly type: 'merge'; readonly options?: MergeOptions }
  | { readonly type: 'assemble'; readonly pages: readonly PlannedPage[] }
  /** These pages once more, after all others, each with its own fields and marks. */
  | { readonly type: 'copy-pages'; readonly pages: readonly number[] }
  /** Every group of pages as a file of its own. The one at "part" is looked at. */
  | {
      readonly type: 'parts';
      readonly groups: readonly (readonly number[])[];
      readonly part: number;
    }
  /** The parts for files of at most this size. The one at "part" is looked at. */
  | { readonly type: 'parts-by-size'; readonly maxBytes: number; readonly part: number }
  | { readonly type: 'compress'; readonly settings: CompressSettings }
  | { readonly type: 'compress-to-size'; readonly settings: SizeSettings }
  | { readonly type: 'protect'; readonly password: string; readonly forbid: Forbidden }
  | { readonly type: 'unlock' }
  /** Makes no file. The input is looked at, with its text as it was read. */
  | { readonly type: 'read-text' }
  /** Makes no file. The input is looked at, with what the editor shows of it to read. */
  | { readonly type: 'reader' }
  /** Makes no file. The first input is looked at, with what is different in the second. */
  | { readonly type: 'compare' }
  /** Marks in shares of the page, as the tool gives them. */
  | { readonly type: 'redact'; readonly marks: readonly RedactMark[] }
  /** What the file holds that its pages do not show, and a copy without some of it. */
  | { readonly type: 'inspect'; readonly choices: readonly Thing[] }
  /** What the tables of the fonts lack. Without anything to repair the input is looked at. */
  | { readonly type: 'repair-arabic' }
  /** The result is read again, as "pdf-to-text" does. */
  | { readonly type: 'text-layer'; readonly recognised: RecognisedText }
  /** Makes no file. The input is looked at, with the blocks that its pages have, and how they look. */
  | { readonly type: 'blocks'; readonly keepsLayout?: boolean }
  /** Makes a Word file, whose text is read again. The input is looked at. Some pages can have been read. */
  | {
      readonly type: 'word';
      readonly recognised?: RecognisedText['pages'];
      readonly keepsLayout?: boolean;
    }
  /** Makes an Excel file of the tables or of all lines, whose cells are read again. */
  | ({ readonly type: 'excel' } & Pick<ExcelWish, 'what' | 'together'>)
  /** The input may be too damaged for "open". */
  | { readonly type: 'repair' }
  | {
      readonly type: 'stamp';
      readonly contents: readonly Exclude<RemoteContent, { type: 'picture' }>[];
      readonly places: readonly StampPlace[];
    }
  | {
      readonly type: 'annotate';
      readonly contents: readonly Exclude<RemoteContent, { type: 'picture' }>[];
      readonly annotations: readonly PageAnnotation[];
    }
  /** The first mark of a kind on its page. */
  | {
      readonly type: 'change-marks';
      readonly changes: readonly (Omit<FileMarkChange, 'id'> & { readonly kind: FileMarkKind })[];
    }
  /** Values by the name of the field. */
  | { readonly type: 'fill-form'; readonly values: FormValues; readonly flatten: boolean }
  | { readonly type: 'flatten'; readonly settings: FlattenSettings }
  /** Lines that say "from" get other words. */
  | {
      readonly type: 'change-lines';
      readonly changes: readonly {
        readonly page: number;
        readonly from: string;
        readonly to: string;
        /** In a font of ours, since its own lacks a letter. */
        readonly inOurs?: boolean;
      }[];
    }
  | { readonly type: 'crop'; readonly crops: readonly PageCrop[] }
  | { readonly type: 'turn'; readonly turns: readonly PageTurn[] }
  | { readonly type: 'set-properties'; readonly properties: DocumentProperties | 'remove' }
  /** The inputs are pictures. */
  | { readonly type: 'pictures'; readonly layout: PictureLayout }
  /** The first page as a picture, on a page of its own so that it can be looked at. */
  | { readonly type: 'page-picture'; readonly format: PictureFormat };

export interface CaseResult {
  readonly snapshot: PdfSnapshot;
  /** The first page of the result at 72 dots per inch. */
  readonly picture: RenderedPage;
}

/** Runs one operation the way a tool does, then looks at the file that came out. */
export async function runOperation(
  engine: SuiteEngine,
  operation: Operation,
  inputs: readonly SuiteInput[],
  fonts: () => Promise<FontSet<Blob>>,
): Promise<CaseResult> {
  const isInOurs =
    operation.type === 'change-lines' && operation.changes.some(({ inOurs }) => inOurs === true);
  if (isInOurs || ['stamp', 'annotate', 'fill-form', 'flatten'].includes(operation.type)) {
    await engine.useFonts(await fonts());
  }
  if (operation.type === 'pictures')
    return finish(engine, await fromPictures(engine, operation.layout, inputs));
  if (operation.type === 'repair') {
    const [input] = inputs;
    if (input === undefined) throw new Error('A case needs at least one file');
    const damaged = await engine.openDamaged(new Blob([input.bytes]), input.password);
    const repaired = await engine.repair(damaged);
    if (!('file' in repaired)) throw new Error(`Not repaired: ${repaired.outcome}`);
    return finish(engine, repaired.file, input.password);
  }
  const ids: DocumentId[] = [];
  for (const { bytes, password } of inputs)
    ids.push(await engine.open(new Blob([bytes]), password));
  const [first] = ids;
  if (first === undefined) throw new Error('A case needs at least one file');

  if (operation.type === 'read-text') {
    const { pages } = await engine.readText(first);
    const [input] = inputs;
    const file = new Blob([input?.bytes ?? new Uint8Array()]);
    const { snapshot, picture } = await finish(engine, file, input?.password);
    return { snapshot: { ...snapshot, read: pages }, picture };
  }
  if (operation.type === 'reader') {
    const count = await engine.pageCount(first);
    const pages: PageToRead[] = [];
    for (let at = 0; at < count; at++) pages.push(await engine.pageToRead(first, at));
    const reader = linesOfReader(pages, await engine.outline(first));
    const [input] = inputs;
    const file = new Blob([input?.bytes ?? new Uint8Array()]);
    const { snapshot, picture } = await finish(engine, file, input?.password);
    return { snapshot: { ...snapshot, reader }, picture };
  }
  if (operation.type === 'compare') {
    const [, second] = ids;
    if (second === undefined) throw new Error('Comparing needs two files');
    const compared = linesOf(await engine.compare(first, second));
    const [input] = inputs;
    const file = new Blob([input?.bytes ?? new Uint8Array()]);
    const { snapshot, picture } = await finish(engine, file, input?.password);
    return { snapshot: { ...snapshot, compared }, picture };
  }
  if (operation.type === 'redact') {
    const redacted = await engine.redact(first, operation.marks, { colour: 'black' });
    if (redacted.outcome !== 'done') throw new Error(`Refused: ${redacted.reason}`);
    return finish(engine, redacted.file, inputs[0]?.password);
  }
  if (operation.type === 'inspect') {
    const findings = [...(await engine.inspectFile(first)).findings];
    const count = await engine.pageCount(first);
    for (let at = 0; at < count;) {
      const { findings: more, next } = await engine.inspectPages(first, at, 1000);
      findings.push(...more);
      at = next;
    }
    const copy = await engine.cleanCopy(first, operation.choices);
    if (copy.outcome !== 'done') throw new Error(`Refused: ${copy.reason}`);
    const { snapshot, picture } = await finish(engine, copy.file, inputs[0]?.password);
    const removed = Object.entries(copy.removed).map(
      ([thing, count]) => `removed | ${thing} | ${String(count)}`,
    );
    return { snapshot: { ...snapshot, found: [...findings.map(lineOf), ...removed] }, picture };
  }
  if (operation.type === 'repair-arabic') {
    const report = await engine.arabicReport(first);
    const result = await engine.repairArabic(first);
    if (result.outcome === 'refused') throw new Error(`Refused: ${result.reason}`);
    const [input] = inputs;
    const file =
      result.outcome === 'done' ? result.file : new Blob([input?.bytes ?? new Uint8Array()]);
    const { snapshot, picture } = await finish(engine, file, input?.password);
    const { letters, repairs, fonts, unreadable, examples } = report;
    const repaired = [
      `${result.outcome} | ${String(repairs)} of ${String(letters)} letters in ${String(fonts)} fonts`,
      `unreadable | ${String(unreadable)}`,
      `own bytes kept | ${(await beginsWith(file, input?.bytes)) ? 'yes' : 'no'}`,
      ...examples.map(({ before, after }) => `"${before}" > "${after}"`),
    ];
    return { snapshot: { ...snapshot, repaired }, picture };
  }
  if (operation.type === 'text-layer') {
    const states = await engine.textOnPages(first);
    const result = await engine.addTextLayer(first, operation.recognised);
    if (result.outcome !== 'done') throw new Error(`No layer: ${JSON.stringify(result)}`);
    const password = inputs[0]?.password;
    const { pages: read } = await engine.readText(await engine.open(result.file, password));
    const { snapshot, picture } = await finish(engine, result.file, password);
    const { pages, hadText, hadLayer, withoutWords } = result;
    const layered = Object.entries({ states, pages, hadText, hadLayer, withoutWords }).map(
      ([what, of]) => `${what} | ${of.join(' ')}`,
    );
    return { snapshot: { ...snapshot, read, layered }, picture };
  }
  if (operation.type === 'word') {
    const word = await linesOfWord(
      await (operation.keepsLayout === true
        ? engine.toWordWithLayout(first)
        : engine.toWord(first, operation.recognised)),
    );
    const [input] = inputs;
    const file = new Blob([input?.bytes ?? new Uint8Array()]);
    const { snapshot, picture } = await finish(engine, file, input?.password);
    return { snapshot: { ...snapshot, word }, picture };
  }
  if (operation.type === 'excel') {
    const { what, together } = operation;
    const wish = { what, name: 'Page {page}', together };
    const excel = await linesOfExcel(await engine.toExcel(first, wish));
    const [input] = inputs;
    const file = new Blob([input?.bytes ?? new Uint8Array()]);
    const { snapshot, picture } = await finish(engine, file, input?.password);
    return { snapshot: { ...snapshot, excel }, picture };
  }
  if (operation.type === 'blocks') {
    const blocks = linesOfBlocks(await engine.documentBlocks(first, operation.keepsLayout));
    const [input] = inputs;
    const file = new Blob([input?.bytes ?? new Uint8Array()]);
    const { snapshot, picture } = await finish(engine, file, input?.password);
    return { snapshot: { ...snapshot, blocks }, picture };
  }
  // Looked at as they are: saving them again would change their protection.
  if (operation.type === 'protect')
    return finish(engine, await engine.protect(first, operation), operation.password);
  if (operation.type === 'unlock') return finish(engine, (await engine.unlock(first)).file);
  if (operation.type === 'parts' || operation.type === 'parts-by-size') {
    const groups =
      operation.type === 'parts'
        ? operation.groups
        : (await engine.partsBySize(first, operation.maxBytes)).parts;
    const part = (await engine.assembleEach(first, groups))[operation.part];
    if (part === undefined) throw new Error('The case names a part that does not exist');
    return finish(engine, part, inputs[0]?.password);
  }

  const result = await resultOf(engine, operation, ids, first, inputs[0]?.password);
  // As the tools save: the pages of one file follow the password rule (D-043); merge does not.
  const isOneFile =
    [
      'stamp',
      'annotate',
      'change-marks',
      'fill-form',
      'flatten',
      'crop',
      'turn',
      'set-properties',
      'change-lines',
      'copy-pages',
    ].includes(operation.type) ||
    (operation.type === 'assemble' && inputs.length === 1);
  const saved = await engine.save(result, isOneFile ? { protectLike: first } : undefined);
  const reopened = await engine.open(saved, inputs[0]?.password);
  const picture = await engine.renderPage(reopened, 0, 1);
  await engine.closeAll();

  const bytes = new Uint8Array(await saved.arrayBuffer());
  // Only the pages of one file, or a saved or compressed file, need the password again.
  const keepsPassword =
    isOneFile || ['save', 'compress', 'compress-to-size'].includes(operation.type);
  const password = keepsPassword ? inputs[0]?.password : undefined;
  return { snapshot: snapshotPdf(bytes, password), picture };
}

const percent = ({ x, y, width, height }: ShareBox) =>
  [x, y, width, height].map((share) => Math.round(share * 100)).join(' ');

/** What was found, with its places in percent of the page. */
const lineOf = ({ thing, name, text, count, page, boxes = [] }: Finding) =>
  [thing, name, `"${text}"`, count, page, boxes.map(percent).join(', ')]
    .filter((part) => part !== undefined && part !== '')
    .join(' | ');

/** One line for each difference, with its places in percent of the page. */
function linesOf({ pairs }: Comparison): string[] {
  return pairs.flatMap(({ pages, differences }) =>
    differences.map(({ kind, before, after, boxes }) =>
      [
        pages.map((page) => page ?? 'none').join(' > '),
        kind,
        `"${before}" > "${after}"`,
        boxes.map((side) => side.map(percent).join(', ')).join(' > '),
      ].join(' | '),
    ),
  );
}

async function fromPictures(
  engine: SuiteEngine,
  layout: PictureLayout,
  pictures: readonly SuiteInput[],
): Promise<Blob> {
  const id = await engine.newDocument();
  for (const { bytes } of pictures) await engine.addPicture(id, new Blob([bytes]), layout);
  return engine.save(id, { pack: true });
}

async function finish(engine: SuiteEngine, saved: Blob, password?: string): Promise<CaseResult> {
  const picture = await engine.renderPage(await engine.open(saved, password), 0, 1);
  await engine.closeAll();
  return { snapshot: snapshotPdf(new Uint8Array(await saved.arrayBuffer()), password), picture };
}

async function resultOf(
  engine: SuiteEngine,
  operation: Exclude<
    Operation,
    {
      type:
        | 'pictures'
        | 'protect'
        | 'unlock'
        | 'repair'
        | 'read-text'
        | 'reader'
        | 'compare'
        | 'redact'
        | 'inspect'
        | 'repair-arabic'
        | 'text-layer'
        | 'blocks'
        | 'word'
        | 'excel'
        | 'parts'
        | 'parts-by-size';
    }
  >,
  ids: readonly DocumentId[],
  first: DocumentId,
  password: string | undefined,
): Promise<DocumentId> {
  switch (operation.type) {
    case 'save':
      return first;
    case 'merge':
      return engine.merge(ids, operation.options);
    case 'assemble':
      return engine.assemble(
        operation.pages.map(({ input, page, rotation }) => ({
          document: ids[input] ?? first,
          page,
          ...(rotation === undefined ? {} : { rotation }),
        })),
      );
    case 'copy-pages':
      return engine.openWithCopies(first, operation.pages);
    case 'stamp':
      return engine.stamp(first, operation.contents, operation.places);
    case 'annotate':
      return engine.annotate(first, operation.contents, operation.annotations);
    case 'change-marks': {
      const changes: FileMarkChange[] = [];
      for (const { kind, ...change } of operation.changes) {
        const marks = await engine.marksOn(first, change.page);
        const mark = marks.find((one) => one.kind === kind);
        if (mark === undefined) throw new Error(`No mark ${kind}`);
        changes.push({ ...change, id: mark.id });
      }
      return engine.changeMarks(first, changes);
    }
    case 'fill-form': {
      const { fields } = await engine.formFields(first);
      const byKey = fields.flatMap(({ key, name }) => {
        const value = operation.values[name];
        return value === undefined ? [] : [[key, value] as const];
      });
      return engine.fillForm(first, Object.fromEntries(byKey), operation);
    }
    case 'flatten':
      return engine.flatten(first, operation.settings);
    case 'change-lines': {
      const changes: LineChange[] = [];
      for (const { page, from, to, inOurs = false } of operation.changes) {
        const found = (await engine.textLines(first, page)).lines.find(({ text }) => text === from);
        if (found === undefined) throw new Error('The case names a line that is not there');
        const change = { page, line: found.line, text: to };
        const answer = inOurs ? await engine.tryLine(first, change, []) : undefined;
        const fonts = answer?.outcome === 'fits' ? answer.ours?.fonts : undefined;
        changes.push({ ...change, ...(fonts && { inOurs: fonts }) });
      }
      const changed = await engine.changeLines(first, changes);
      const finished = await engine.save(changed, { protectLike: first });
      const pages = Array.from(
        Map.groupBy(changes, ({ page }) => page),
        ([page, own]) => ({ page, from: page, changes: own }),
      );
      const { isAsPromised } = await engine.lookAtLines(first, finished, pages);
      if (!isAsPromised) throw new Error('The finished file does not hold the new lines');
      return changed;
    }
    case 'crop':
      return engine.crop(first, operation.crops);
    case 'turn':
      return engine.turn(first, operation.turns);
    case 'set-properties':
      return engine.setProperties(first, operation.properties);
    case 'page-picture': {
      const picture = await engine.renderPicture(first, 0, operation.format);
      const layout = { page: 'image', orientation: 'auto', margin: 'none' } as const;
      const bytes = new Uint8Array(await picture.arrayBuffer());
      return engine.open(await fromPictures(engine, layout, [{ bytes }]));
    }
    // The smaller file, opened as the result, keeps the password of an encrypted input.
    case 'compress':
      return engine.open((await engine.compress(first, operation.settings)).file, password);
    case 'compress-to-size':
      return engine.open((await engine.compressToSize(first, operation.settings)).file, password);
  }
}

/** Whether a file is another one with more behind it. */
async function beginsWith(file: Blob, bytes: Uint8Array = new Uint8Array()): Promise<boolean> {
  const start = new Uint8Array(await file.slice(0, bytes.length).arrayBuffer());
  return start.length === bytes.length && start.every((value, at) => value === bytes[at]);
}
