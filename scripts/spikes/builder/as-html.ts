import * as mupdf from 'mupdf';
import type { FontName } from '../../../packages/pdf-core/src/text/font-set.ts';
import { fontNamed, type TextFonts } from '../../../packages/pdf-core/src/text/fonts.ts';
import type { Glyph } from '../../../packages/pdf-core/src/text/shape.ts';
import { A4, type Mark } from './pages.ts';
import { COLUMNS, type Sample } from './samples.ts';

/**
 * First way: the whole document as HTML, set by the layout engine of MuPDF, which also breaks the pages.
 * Its letters are taken from there and written by our own code, as shape.ts does for one line.
 */
const MARGIN = 56;

/** Letters without a font of Arabic would be looked for by the engine itself, see shape.ts. */
const escaped = (text: string) =>
  text
    .replace(/[&<]/g, (sign) => (sign === '<' ? '&lt;' : '&amp;'))
    .replace(/[\p{Script=Arabic}\p{M}،؛؟]+/gu, (run) => `<span class="a">${run}</span>`);

function htmlOf(sample: Sample): string {
  const { direction, from, to, title, before, head, rows, after } = sample;
  const lines = (texts: readonly string[], kind = '') =>
    texts.map((text) => `<p class="${kind}">${escaped(text)}</p>`).join('');
  const row = (cells: readonly string[], kind = '') =>
    `<tr class="${kind}">${cells.map((text, at) => `<td style="width:${String((COLUMNS[at] ?? 0) * 100)}%">${escaped(text)}</td>`).join('')}</tr>`;
  const table =
    rows === undefined
      ? ''
      : `<table dir="${direction}"><thead>${row(head ?? [], 'h')}</thead><tbody>${rows.map((cells) => row(cells)).join('')}</tbody></table>`;
  return `<html><head><style>
    @page { margin: ${String(MARGIN)}px } body { margin: 0; font-family: latin; font-size: 11px }
    .a { font-family: arabic } p { margin: 0 0 8px 0 } .n { margin: 0 }
    .t { font-size: 16px; margin: 16px 0 8px 0 } .j { text-align: justify }
    table { width: 100%; border-collapse: collapse } td { border: 1px solid #888; padding: 4px } .h td { background-color: #ddd }
  </style></head><body dir="${direction}">${lines(from, 'n')}<p>&#160;</p>${lines(to, 'n')}${lines([title], 't')}${lines(before, 'j')}${table}<p>&#160;</p>${lines(after)}</body></html>`;
}

export function setAsHtml(sample: Sample, fonts: TextFonts): Mark[][] {
  const own = (['arabic', 'latin'] as const).map(
    (name) => [name, fontNamed(fonts, name).font] as const,
  );
  mupdf.installLoadFontFunction((name) => own.find(([one]) => one === name)?.[1] ?? null);
  const document = mupdf.Document.openDocument(
    new TextEncoder().encode(htmlOf(sample)),
    'text/html',
  );
  try {
    document.layout(A4[0], A4[1], 11);
    return Array.from({ length: document.countPages() }, (_, at) =>
      read(own, document.loadPage(at)),
    );
  } finally {
    document.destroy();
  }
}

function read(fonts: readonly (readonly [FontName, mupdf.Font])[], page: mupdf.Page): Mark[] {
  const boxes: Mark[] = [];
  const bySize = new Map<number, (Glyph & { text: string })[]>();
  const path = (shape: mupdf.Path, matrix: mupdf.Matrix, grey: number) => {
    const [x0, y0, x1, y1] = shape.getBounds(null as never, matrix);
    boxes.push({ box: [x0, y0, x1 - x0, y1 - y0], grey });
  };
  const device = new mupdf.Device({
    fillPath: (shape, _evenOdd, matrix, _space, color) => {
      path(shape, matrix, color[0] ?? 0);
    },
    fillText(text, toPage) {
      text.walk({
        showGlyph(font, matrix, glyph, unicode) {
          if (unicode === 0x200e || unicode === 0x200f) return;
          const letter = unicode < 0 ? '' : String.fromCodePoint(unicode);
          const [size, , , , x, y] = mupdf.Matrix.concat(matrix, toPage);
          const all = bySize.get(size) ?? [];
          bySize.set(size, all);
          const last = all.at(-1);
          if (glyph < 0) {
            if (last !== undefined) last.text += letter;
            return;
          }
          const name = fonts.find(([, one]) => one.pointer === font.pointer)?.[0];
          if (name === undefined || glyph === 0) throw new Error(`No font for ${letter}`);
          all.push({ font: name, glyph, text: letter, x, y: A4[1] - y, line: Math.round(y * 10) });
        },
      });
    },
  });
  page.run(device, mupdf.Matrix.identity);
  device.close();
  const texts = [...bySize].map(([size, glyphs]): Mark => ({
    shaped: { lines: [], glyphs, width: A4[0], height: A4[1] },
    size,
    x: 0,
    y: 0,
  }));
  return [...boxes, ...texts];
}
