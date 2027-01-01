import type { ErrorCode } from '@pdf-tools/frame-protocol';
import type { RecognisedPage } from '@pdf-tools/reading';
import { zipFiles } from './archive.ts';
import { blobOf } from './blob.ts';
import * as mupdf from 'mupdf';
import {
  bytesSource,
  cachedSource,
  EngineError,
  type ByteSource,
  type DocumentId,
  type Engine,
  type PagePick,
  type PageSize,
  type PictureFormat,
  type RenderedPage,
  type RepairedFile,
} from './engine.ts';
import { compressPdf, compressToSize, type Input } from './compress/index.ts';
import { assemblePdf, mergePdfs } from './merge/index.ts';
import { addPicture } from './pictures/index.ts';
import { contentBoxes, cropPages } from './crop.ts';
import { turnPages } from './turn.ts';
import { readProperties, writeProperties } from './properties.ts';
import { lookAgain, type Left } from './look-again/index.ts';
import { fillForm, flattenPages, readForm } from './forms/index.ts';
import { examine, fillLostPages, openDamaged, savedBytes, wasPdf, type Damaged } from './repair.ts';
import type { EngineParts } from './more.ts';
import type { PdfLines } from './lines/pdf-lines.ts';
import type { LineChange } from './lines/report.ts';
import type { TablesReading } from './xlsx/reading.ts';
import type { PageLook } from './inspect/pages.ts';
import { partsBySize } from './parts-by-size.ts';
import { pageFrame, seenSize } from './page-frame.ts';
import { lockOptions, preparedPassword, protectionOptions } from './protection.ts';
import { annotatePages } from './annotate/index.ts';
import type { FileMarks } from './annotate/in-file/marks.ts';
import { drawStamp, stampPages, stampPicture } from './stamp/index.ts';
import { mapLineFonts, type LineFontSet } from './text/line-font-set.ts';
import { mapFonts } from './text/font-set.ts';
import { loadFonts, type TextFonts } from './text/fonts.ts';
import { namedLettersOf } from './text/letters.ts';
import { shapeText } from './text/shape.ts';

