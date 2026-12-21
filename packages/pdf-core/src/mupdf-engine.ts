import * as mupdf from 'mupdf';
import {
  cachedSource,
  EngineError,
  type ByteSource,
  type DocumentId,
  type Engine,
} from './engine.ts';

export function createMupdfEngine(): Engine {
  const documents = new Map<DocumentId, mupdf.PDFDocument>();
  let lastId = 0;

  const add = (document: mupdf.PDFDocument): DocumentId => {
    documents.set(++lastId, document);
    return lastId;
  };
  const get = (id: DocumentId): mupdf.PDFDocument => {
    const document = documents.get(id);
    if (document === undefined) throw new EngineError('engine-failed');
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
    merge: (ids) => guard(() => add(mergePdfs(ids.map(get)))),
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

function openPdf(source: ByteSource, password: string | undefined): mupdf.PDFDocument {
  const stream = streamOf(source);
  let document: mupdf.Document;
  try {
    document = mupdf.Document.openDocument(stream, 'application/pdf');
  } catch (error) {
    throw toEngineError(error, 'not-a-pdf');
  } finally {
    // The document keeps its own reference.
    stream.destroy();
  }
  const pdf = document.asPDF();
  if (pdf === null) {
    document.destroy();
    throw new EngineError('not-a-pdf');
  }
  if (pdf.needsPassword() && (password === undefined || pdf.authenticatePassword(password) === 0)) {
    pdf.destroy();
    throw new EngineError('password-required');
  }
  return pdf;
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

function render(document: mupdf.PDFDocument, index: number, scale: number) {
  const page = document.loadPage(index);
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

function mergePdfs(sources: readonly mupdf.PDFDocument[]): mupdf.PDFDocument {
  const result = new mupdf.PDFDocument();
  for (const source of sources) {
    // One map per source, so that fonts and images shared between its pages are copied once.
    const map = result.newGraftMap();
    const count = source.countPages();
    for (let page = 0; page < count; page++) map.graftPage(-1, source, page);
    map.destroy();
  }
  return result;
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
    throw toEngineError(error, 'engine-failed');
  }
}

function toEngineError(error: unknown, fallback: 'engine-failed' | 'not-a-pdf'): EngineError {
  if (error instanceof EngineError) return error;
  const outOfMemory =
    error instanceof Error && /malloc|calloc|realloc|out of memory/i.test(error.message);
  return new EngineError(outOfMemory ? 'too-large' : fallback);
}
