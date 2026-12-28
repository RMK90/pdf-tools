import * as mupdf from 'mupdf';
import { writeProperties } from '../../../packages/pdf-core/src/properties.ts';
import {
  edited,
  nameOf,
  readOperators,
  type Edit,
} from '../../../packages/pdf-core/src/redact/content.ts';
import { insideOf, pagesOf } from '../../../packages/pdf-core/src/redact/hidden.ts';
import { lettersOf } from '../../../packages/pdf-core/src/redact/letters.ts';
import type { Area } from '../../../packages/pdf-core/src/redact/shapes.ts';
import { contentOf, entriesOf, itemsOf } from '../../../packages/pdf-core/src/redact/walk.ts';
import { textOf } from './find.ts';

const BAD_ACTIONS = new Set(['/JavaScript', '/Launch', '/SubmitForm', '/ImportData', '/Rendition']);
const PAINTS = new Set('Tj TJ \' " Do sh f F f* B B* b b* S s BI'.split(' '));

export interface CleanOptions {
  /** The words and the look stay, only the address goes. */
  readonly links: boolean;
  readonly answers: boolean;
}

/** Everything is on, so that each file shows what can be taken out. The tool would ask for some. */
export function clean(document: mupdf.PDFDocument, options: CleanOptions): Uint8Array {
  const pages = pagesOf(document);
  // Before a comment goes that covers them.
  const unseen = pages.map((_, at) => {
    const page = document.loadPage(at);
    const text = textOf(page).unseen;
    page.destroy();
    return text;
  });
  cutHiddenLayers(document, pages);
  for (const [at, letters] of unseen.entries()) {
    const page = document.loadPage(at);
    const isGone = (area: Area) => letters.some(({ middle }) => same(middle, area));
    // A letter that is seen in the same place would go too. Then the unseen one stays, and is reported.
    const seen = lettersOf(mupdf, page).filter(
      ({ start, middle }) => start === undefined && !isGone(middle),
    );
    const places = letters
      .map(({ middle }) => middle)
      .filter((area) => !seen.some(({ place }) => meet(place, area)));
    if (places.length > 0) {
      const { REDACT_IMAGE_NONE, REDACT_LINE_ART_NONE, REDACT_TEXT_REMOVE } = mupdf.PDFPage;
      const mark = page.createAnnotation('Redact');
      mark.setQuadPoints(places.map(([a, b, c, d]): mupdf.Quad => [a, b, c, b, a, d, c, d]));
      page.applyRedactions(false, REDACT_IMAGE_NONE, REDACT_LINE_ART_NONE, REDACT_TEXT_REMOVE);
    }
    page.destroy();
  }

  writeProperties(document, 'remove');
  const root = document.getTrailer().get('Root');
  for (const key of ['EmbeddedFiles', 'JavaScript'])
    if (root.get('Names').isDictionary()) root.get('Names').delete(key);
  for (const page of pages) {
    page.delete('Thumb');
    const kept = itemsOf(page.get('Annots')).filter((note) =>
      ['/Link', '/Widget'].includes(note.get('Subtype').toString()),
    );
    if (page.get('Annots').isArray()) page.put('Annots', kept);
  }
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    if (object.isDictionary()) visit(object, options);
  }
  if (options.answers) for (const field of itemsOf(root.get('AcroForm', 'Fields'))) empty(field);
  const buffer = document.saveToBuffer('garbage,compress');
  return buffer.asUint8Array().slice();
}

const same = (one: Area, other: Area) =>
  one.every((side, at) => Math.abs(side - (other[at] ?? 0)) < 0.01);
const meet = (one: Area, other: Area) =>
  one[0] < other[2] && one[2] > other[0] && one[1] < other[3] && one[3] > other[1];

function visit(object: mupdf.PDFObject, options: CleanOptions): void {
  for (const key of ['AF', 'JS']) object.delete(key);
  if (object.get('AA').isDictionary()) object.delete('AA');
  for (const key of ['A', 'OpenAction']) {
    const kind = object.get(key).isDictionary() ? object.get(key, 'S').toString() : '';
    if (BAD_ACTIONS.has(kind) || (options.links && kind === '/URI')) object.delete(key);
    else if (kind !== '') object.get(key).delete('Next');
  }
  for (const inner of insideOf(object)) visit(inner, options);
}

function empty(field: mupdf.PDFObject, depth = 0): void {
  if (depth > 20) return;
  for (const key of ['V', 'DV', 'RV', 'AP']) field.delete(key);
  for (const kid of itemsOf(field.get('Kids'))) empty(kid, depth + 1);
}

/** Takes out what a page paints on layers that are off, and then the layers. Not inside of forms. */
function cutHiddenLayers(document: mupdf.PDFDocument, pages: readonly mupdf.PDFObject[]): void {
  const layers = document.getTrailer().get('Root', 'OCProperties');
  if (!layers.isDictionary()) return;
  const groups = itemsOf(layers.get('OCGs'));
  const off = new Set(
    groups.filter((_, at) => !document.isLayerVisible(at)).map((one) => one.asIndirect()),
  );
  if (off.size === 0) return;
  for (const page of pages) {
    const names = page.getInheritable('Resources').get('Properties');
    const isOff = (name: string) => names.isDictionary() && off.has(names.get(name).asIndirect());
    const content = contentOf(page);
    const stack: boolean[] = [];
    const cuts: Edit[] = [];
    readOperators(content, (operator, operands, start, end) => {
      const cut = () => cuts.push({ start, end, text: '' });
      if (operator === 'BDC' || operator === 'BMC') {
        const [tag, name] = operands;
        const isHidden =
          operator === 'BDC' &&
          tag !== undefined &&
          name?.kind === 'name' &&
          nameOf(content, tag) === 'OC' &&
          isOff(nameOf(content, name));
        stack.push(isHidden);
        if (isHidden) cut();
      } else if (operator === 'EMC') {
        if (stack.pop() === true) cut();
      } else if (stack.includes(true) && PAINTS.has(operator)) {
        // The path before it has to end.
        cuts.push({ start, end, text: /^[fFBbSs]/.test(operator) && operator !== 'sh' ? 'n' : '' });
      }
    });
    if (cuts.length === 0) continue;
    page.put('Contents', document.addStream(edited(content, cuts), {}));
    for (const [name, layer] of entriesOf(names))
      if (off.has(layer.asIndirect())) names.delete(name);
  }
  const kept = groups.filter((one) => !off.has(one.asIndirect()));
  if (kept.length === 0) document.getTrailer().get('Root').delete('OCProperties');
  else {
    layers.put('OCGs', kept);
    for (const set of [layers.get('D'), ...itemsOf(layers.get('Configs'))])
      for (const key of ['OFF', 'ON', 'Order', 'Locked', 'RBGroups', 'AS'])
        if (set.isDictionary()) set.delete(key);
  }
}