/** Calls that need a part fail without it: it loads only in the tools that need it. */
export function createMupdfEngine(parts: Partial<EngineParts> = {}): Engine {
  const part = <Name extends keyof EngineParts>(name: Name): EngineParts[Name] => {
    const found = parts[name];
    if (found === undefined) throw new EngineError('engine-failure');
    return found;
  };
  const documents = new Map<DocumentId, mupdf.PDFDocument>();
  /** Where an opened file came from, so that compression can open it again for each pass. */
  const sources = new Map<
    DocumentId,
    {
      readonly source: ByteSource;
      readonly password: string | undefined;
      /** Pages of the file that are there once more, after all others. */
      readonly copies?: readonly number[];
    }
  >();
  /** Copies that had something taken out. It must not stay in the saved file, unseen. */
  const changedCopies = new Set<DocumentId>();
  /** Files from "openDamaged". Those without a page have no document. */
  const damaged = new Map<DocumentId, Damaged>();
  /** What was seen on the pages, for the copy that is made after it. */
  const looks = new Map<DocumentId, Map<number, PageLook>>();
  /** The tables that were found so far, for the file that is made of them. */
  const readings = new Map<DocumentId, TablesReading>();
  /** What was read of the lines of open files, since a person types in them letter by letter. */
  const lineReadings = new Map<DocumentId, PdfLines>();
  let lastId = 0;
  let fonts: TextFonts | undefined;
  let lineFonts: LineFontSet<Uint8Array> | undefined;
  const textFonts = (): TextFonts => {
    if (fonts === undefined) throw new EngineError('engine-failure');
    return fonts;
  };

  const add = (document: mupdf.PDFDocument): DocumentId => {
    documents.set(++lastId, document);
    return lastId;
  };
  const get = (id: DocumentId): mupdf.PDFDocument => {
    const document = documents.get(id);
    if (document === undefined) throw new EngineError('engine-failure');
    return document;
  };
  const close = (id: DocumentId): void => {
    documents.get(id)?.destroy();
    documents.delete(id);
    sources.delete(id);
    changedCopies.delete(id);
    damaged.delete(id);
    looks.delete(id);
    readings.get(id)?.close();
    readings.delete(id);
    lineReadings.delete(id);
  };
  const inputOf = (id: DocumentId): Input => {
    const known = sources.get(id);
    const source = known?.source ?? bytesSource(get(id).saveToBuffer('').asUint8Array().slice());
    const { copies = [] } = known ?? {};
    if (copies.length > 0) return withCopies(source, known?.password, copies);
    return {
      password: known?.password,
      open: () => openPdf(source, known?.password),
      bytes: () => source.read(0, source.size),
      size: source.size,
    };
  };

  /** Opened from the same bytes each time, since to hold what it has become would take the memory of the file. */
  const withCopies = (
    source: ByteSource,
    password: string | undefined,
    copies: readonly number[],
  ): Input => {
    const openWith = () => {
      const pdf = openPdf(source, password);
      try {
        part('addPageCopies')(pdf, copies);
        return pdf;
      } catch (error) {
        pdf.destroy();
        throw error;
      }
    };
    return {
      password,
      open: openWith,
      bytes: () => withCopy({ open: openWith }, (pdf) => savedBytes(pdf, '')),
      size: source.size,
    };
  };

  const linesOf = (id: DocumentId): PdfLines => {
    const known = lineReadings.get(id);
    if (known !== undefined) return known;
    const lines = new (part('PdfLines'))(mupdf, get(id), () => ({
      ...(fonts === undefined ? {} : { text: fonts }),
      ...(lineFonts === undefined ? {} : { lines: lineFonts }),
    }));
    lineReadings.set(id, lines);
    return lines;
  };
  const marksOf = (id: DocumentId): FileMarks => new (part('FileMarks'))(mupdf, get(id));
  const withLines =
    (id: DocumentId, lines: readonly LineChange[] = []) =>
    <Result>(page: number, work: () => Result): Result =>
      lines.some((line) => line.page === page)
        ? linesOf(id).whileChanged(page, lines, work)
        : work();

  const { scannedTables } = parts;
  /** What was found before pages were read from their pictures says nothing of them. */
  const readingOf = (id: DocumentId, recognised: readonly RecognisedPage[] = []): TablesReading => {
    const found = readings.get(id);
    if (found !== undefined && recognised.length === 0) return found;
    found?.close();
    readings.delete(id);
    const reading = part('readTables')(mupdf, inputOf(id).open, recognised, scannedTables);
    readings.set(id, reading);
    return reading;
  };

  /**
   * Changes a copy, so that the document in use can be worked on again with other choices. What is such a
   * copy already is changed itself: another one would take the memory of the file twice more.
   */
  const changed = (id: DocumentId, change: (copy: mupdf.PDFDocument) => void): DocumentId =>
    guard(() => {
      if (changedCopies.has(id)) {
        change(get(id));
        return id;
      }
      const copy = inputOf(id).open();
      try {
        change(copy);
        const copyId = add(copy);
        changedCopies.add(copyId);
        return copyId;
      } catch (error) {
        copy.destroy();
        throw error;
      }
    });

  const open: Engine['open'] = (source, password) => {
    const { pdf, neededPassword } = openChecked(source, password);
    const id = add(pdf);
    // Kept only when the file needed it, which is what the password rule asks.
    sources.set(id, { source, password: neededPassword ? password : undefined });
    return id;
  };

  return {
    open,
    openLike: (source, like) => open(source, sources.get(like)?.password),
    openDamaged: (source, password) => {
      if (!wasPdf(source)) throw new EngineError('unsupported-file');
      const found = openDamaged(source, (from) => openChecked(from, password, true));
      const { opened } = found;
      const id = opened === undefined ? ++lastId : add(opened.pdf);
      damaged.set(id, found);
      if (opened !== undefined) {
        const known = opened.neededPassword ? password : undefined;
        sources.set(id, { source: opened.source, password: known });
      }
      return id;
    },
    compare: (before, after, onProgress) =>
      guard(() => part('comparePdfs')(mupdf, [get(before), get(after)], onProgress)),
    redact: (id, marks, { colour }, onProgress) =>
      guard(() => {
        const { open, password } = inputOf(id);
        return part('redactPdf')(
          mupdf,
          {
            open,
            reopen: (bytes) => openPdf(bytesSource(bytes), password),
            saveOptions: protectionOptions(password),
          },
          marks,
          colour,
          onProgress,
        );
      }),
    inspectFile: (id) => guard(() => part('factsOf')(get(id))),
    inspectPages: (id, from, time) =>
      guard(() => {
        const known = looks.get(id) ?? new Map<number, PageLook>();
        looks.set(id, known);
        return part('lookAtPages')(mupdf, get(id), from, time, known);
      }),
    cleanCopy: (id, choices, onProgress) =>
      guard(() => {
        const { open, password } = inputOf(id);
        return part('cleanCopy')(
          mupdf,
          {
            open,
            reopen: (bytes) => openPdf(bytesSource(bytes), password),
            saveOptions: protectionOptions(password),
            known: looks.get(id) ?? new Map<number, PageLook>(),
          },
          choices,
          onProgress,
        );
      }),
    arabicReport: (id, onProgress) =>
      guard(() => part('arabicReport')(mupdf, inputOf(id).open, onProgress)),
    repairArabic: (id, onProgress) =>
      guard(() => {
        const { open, password } = inputOf(id);
        return part('repairArabic')(
          mupdf,
          {
            open,
            reopen: (bytes) => openPdf(bytesSource(bytes), password),
            saveOptions: protectionOptions(password),
          },
          onProgress,
        );
      }),
    textOnPages: (id, onProgress) => guard(() => part('textOnPages')(mupdf, get(id), onProgress)),
    addTextLayer: (id, recognised, onProgress) =>
      guard(() => {
        const { open, password } = inputOf(id);
        const reopen = (bytes: Uint8Array) => openPdf(bytesSource(bytes), password);
        const input = { open, reopen, saveOptions: protectionOptions(password) };
        return part('addTextLayer')(mupdf, input, recognised, onProgress);
      }),
    documentBlocks: (id, keepsLayout = false, onProgress) =>
      guard(() =>
        part('documentBlocks')(
          mupdf,
          inputOf(id).open,
          onProgress,
          keepsLayout ? { layout: part('keepsLayout') } : {},
        ),
      ),
    lookForWord: (id, from, time) => guard(() => part('lookForWord')(get(id), from, time)),
    stillUnreadable: (id, pages, onProgress) =>
      guard(() => part('stillUnreadable')(mupdf, inputOf(id).open, pages, onProgress)),
    toWord: (id, recognised, onProgress) =>
      guardAsync(() =>
        part('toWord')(mupdf, inputOf(id).open, recognised, onProgress, undefined, scannedTables),
      ),
    toWordWithLayout: (id, recognised, onProgress) =>
      guardAsync(() =>
        part('toWordWithLayout')(mupdf, inputOf(id).open, recognised, onProgress, scannedTables),
      ),
    lookForTables: (id, time, onProgress) => guard(() => readingOf(id).look(time, onProgress)),
    toExcel: (id, wish, recognised, onProgress) =>
      guardAsync(() => readingOf(id, recognised).write(wish, onProgress)),
    repair: (id, onProgress) =>
      guard(() => {
        const found = damaged.get(id);
        if (found === undefined) throw new EngineError('engine-failure');
        return repair(found, sources.get(id)?.password, onProgress);
      }),
    openWithCopies: (id, pages) =>
      guard(() => {
        const known = sources.get(id);
        if (known === undefined) throw new EngineError('engine-failure');
        const copies = [...(known.copies ?? []), ...pages];
        const copyId = add(withCopies(known.source, known.password, copies).open());
        sources.set(copyId, { ...known, copies });
        return copyId;
      }),
    // Of a damaged file, there may be nothing to count.
    pageCount: (id) =>
      guard(() => (damaged.has(id) && !documents.has(id) ? 0 : get(id).countPages())),
    pageSizes: (id) => guard(() => pageSizes(get(id))),
    outlinePages: (id) => guard(() => outlinePages(get(id))),
    assemble: (pages, options = { outline: 'keep' }, onProgress) =>
      guard(() => add(assemble(pages, get, options, onProgress))),
    assembleEach: (id, groups, onProgress) =>
      guard(() => {
        const protection = protectionOptions(sources.get(id)?.password);
        let said = 0;
        return groups.map((group, at) => {
          const pages = group.map((page) => ({ document: id, page }));
          const part = assemble(pages, get, { outline: 'keep' }, undefined);
          try {
            return save(part, protection);
          } finally {
            part.destroy();
            const share = (at + 1) / groups.length;
            if (Math.floor(share * 100) > said) {
              said = Math.floor(share * 100);
              onProgress?.(share);
            }
          }
        });
      }),
    partsBySize: (id, maxBytes, onProgress) =>
      guard(() => {
        const protection = protectionOptions(sources.get(id)?.password);
        const sizeOf = (first: number, count: number) => {
          const pages = Array.from({ length: count }, (_, at) => ({
            document: id,
            page: first + at,
          }));
          const part = assemble(pages, get, { outline: 'keep' }, undefined);
          try {
            const buffer = part.saveToBuffer(protection);
            try {
              return buffer.getLength() + SPARE_BYTES;
            } finally {
              buffer.destroy();
            }
          } finally {
            part.destroy();
          }
        };
        return partsBySize(get(id).countPages(), maxBytes, sizeOf, onProgress);
      }),
    renderPage: (id, index, scale, without = []) =>
      guard(() => {
        const draw = () => render(get(id), index, scale);
        return without.length === 0 ? draw() : marksOf(id).without(index, without, draw);
      }),
    renderThumbnail: (id, index, fit) => guard(() => thumbnail(get(id), index, fit)),
    renderPicture: (id, index, format) => guard(() => renderPicture(get(id), index, format)),
    newDocument: () => guard(() => add(new mupdf.PDFDocument())),
    addPicture: (id, picture, layout) => {
      guard(() => {
        addPicture(get(id), picture, layout);
      });
    },
    extractText: (id, index) => guard(() => extractText(get(id), index)),
    letters: (id, index) =>
      guard(() => {
        const page = get(id).loadPage(index);
        try {
          return namedLettersOf(mupdf, page);
        } finally {
          page.destroy();
        }
      }),
    pageToRead: (id, index, lines) =>
      guard(() => withLines(id, lines)(index, () => part('pageToRead')(mupdf, get(id), index))),
    textsFrom: (id, from, time, lines) =>
      guard(() => part('textsFrom')(mupdf, get(id), from, time, withLines(id, lines))),
    outline: (id) => guard(() => part('outlineOf')(get(id))),
    merge: (ids, options = { outline: 'keep' }, onProgress) =>
      guard(() => add(mergePdfs(ids.map(get), options, onProgress))),
    save: (id, options = {}) =>
      guard(() => {
        const { protectLike, pack = false } = options;
        const protection =
          protectLike === undefined ? '' : protectionOptions(sources.get(protectLike)?.password);
        const tidy = changedCopies.has(id) ? 'garbage' : '';
        return save(get(id), [protection, tidy, pack ? 'compress' : ''].filter(Boolean).join());
      }),
    compress: (id, settings, onProgress) =>
      guard(() => {
        const input = inputOf(id);
        const { bytes, unchanged } = compressPdf(input, settings, onProgress);
        const preview = previewOf(bytes, settings.password ?? input.password, settings.preview);
        return { file: blobOf(bytes, PDF_TYPE), unchanged, preview };
      }),
    compressToSize: (id, settings, onProgress) =>
      guard(() => {
        const input = inputOf(id);
        const { bytes, ...result } = compressToSize(input, settings, onProgress);
        const preview = previewOf(bytes, settings.password ?? input.password, settings.preview);
        return { file: blobOf(bytes, PDF_TYPE), ...result, preview };
      }),
    // Both save a copy opened for it, so that the document in use keeps its own protection.
    protect: (id, { password, forbid }) =>
      guard(() => {
        const options = lockOptions(password, forbid);
        return withCopy(inputOf(id), (copy) => save(copy, options));
      }),
    unlock: (id) =>
      guard(() => {
        const input = inputOf(id);
        if (get(id).getTrailer().get('Encrypt').isNull()) {
          return { file: blobOf(input.bytes(), PDF_TYPE), had: 'nothing' } as const;
        }
        const had = input.password === undefined ? 'limits' : 'password';
        return { file: withCopy(input, (copy) => save(copy, protectionOptions(undefined))), had };
      }),
    useFonts: (files) => {
      guard(() => {
        const read = (source: ByteSource) => source.read(0, source.size).slice();
        fonts = loadFonts(() => mapFonts(files, read));
      });
    },
    useLineFonts: (files) => {
      guard(() => {
        lineFonts = mapLineFonts(files, (source) => source.read(0, source.size).slice());
      });
    },
    measureText: (text, style) =>
      guard(() => {
        const { width, height } = shapeText(textFonts(), text, style);
        return [width, height] as const;
      }),
    drawStamp: (content, fit) => guard(() => drawStamp(content, fit, textFonts)),
    stampPicture: (content, scale) =>
      guard(() => blobOf(stampPicture(content, scale, textFonts), 'image/png')),
    stamp: (id, contents, places, onProgress) =>
      changed(id, (copy) => {
        stampPages(copy, contents, places, textFonts, onProgress);
      }),
    annotate: (id, contents, annotations, onProgress) =>
      changed(id, (copy) => {
        annotatePages(copy, contents, annotations, textFonts, onProgress);
      }),
    formFields: (id) => guard(() => readForm(get(id))),
    fillForm: (id, values, { flatten }) =>
      changed(id, (copy) => {
        fillForm(copy, values, textFonts);
        if (flatten) flattenPages(copy, { forms: true, annotations: false }, textFonts);
      }),
    crop: (id, crops) =>
      changed(id, (copy) => {
        cropPages(copy, crops);
      }),
    turn: (id, turns) => {
      if (!changedCopies.has(id)) {
        return changed(id, (copy) => {
          turnPages(copy, turns);
        });
      }
      return guard(() => {
        turnPages(get(id), turns);
        return id;
      });
    },
    marksOn: (id, page) => guard(() => marksOf(id).on(page)),
    marksFrom: (id, from, time) => guard(() => marksOf(id).from(from, time)),
    drawMarks: (id, page, changes, scale) => guard(() => marksOf(id).draw(page, changes, scale)),
    changeMarks: (id, changes) =>
      changed(id, (copy) => {
        new (part('FileMarks'))(mupdf, copy).change(changes);
      }),
    marksGone: (id, changes) => guard(() => marksOf(id).gone(changes)),
    markTwins: (id, changes, traces) => guard(() => marksOf(id).twins(changes, traces)),
    textLines: (id, page) => guard(() => linesOf(id).linesOn(page)),
    tryLine: (id, change, others) =>
      guard(() => {
        const answer = linesOf(id).tryLine(change, others);
        return answer.outcome === 'missing' && lineFonts === undefined
          ? { ...answer, isEarly: true }
          : answer;
      }),
    drawLines: (id, page, changes, scale) =>
      guard(() => linesOf(id).drawLines(page, changes, scale)),
    changeLines: (id, changes, onProgress) =>
      changed(id, (copy) => {
        linesOf(id).change(copy, changes, onProgress);
      }),
    lookAtLines: (id, finished, pages, drawn, onProgress) =>
      guard(() => {
        const file = openPdf(finished, sources.get(drawn?.finishedLike ?? id)?.password);
        try {
          const copy = drawn && { ...drawn, document: get(drawn.document) };
          return part('lookAtLines')(mupdf, linesOf(id), file, pages, copy, onProgress);
        } finally {
          file.destroy();
        }
      }),
    contentBoxes: (id, pages, onProgress) => guard(() => contentBoxes(get(id), pages, onProgress)),
    properties: (id) => guard(() => readProperties(get(id))),
    setProperties: (id, properties) =>
      changed(id, (copy) => {
        writeProperties(copy, properties);
      }),
    flatten: (id, settings) =>
      changed(id, (copy) => {
        flattenPages(copy, settings, textFonts);
      }),
    archive: (files) =>
      guard(() =>
        zipFiles(files.map(({ name, source }) => ({ name, bytes: source.read(0, source.size) }))),
      ),
    lookAgain: async (files, like) => {
      const password = like === undefined ? undefined : sources.get(like)?.password;
      const left = new Set<Left>();
      for (const { source, promised } of files)
        for (const one of await lookAgain(source.read(0, source.size), password, promised))
          left.add(one);
      return [...left];
    },
    close,
    closeAll() {
      for (const id of [...documents.keys()]) close(id);
      mupdf.emptyStore();
    },
    memoryBytes() {
      const buffer = new mupdf.Buffer();
      try {
        return buffer.asUint8Array().buffer.byteLength;
      } finally {
        buffer.destroy();
      }
    },
  };
}

