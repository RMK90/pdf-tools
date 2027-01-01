import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';

/** What a saved form says, read from its entries and not through any code that fills forms in. */
export interface Answer {
  readonly value: string;
  /** What the drawing of the field holds as text, as another reader or a printer shows it. Undefined without one. */
  readonly shown: string | undefined;
}

export function answersOf(path: string): Map<string, Answer> {
  const document = new mupdf.PDFDocument(readFileSync(path));
  const found = new Map<string, Answer>();
  try {
    for (let at = 0; at < document.countPages(); at++) {
      const page = document.loadPage(at);
      for (const widget of page.getWidgets()) {
        const object = widget.getObject();
        const value = object.getInheritable('V');
        const said = value.isString()
          ? value.asString()
          : value.isName()
            ? value.asName()
            : value.isArray()
              ? Array.from({ length: value.length }, (_, one) => value.get(one).asString()).join(
                  ' + ',
                )
              : '';
        const look = object.get('AP', 'N');
        const text = look.isStream() ? textIn(document, look) : undefined;
        const known = found.get(widget.getName());
        found.set(widget.getName(), { value: said, shown: known?.shown ?? text });
      }
      page.destroy();
    }
    return found;
  } finally {
    document.destroy();
  }
}

/** Draws the look of a field on a page of its own, so that no other reader's opinion of the field comes in. */
function textIn(document: mupdf.PDFDocument, look: mupdf.PDFObject): string {
  const box = look.get('BBox');
  const side = (at: number) => (box.get(at).isNumber() ? box.get(at).asNumber() : 0);
  const size: mupdf.Rect = [side(0), side(1), side(2), side(3)];
  const page = document.addPage(size, 0, { XObject: { L: look } }, '/L Do');
  document.insertPage(-1, page);
  const at = document.countPages() - 1;
  const loaded = document.loadPage(at);
  try {
    return loaded.toStructuredText('preserve-whitespace').asText().trim().replaceAll('\n', ' | ');
  } finally {
    loaded.destroy();
    document.deletePage(at);
  }
}

if (process.argv[1]?.endsWith('read.ts')) {
  for (const path of process.argv.slice(2)) {
    console.log(path.replace(/^.*[\\/]/, ''));
    for (const [name, { value, shown }] of answersOf(path))
      console.log(
        `  ${name}: ${JSON.stringify(value)}${shown === undefined ? '  (no drawing)' : `  shows ${JSON.stringify(shown)}`}`,
      );
  }
}
