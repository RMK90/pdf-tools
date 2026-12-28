import type * as mupdf from 'mupdf';
import type { ShareBox } from '../engine.ts';
import { HOLDERS, insideOf, pagesOf } from '../redact/hidden.ts';
import { areaIn } from '../redact/shapes.ts';
import { bytesOf, entriesOf, itemsOf } from '../redact/walk.ts';
import { layersOf } from './layers.ts';
import type { Finding, Inspected, Thing } from './things.ts';

type PDFObject = mupdf.PDFObject;

const MOST_TEXT = 500;
/** A file can have a link on every word. The others are only counted. */
const MOST_FINDINGS = 300;
const NO_COMMENT = new Set(['Link', 'Widget', 'Popup']);

const wordOf = (value: PDFObject) => (value.isName() ? value.asName() : '');
const textOf = (value: PDFObject): string => {
  if (value.isString()) return value.asString().slice(0, MOST_TEXT);
  if (!value.isStream()) return '';
  try {
    return new TextDecoder().decode(bytesOf(value).subarray(0, MOST_TEXT));
  } catch {
    return '';
  }
};

/** A file can be named in several ways, and an address is one too. */
const targetOf = (value: PDFObject): string =>
  value.isDictionary()
    ? (['UF', 'F', 'Unix', 'DOS', 'Mac'].map((key) => textOf(value.get(key))).find(Boolean) ?? '')
    : textOf(value);

export interface ActionKind {
  readonly thing: Thing;
  readonly text: (action: PDFObject) => string;
}
export const actionKinds: Readonly<Record<string, ActionKind>> = {
  JavaScript: { thing: 'scripts', text: (action) => textOf(action.get('JS')) },
  Rendition: { thing: 'scripts', text: (action) => textOf(action.get('JS')) },
  Launch: {
    thing: 'launch',
    text: (action) => targetOf(action.get('F')) || targetOf(action.get('Win')),
  },
  SubmitForm: { thing: 'submit', text: (action) => targetOf(action.get('F')) },
  ImportData: { thing: 'submit', text: (action) => targetOf(action.get('F')) },
  URI: { thing: 'web-links', text: (action) => textOf(action.get('URI')) },
  GoToR: { thing: 'web-links', text: (action) => targetOf(action.get('F')) },
  GoToE: { thing: 'web-links', text: (action) => targetOf(action.get('F')) },
};

/** Which kind of action a list is, if it is one that the tool looks for. */
export function actionIn(list: PDFObject): ActionKind | undefined {
  const name = wordOf(list.get('S'));
  // One that plays something is only of interest with a script.
  if (name === 'Rendition' && list.get('JS').isNull()) return undefined;
  return Object.hasOwn(actionKinds, name) ? actionKinds[name] : undefined;
}

interface Place {
  readonly page?: number;
  readonly boxes?: readonly ShareBox[];
}