function withCopy<Result>(
  input: Pick<Input, 'open'>,
  work: (copy: mupdf.PDFDocument) => Result,
): Result {
  const copy = input.open();
  try {
    return work(copy);
  } finally {
    copy.destroy();
  }
}

/** Looking at the damaged file is about this share of the work, and checking the result the rest. */
const SHARE_OF_LOOKING = 0.5;

function repair(
  { opened, wasRescued, isOrderUnsure, hasEnd }: Damaged,
  password: string | undefined,
  onProgress?: (share: number) => void,
): RepairedFile {
  const nothing = {
    outcome: 'nothing',
    reason: hasEnd ? 'unreadable' : 'end-missing',
  } as const;
  if (opened === undefined) return nothing;
  const { pdf } = opened;
  fillLostPages(pdf);
  const found = examine(pdf, (share) => onProgress?.(share * SHARE_OF_LOOKING));
  // Without what locked it, a file opens freely and shows nothing. That is not a repaired file.
  if (found.empty.length === found.pages) return nothing;
  const isComplete = found.empty.length === 0 && found.damagedPictures.length === 0;
  // Asked only now, since the engine notices some damage while it reads the pages.
  if (!wasRescued && !pdf.wasRepaired() && isComplete) return { outcome: 'sound' };

  const bytes = savedBytes(pdf, `garbage,${protectionOptions(password)}`);
  // What is handed over must open like any other file, and hold what we say it holds.
  const again = openPdf(bytesSource(bytes), password);
  try {
    const seen = examine(again, (share) => {
      onProgress?.(SHARE_OF_LOOKING + share * (1 - SHARE_OF_LOOKING));
    });
    if (again.wasRepaired() || JSON.stringify(seen) !== JSON.stringify(found)) return nothing;
  } finally {
    again.destroy();
  }
  const outcome = isComplete && !isOrderUnsure ? 'whole' : 'partly';
  return { outcome, ...found, isOrderUnsure, file: blobOf(bytes, PDF_TYPE) };
}

