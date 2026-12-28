import * as mupdf from 'mupdf';
import { describe, expect, it } from 'vitest';
import { HIDDEN, partCases, partPdf } from '../../../../fixtures/hidden.ts';
import { whereIs } from '../../test/second-reader.ts';
import { bytesSource, createMupdfEngine } from '../node.ts';

const engine = createMupdfEngine();
/** Where the white words are, in points from the top. A mark covers a little more. */
const [LEFT, TOP, RIGHT, BOTTOM] = [55, 225, 170, 250];
const [WIDTH, HEIGHT] = [595, 842];

/** The pixels of the first page, without those under the mark. */
function look(file: Uint8Array): Uint8ClampedArray {
  const document = mupdf.Document.openDocument(file, 'application/pdf');
  const page = document.loadPage(0);
  const pixmap = page.toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB, false, true);
  const pixels = Uint8ClampedArray.from(pixmap.getPixels());
  const stride = pixmap.getStride();
  for (let y = TOP - 1; y <= BOTTOM; y++)
    pixels.fill(255, y * stride + (LEFT - 1) * 3, y * stride + (RIGHT + 1) * 3);
  document.destroy();
  return pixels;
}
const differ = (one: Uint8ClampedArray, other: Uint8ClampedArray) =>
  one.reduce((sum, value, at) => sum + (Math.abs(value - (other[at] ?? 0)) > 2 ? 1 : 0), 0);

describe.each(partCases)('a reused part with settings of the page: $name', (one) => {
  const file = partPdf(one);

  it('looks the same after "redact" took words beside it', async () => {
    const box = {
      x: LEFT / WIDTH,
      y: TOP / HEIGHT,
      width: (RIGHT - LEFT) / WIDTH,
      height: (BOTTOM - TOP) / HEIGHT,
    };
    const id = engine.open(bytesSource(file));
    const result = engine.redact(id, [{ page: 0, box }], { colour: 'black' });
    if (result.outcome === 'refused') throw new Error(result.reason);
    const bytes = new Uint8Array(await result.file.arrayBuffer());
    expect(differ(look(file), look(bytes))).toBe(0);
    expect(whereIs(bytes, HIDDEN)).toEqual([]);
  });

  it('looks the same after "inspect" took words beside it', async () => {
    const result = engine.cleanCopy(engine.open(bytesSource(file)), ['hidden-text']);
    if (result.outcome === 'refused') throw new Error(result.reason);
    const bytes = new Uint8Array(await result.file.arrayBuffer());
    expect(differ(look(file), look(bytes))).toBe(0);
    expect(whereIs(bytes, HIDDEN)).toEqual([]);
  });
});