/** Everything that an entry of the file says. It takes no pictures, so it is quick. */
export function factsOf(document: mupdf.PDFDocument): Inspected {
  const found = new Map<string, Finding>();
  const add = (finding: Finding) => {
    const { thing, text, name = '', author = '' } = finding;
    // The same address on every page is one thing to read.
    const isSame = thing !== 'comments' && thing !== 'answers' && thing !== 'attachments';
    const key = isSame ? `${thing}\n${name}\n${author}\n${text}` : `${thing} ${String(found.size)}`;
    const known = found.get(key);
    found.set(
      key,
      known === undefined
        ? finding
        : { ...known, count: (known.count ?? 1) + (finding.count ?? 1) },
    );
  };
  const root = document.getTrailer().get('Root');

  propertiesOf(document, add);
  const versions = document.countVersions() - 1;
  if (versions > 0) add({ thing: 'versions', text: '', count: versions });
  const layers = layersOf(document);
  for (const layer of layers.hidden)
    add({ thing: 'hidden-layers', text: textOf(layer.get('Name')) });
  for (const layer of layers.shown) add({ thing: 'shown-layers', text: textOf(layer.get('Name')) });

  const seen = new Set<number>();
  const files = new Set<number>();
  const visit = (list: PDFObject, place: Place) => {
    const action = actionIn(list);
    if (action !== undefined) add({ thing: action.thing, text: action.text(list), ...place });
    if (list.get('EF').isDictionary() && !files.has(list.asIndirect())) {
      if (list.asIndirect() !== 0) files.add(list.asIndirect());
      add({ thing: 'attachments', text: targetOf(list), ...place });
    }
    const notes = list.get('PieceInfo');
    for (const [name] of entriesOf(notes)) add({ thing: 'private-notes', text: name });
    for (const inner of insideOf(list)) visit(inner, place);
  };
  /** What a note or a field does, and all that only it leads to. */
  const follow = (list: PDFObject, place: Place, depth = 0) => {
    if (!list.isDictionary() || depth > 4) return;
    const number = list.asIndirect();
    if (number !== 0 && seen.has(number)) return;
    seen.add(number);
    visit(list, place);
    for (const key of ['A', 'AA', 'Next', 'FS', 'PA']) {
      const next = list.get(key);
      for (const one of next.isArray() ? itemsOf(next) : [next])
        if (one.isIndirect()) follow(one, place, depth + 1);
      if (key === 'AA')
        for (const [, one] of entriesOf(next)) if (one.isIndirect()) follow(one, place, depth + 1);
    }
  };

  for (const [at, page] of pagesOf(document).entries()) {
    if (!page.get('Thumb').isNull()) add({ thing: 'thumbnails', text: '' });
    const notes = itemsOf(page.get('Annots')).filter((note) => note.isDictionary());
    if (notes.length === 0) continue;
    const place = placesOn(document, at);
    for (const note of notes) {
      const where = { page: at, boxes: place(note) };
      const kind = wordOf(note.get('Subtype'));
      follow(note, where);
      if (HOLDERS.has(`/${kind}`)) {
        // Named by its file, if it has one.
        if (!note.get('FS', 'EF').isDictionary() && kind !== 'TrapNet' && kind !== 'Redact')
          add({ thing: 'attachments', text: targetOf(note.get('T')), name: kind, ...where });
      } else if (!NO_COMMENT.has(kind)) {
        const [text, author] = [textOf(note.get('Contents')), textOf(note.get('T'))];
        add({ thing: 'comments', text, name: kind, ...(author && { author }), ...where });
      }
    }
  }
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    if (object.isDictionary() && !seen.has(at)) visit(object, {});
  }
  const scripts = root.get('Names', 'JavaScript');
  if (scripts.isDictionary() && ![...found.values()].some(({ thing }) => thing === 'scripts'))
    add({ thing: 'scripts', text: '' });

  const form = root.get('AcroForm');
  if (form.isDictionary()) {
    for (const field of itemsOf(form.get('Fields'))) answersOf(field, '', add);
    if (xfaOf(form).includes('<script')) add({ thing: 'scripts', text: '', name: 'XFA' });
  }
  const all = [...found.values()];
  const counts = new Map<string, number>();
  const findings: Finding[] = [];
  const rest = new Map<string, number>();
  for (const finding of all) {
    const count = (counts.get(finding.thing) ?? 0) + 1;
    counts.set(finding.thing, count);
    if (count <= MOST_FINDINGS) findings.push(finding);
    else rest.set(finding.thing, (rest.get(finding.thing) ?? 0) + (finding.count ?? 1));
  }
  return {
    findings,
    more: Object.fromEntries(rest),
    isSigned: isSigned(document),
  };
}

/** Where a note stands, in shares of its page. */
function placesOn(document: mupdf.PDFDocument, at: number): (note: PDFObject) => ShareBox[] {
  const page = document.loadPage(at);
  const [x0, y0, x1, y1] = page.getBounds();
  const transform = page.getTransform();
  page.destroy();
  return (note) => {
    const [a = 0, b = 0, c = 0, d = 0] = itemsOf(note.get('Rect')).map((side) =>
      side.isNumber() ? side.asNumber() : 0,
    );
    const [left, top, right, bottom] = areaIn(
      [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)],
      transform,
    );
    const within = (value: number) => Math.min(1, Math.max(0, value));
    const [x, y] = [within((left - x0) / (x1 - x0)), within((top - y0) / (y1 - y0))];
    return [
      {
        x,
        y,
        width: within((right - x0) / (x1 - x0)) - x,
        height: within((bottom - y0) / (y1 - y0)) - y,
      },
    ];
  };
}