function openPdf(source: ByteSource, password?: string): mupdf.PDFDocument {
  return openChecked(source, password).pdf;
}

/**
 * Opens a file, and says whether it needed a password. Asked before the password is given:
 * asking MuPDF afterwards spoils its decryption.
 */
function openChecked(
  source: ByteSource,
  password = '',
  mayBeEmpty = false,
): { readonly pdf: mupdf.PDFDocument; readonly neededPassword: boolean } {
  const stream = streamOf(source);
  let document: mupdf.Document;
  try {
    document = mupdf.Document.openDocument(stream, 'application/pdf');
  } catch (error) {
    throw toEngineError(error, looksLikePdf(source) ? 'corrupt' : 'unsupported-file');
  } finally {
    // The document keeps its own reference.
    stream.destroy();
  }
  const pdf = document.asPDF();
  if (pdf === null) {
    document.destroy();
    throw new EngineError('unsupported-file');
  }
  try {
    // A file that opens without a password is used as it is, whatever limits its author set.
    const neededPassword = pdf.needsPassword();
    // As typed, and as programs that follow the standard would have locked it.
    const tries = new Set([password, preparedPassword(password)]);
    if (neededPassword && ![...tries].some((one) => pdf.authenticatePassword(one) !== 0)) {
      throw new EngineError('encrypted-needs-password');
    }
    if (!mayBeEmpty && pdf.countPages() === 0) throw new EngineError('corrupt');
    return { pdf, neededPassword };
  } catch (error) {
    pdf.destroy();
    throw toEngineError(error, 'corrupt');
  }
}

