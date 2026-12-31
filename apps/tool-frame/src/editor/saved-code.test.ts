import { readFileSync } from 'node:fs';
import { bytesSource, createMupdfEngine, fontFiles } from '@pdf-tools/pdf-core/node';
import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { fixture } from '../../../../fixtures/index.ts';
import { readQr } from '../../../../fixtures/qr-reader.ts';
import {
  addDrawing,
  drawnInput,
  emptyDrawn,
  leastWidth,
} from '../../../../packages/ui/src/editor/draw/drawn.ts';
import { qrCode } from '../../../../packages/ui/src/editor/draw/qr.ts';

/** A QR code is read from the picture of the saved page, by a reader that shares nothing with the writer. */
const engine = createMupdfEngine();
engine.useFonts({
  arabic: bytesSource(readFileSync(fontFiles.arabic)),
  latin: bytesSource(readFileSync(fontFiles.latin)),
  arabicBold: bytesSource(readFileSync(fontFiles.arabicBold)),
  latinBold: bytesSource(readFileSync(fontFiles.latinBold)),
});

/** What a camera sees at 200 pixels per inch, which is less than a phone does near a page. */
function scan(pdf: mupdf.PDFDocument, page: number) {
  const scale = 200 / 72;
  const pixmap = pdf
    .loadPage(page)
    .toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceGray, false, true);
  const [width, height, stride] = [pixmap.getWidth(), pixmap.getHeight(), pixmap.getStride()];
  const pixels = pixmap.getPixels().slice();
  return readQr({ width, height, isDark: (x, y) => (pixels[y * stride + x] ?? 255) < 128 });
}

const links = ['https://example.com/', `https://example.com/${'aB3-'.repeat(48)}x`];
const turns = [0, 90, 180, 270] as const;

test.each(links.flatMap((link) => turns.map((by) => [link.length, by, link] as const)))(
  '%i letters, as small as it gets, on a page turned by %i',
  async (_length, by, link) => {
    const rows = qrCode(link);
    if (rows === undefined) throw new Error('No code');
    const content = { type: 'code', rows, text: link } as const;
    const { size } = engine.drawStamp(content, 100);
    const width = leastWidth(content);
    const box = { x: 90, y: 80, width, height: (width * size[1]) / size[0] };
    const picture = { width: 1, height: 1, pixels: new Uint8ClampedArray(4) };
    const id = engine.open(bytesSource(fixture('plain').make()));
    const [[across, height] = [0, 0]] = engine.pageSizes(id);
    const { annotations } = drawnInput(
      addDrawing(
        { ...emptyDrawn, made: [{ id: 1, name: 'Code', content, picture, size, says: link }] },
        0,
        { by: 0, width: across, height },
        { kind: 'stamp', made: 1, box },
      ),
    );
    const copy = engine.annotate(id, [content], annotations);
    const file = engine.save(by === 0 ? copy : engine.turn(copy, [{ page: 0, by }]), {
      protectLike: id,
    });
    const pdf = mupdf.Document.openDocument(
      new Uint8Array(await file.arrayBuffer()),
      'application/pdf',
    ).asPDF();
    if (pdf === null) throw new Error('Not a PDF');
    expect(scan(pdf, 0)?.text).toBe(link);
  },
);