/** Buttons have no answer, and a signature is no answer either. */
function answersOf(field: PDFObject, kind: string, add: (one: Finding) => void, depth = 0): void {
  if (depth > 20 || !field.isDictionary()) return;
  const own = wordOf(field.get('FT')) || kind;
  const value = field.get('V');
  const text = value.isArray()
    ? itemsOf(value).map(textOf).join(', ')
    : value.isName()
      ? value.asName()
      : textOf(value);
  if (own !== 'Sig' && text !== '' && !(value.isName() && text === 'Off'))
    add({ thing: 'answers', text, name: textOf(field.get('TU')) || textOf(field.get('T')) });
  for (const kid of itemsOf(field.get('Kids'))) answersOf(kid, own, add, depth + 1);
}

/** A second description of a form, in XML. */
function xfaOf(form: PDFObject): string {
  const parts = form.get('XFA');
  return (parts.isArray() ? itemsOf(parts) : [parts])
    .filter((part) => part.isStream())
    .map((part) => {
      try {
        return new TextDecoder().decode(bytesOf(part));
      } catch {
        return '';
      }
    })
    .join('');
}

export function isSigned(document: mupdf.PDFDocument): boolean {
  const root = document.getTrailer().get('Root');
  if (root.get('Perms').isDictionary()) return true;
  const visit = (field: PDFObject, kind: string, depth: number): boolean => {
    if (depth > 20 || !field.isDictionary()) return false;
    const own = wordOf(field.get('FT')) || kind;
    if (own === 'Sig' && field.get('V').isDictionary()) return true;
    return itemsOf(field.get('Kids')).some((kid) => visit(kid, own, depth + 1));
  };
  return itemsOf(root.get('AcroForm', 'Fields')).some((field) => visit(field, '', 0));
}

function propertiesOf(document: mupdf.PDFDocument, add: (one: Finding) => void): void {
  const said = new Set<string>();
  const say = (name: string, value: string) => {
    const text = value.trim().slice(0, MOST_TEXT);
    if (text === '' || said.has(text)) return;
    said.add(text);
    add({ thing: 'properties', text, name });
  };
  for (const [key, value] of entriesOf(document.getTrailer().get('Info')))
    say(key, value.isName() ? value.asName() : textOf(value));
  const main = document.getTrailer().get('Root', 'Metadata');
  if (main.isStream()) {
    try {
      const xml = new TextDecoder().decode(bytesOf(main).subarray(0, 1_000_000));
      for (const [name, value] of valuesIn(xml)) say(name, value);
    } catch {
      // The part is there, and nobody can read it.
    }
    if (said.size === 0) add({ thing: 'properties', text: '', name: 'XMP' });
  }
  // Pictures and drawings can have such a part of their own.
  let others = 0;
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    if (object.isStream() && at !== main.asIndirect() && wordOf(object.get('Type')) === 'Metadata')
      others++;
  }
  if (others > 0) add({ thing: 'properties', text: '', name: 'XMP', count: others });
}

const MOST_VALUES = 60;
const PLAIN: Readonly<Record<string, string>> = {
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  amp: '&',
};

/** What stands between the innermost tags, and in their attributes, with the name of the tag. */
function valuesIn(xml: string): [string, string][] {
  const values: [string, string][] = [];
  const plain = (text: string) =>
    text.replace(/&(lt|gt|quot|apos|amp);/g, (_, name: string) => PLAIN[name] ?? '');
  let name = '';
  for (const [, tag, attributes = '', text = ''] of xml.matchAll(
    /<([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*\/?>([^<]*)/g,
  )) {
    if (tag === undefined) continue;
    if (!tag.startsWith('rdf:')) name = tag;
    for (const [, key = '', quoted = ''] of attributes.matchAll(
      /([\w:.-]+)\s*=\s*("[^"]*"|'[^']*')/g,
    ))
      if (!/^(?:xmlns|rdf|xml|x)(?::|$)/.test(key)) values.push([key, plain(quoted.slice(1, -1))]);
    if (text.trim() !== '') values.push([name, plain(text)]);
    if (values.length > MOST_VALUES) break;
  }
  return values;
}