/** Readers accept some bytes before the header, so it is searched for near the start. */
function looksLikePdf(source: ByteSource): boolean {
  const start = source.read(0, Math.min(source.size, 1024));
  return new TextDecoder('latin1').decode(start).includes('%PDF-');
}

function streamOf(source: ByteSource): mupdf.Stream {
  const cached = cachedSource(source);
  return new mupdf.Stream({
    fileSize: () => cached.size,
    read(memory, offset, length, position) {
      try {
        const bytes = cached.read(position, length);
        memory.set(bytes, offset);
        return bytes.length;
      } catch {
        // An exception must not pass through the engine's own frames. It reports -1 as an error.
        return -1;
      }
    },
    close: () => undefined,
  });
}

/** The documents in the order they first appear, and the pages by their place in that list. */
function assemble(
  pages: readonly PagePick[],
  get: (id: DocumentId) => mupdf.PDFDocument,
  options: Parameters<typeof assemblePdf>[2],
  onProgress: Parameters<typeof assemblePdf>[3],
): mupdf.PDFDocument {
  const ids = [...new Set(pages.map(({ document }) => document))];
  const plan = pages.map(({ document, page, rotation = 0 }) => {
    if (!Number.isInteger(page) || rotation % 90 !== 0) throw new EngineError('engine-failure');
    return { source: ids.indexOf(document), page, rotation };
  });
  return assemblePdf(ids.map(get), plan, options, onProgress);
}

