import * as mupdf from 'mupdf';
import { insideOf, pagesOf } from '../../../packages/pdf-core/src/redact/hidden.ts';
import { lettersOf, type Letter } from '../../../packages/pdf-core/src/redact/letters.ts';
import { entriesOf, itemsOf } from '../../../packages/pdf-core/src/redact/walk.ts';

/**
 * fact: the file says so in an entry of its own. measured: the picture of the page does not change
 * without it. guess: a number was compared with a limit that somebody chose.
 */
export type Certainty = 'fact' | 'measured' | 'guess';
export interface Found {
  readonly kind: string;
  readonly certainty: Certainty;
  readonly detail: string;
}

const SCALE = 3;
/** Rounding when the same page is drawn twice. */
const SAME = 1;
/** Of 255. Below it people hardly see a letter. A limit that was chosen, not measured. */
const FAINT = 24;
/** In points. */
const TINY = 2;

export type Unseen = Letter & { readonly why: 'outside' | 'unseen' };
export interface PageText {
  readonly unseen: readonly Unseen[];
  readonly faint: string;
  readonly tiny: string;
}

function draw(page: mupdf.PDFPage, withText: boolean) {
  const [x0, y0, x1, y1] = page.getBounds().map((side) => side * SCALE) as [
    number,
    number,
    number,
    number,
  ];
  const box: mupdf.Rect = [Math.floor(x0), Math.floor(y0), Math.ceil(x1), Math.ceil(y1)];
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, box, false);
  pixmap.clear(255);
  const target = new mupdf.DrawDevice(mupdf.Matrix.identity, pixmap);
  // Everything is passed on, but for the letters.
  const names = [
    'fillPath',
    'strokePath',
    'clipPath',
    'clipStrokePath',
    'clipText',
    'clipStrokeText',
    'fillShade',
    'fillImage',
    'fillImageMask',
    'clipImageMask',
    'popClip',
    'beginMask',
    'endMask',
    'beginGroup',
    'endGroup',
    'beginTile',
    'endTile',
    'beginLayer',
    'endLayer',
    ...(withText ? ['fillText', 'strokeText', 'ignoreText'] : []),
  ] as const;
  const pass = Object.fromEntries(
    names.map((name) => [
      name,
      (...values: unknown[]) =>
        (target as unknown as Record<string, (...all: unknown[]) => unknown>)[name]?.(...values),
    ]),
  );
  const device = new mupdf.Device(pass as unknown as ConstructorParameters<typeof mupdf.Device>[0]);
  page.run(device, mupdf.Matrix.scale(SCALE, SCALE));
  device.close();
  target.close();
  const result = { pixels: pixmap.getPixels().slice(), stride: pixmap.getStride(), box };
  pixmap.destroy();
  return result;
}

/** Letters that change nothing on the picture of their page, and those that hardly do. */
export function textOf(page: mupdf.PDFPage): PageText {
  const [all, none] = [draw(page, true), draw(page, false)];
  const [left, top, right, bottom] = all.box;
  const unseen: Unseen[] = [];
  let [faint, tiny] = ['', ''];
  // Those with their ink. The others are the same letters by their place in the line.
  for (const letter of lettersOf(mupdf, page).filter(
    ({ start, text }) => start === undefined && text.trim() !== '',
  )) {
    const [x0, y0, x1, y1] = letter.place.map((side) => side * SCALE) as [
      number,
      number,
      number,
      number,
    ];
    if (x1 <= left || x0 >= right || y1 <= top || y0 >= bottom) {
      unseen.push({ ...letter, why: 'outside' });
      continue;
    }
    let most = 0;
    for (let y = Math.max(top, Math.floor(y0)); y < Math.min(bottom, Math.ceil(y1)); y++)
      for (let x = Math.max(left, Math.floor(x0)); x < Math.min(right, Math.ceil(x1)); x++)
        for (let part = 0; part < 3; part++) {
          const at = (y - top) * all.stride + (x - left) * 3 + part;
          most = Math.max(most, Math.abs((all.pixels[at] ?? 0) - (none.pixels[at] ?? 0)));
        }
    if (most <= SAME) unseen.push({ ...letter, why: 'unseen' });
    else if (y1 - y0 < TINY * SCALE && /[\p{L}\p{N}]/u.test(letter.text)) tiny += letter.text;
    else if (most < FAINT) faint += letter.text;
  }
  return { unseen, faint, tiny };
}

const nameOf = (object: mupdf.PDFObject) => (object.isName() ? object.asName() : '');

export function layersOff(document: mupdf.PDFDocument): number[] {
  return Array.from({ length: document.countLayers() }, (_, at) => at).filter(
    (at) => !document.isLayerVisible(at),
  );
}

const ACTIONS: Readonly<Record<string, string>> = {
  JavaScript: 'script',
  Launch: 'launch',
  SubmitForm: 'submit',
  ImportData: 'import',
  URI: 'web-link',
};

export function find(document: mupdf.PDFDocument): Found[] {
  const found: Found[] = [];
  const add = (kind: string, certainty: Certainty, detail: string) =>
    found.push({ kind, certainty, detail });
  const trailer = document.getTrailer();
  const root = trailer.get('Root');
  const info = entriesOf(trailer.get('Info')).map(([key]) => key);
  if (info.length > 0) add('properties', 'fact', info.join(', '));
  if (document.countVersions() > 1)
    add('earlier-version', 'fact', `${String(document.countVersions())} versions`);
  const off = layersOff(document);
  if (off.length > 0)
    add('hidden-layer', 'fact', off.map((at) => document.getLayerName(at)).join(', '));

  const visit = (object: mupdf.PDFObject) => {
    if (object.get('Metadata').isStream()) add('xmp', 'fact', 'an XML part');
    if (object.get('PieceInfo').isDictionary()) add('private-notes', 'fact', 'notes of a program');
    if (object.get('EF').isDictionary()) add('attachment', 'fact', object.get('F').asString());
    const action = ACTIONS[nameOf(object.get('S'))];
    if (action !== undefined) add(action, 'fact', nameOf(object.get('S')));
    for (const inner of insideOf(object)) visit(inner);
  };
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    if (object.isDictionary()) visit(object);
  }
  const visitField = (field: mupdf.PDFObject, depth = 0) => {
    if (depth > 20) return;
    const value = field.get('V');
    if (
      (value.isString() && value.asString() !== '') ||
      (value.isName() && value.asName() !== 'Off')
    )
      add('filled-field', 'fact', field.get('T').asString());
    for (const kid of itemsOf(field.get('Kids'))) visitField(kid, depth + 1);
  };
  for (const field of itemsOf(root.get('AcroForm', 'Fields'))) visitField(field);

  for (const [at, dictionary] of pagesOf(document).entries()) {
    if (!dictionary.get('Thumb').isNull()) add('thumbnail', 'fact', `page ${String(at + 1)}`);
    for (const note of itemsOf(dictionary.get('Annots'))) {
      const kind = nameOf(note.get('Subtype'));
      if (!['Link', 'Widget', 'Popup'].includes(kind)) add('comment', 'fact', kind);
    }
    const page = document.loadPage(at);
    const { unseen, faint, tiny } = textOf(page);
    page.destroy();
    for (const why of ['outside', 'unseen'] as const) {
      const letters = unseen
        .filter((letter) => letter.why === why)
        .map(({ text }) => text)
        .join('');
      if (letters !== '') add(`text-${why}`, 'measured', letters);
    }
    if (faint !== '') add('text-faint', 'guess', faint);
    if (tiny !== '') add('text-tiny', 'guess', tiny);
  }
  return found;
}
