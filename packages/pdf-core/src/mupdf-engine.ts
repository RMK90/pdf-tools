import type { ErrorCode } from '@pdf-tools/frame-protocol';
import * as mupdf from 'mupdf';
import {
  cachedSource,
  EngineError,
  type ByteSource,
  type DocumentId,
  type Engine,
  type RenderedPage,
} from './engine.ts';
import { mergePdfs } from './merge/index.ts';

export function createMupdfEngine(): Engine {
  const documents = new Map<DocumentId, mupdf.PDFDocument>();
  let lastId = 0;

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
  };

  return {
    open: (source, password) => add(openPdf(source, password)),
    pageCount: (id) => guard(() => get(id).countPages()),
    renderPage: (id, index, scale) => guard(() => render(get(id), index, scale)),
    extractText: (id, index) => guard(() => extractText(get(id), index)),
    merge: (ids, options = { outline: 'keep' }, onProgress) =>
      guard(() => add(mergePdfs(ids.map(get), options, onProgress))),
    save: (id) => guard(() => save(get(id))),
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

function openPdf(source: ByteSource, password = ''): mupdf.PDFDocument {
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
    if (pdf.needsPassword() && pdf.authenticatePassword(password) === 0) {
      throw new EngineError('encrypted-needs-password');
    }
    if (pdf.countPages() === 0) throw new EngineError('corrupt');
    return pdf;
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

function save(document: mupdf.PDFDocument): Blob {
  const buffer = document.saveToBuffer('');
  try {
    // The blob copies the bytes out of the engine's memory.
    return new Blob([buffer.asUint8Array() as Uint8Array<ArrayBuffer>], {
      type: 'application/pdf',
    });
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

function toEngineError(error: unknown, fallback: ErrorCode): EngineError {
  if (error instanceof EngineError) return error;
  const outOfMemory =
    error instanceof Error && /malloc|calloc|realloc|out of memory/i.test(error.message);
  return new EngineError(outOfMemory ? 'too-large' : fallback);
}