/** Read from the page dictionaries, which is much faster than loading each page. */
function pageSizes(document: mupdf.PDFDocument): PageSize[] {
  return Array.from({ length: document.countPages() }, (_, index) =>
    seenSize(pageFrame(document.findPage(index))),
  );
}

function outlinePages(document: mupdf.PDFDocument): number[] {
  const pages = (document.loadOutline() ?? []).flatMap(({ page }) =>
    page === undefined || page < 0 ? [] : [page],
  );
  return [...new Set(pages)].sort((a, b) => a - b);
}

function render(
  document: mupdf.PDFDocument,
  index: number,
  size: number | { readonly fit: number },
): RenderedPage {
  const page = document.loadPage(index);
  const [x0, y0, x1, y1] = page.getBounds();
  const scale = typeof size === 'number' ? size : size.fit / Math.max(x1 - x0, y1 - y0);
  const pixmap = page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, false);
  try {
    const width = pixmap.getWidth();
    const height = pixmap.getHeight();
    const stride = pixmap.getStride();
    const rgb = pixmap.getPixels();
    const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
    for (let y = 0, to = 0; y < height; y++) {
      for (let x = 0, from = y * stride; x < width; x++, from += 3, to += 4) {
        pixels[to] = rgb[from] ?? 255;
        pixels[to + 1] = rgb[from + 1] ?? 255;
        pixels[to + 2] = rgb[from + 2] ?? 255;
      }
    }
    return { width, height, pixels };
  } finally {
    pixmap.destroy();
    page.destroy();
  }
}

const THUMBNAIL_QUALITY = 75;
const PDF_TYPE = 'application/pdf';
/** Encryption is random, so that two files of the same pages can differ by some bytes. */
const SPARE_BYTES = 1000;

function thumbnail(document: mupdf.PDFDocument, index: number, fit: number): Uint8Array {
  const page = document.loadPage(index);
  const [x0, y0, x1, y1] = page.getBounds();
  const scale = fit / Math.max(x1 - x0, y1 - y0);
  const pixmap = page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, false);
  try {
    // Copied out of the engine's memory, which the next call may reuse.
    return pixmap.asJPEG(THUMBNAIL_QUALITY).slice();
  } finally {
    pixmap.destroy();
    page.destroy();
  }
}

/** The most a picture of a page may have. Larger ones would fill the memory of a browser. */
const MAX_PICTURE_PIXELS = 100_000_000;
/** As good as every other JPG that a tool writes (docs/tools/images.md). */
const PICTURE_QUALITY = 92;

function renderPicture(
  document: mupdf.PDFDocument,
  index: number,
  { format, dpi }: PictureFormat,
): Blob {
  const page = document.loadPage(index);
  const [x0, y0, x1, y1] = page.getBounds();
  const scale = dpi / 72;
  if ((x1 - x0) * (y1 - y0) * scale * scale > MAX_PICTURE_PIXELS) {
    page.destroy();
    throw new EngineError('too-large');
  }
  const pixmap = page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, false);
  try {
    pixmap.setResolution(dpi, dpi);
    const bytes = format === 'png' ? pixmap.asPNG() : pixmap.asJPEG(PICTURE_QUALITY);
    // The blob copies the bytes out of the engine's memory.
    return blobOf(bytes, format === 'png' ? 'image/png' : 'image/jpeg');
  } finally {
    pixmap.destroy();
    page.destroy();
  }
}

function extractText(document: mupdf.PDFDocument, index: number): string {
  const page = document.loadPage(index);
  const text = page.toStructuredText('');
  try {
    return text.asText();
  } finally {
    text.destroy();
    page.destroy();
  }
}

/** The first page of a result. A result keeps the protection of its input, so needs its password. */
function previewOf(bytes: Uint8Array, password: string | undefined, fit: number | undefined) {
  if (fit === undefined) return undefined;
  const pdf = openPdf(bytesSource(bytes), password);
  try {
    return render(pdf, 0, { fit });
  } finally {
    pdf.destroy();
  }
}

function save(document: mupdf.PDFDocument, options: string): Blob {
  const buffer = document.saveToBuffer(options);
  try {
    // The blob copies the bytes out of the engine's memory.
    return blobOf(buffer.asUint8Array(), PDF_TYPE);
  } finally {
    buffer.destroy();
  }
}

function guard<Result>(action: () => Result): Result {
  try {
    return action();
  } catch (error) {
    throw toEngineError(error, 'engine-failure');
  }
}

async function guardAsync<Result>(action: () => Promise<Result>): Promise<Result> {
  try {
    return await action();
  } catch (error) {
    throw toEngineError(error, 'engine-failure');
  }
}

function toEngineError(error: unknown, fallback: ErrorCode): EngineError {
  if (error instanceof EngineError) return error;
  const outOfMemory =
    error instanceof Error && /malloc|calloc|realloc|out of memory/i.test(error.message);
  return new EngineError(outOfMemory ? 'too-large' : fallback);
}
