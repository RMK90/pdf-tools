import type * as mupdf from 'mupdf';
import { writeProperties } from '../properties.ts';
import { namesIn, withoutLabels } from './content.ts';
import { bytesOf, contentOf, entriesOf, itemsOf, looksOf } from './walk.ts';

type PDFObject = mupdf.PDFObject;

/** All that a document or a page keeps. Anything else, also what nobody knows yet, goes. */
const OF_DOCUMENT = new Set(
  'Type Version Extensions Pages AcroForm OCProperties ViewerPreferences PageLayout Lang'.split(
    ' ',
  ),
);
const OF_PAGE = new Set(
  (
    'Type Parent Resources MediaBox CropBox BleedBox TrimBox ArtBox Rotate Contents Annots Group ' +
    'UserUnit Tabs'
  ).split(' '),
);
/** Keys that can repeat the words of a page, wherever they are. */
export const TELLING = [
  'ActualText',
  'AF',
  'Alternates',
  'JS',
  'LastModified',
  'Metadata',
  'OPI',
  'PieceInfo',
  'StructParent',
  'StructParents',
  'Thumb',
];
/** Notes that are files, sounds, films or models. The check looks for these too. */
export const HOLDERS = new Set(
  ['FileAttachment', 'Sound', 'Movie', 'Screen', 'RichMedia', '3D', 'Redact', 'TrapNet'].map(
    (name) => `/${name}`,
  ),
);
/** Actions that can hold or run anything. A link to a page or an address stays. */
const ACTIONS = new Set(['/GoTo', '/URI', '/Named', '/ResetForm']);

const numberOf = (object: PDFObject) => object.asIndirect();

export const pagesOf = (document: mupdf.PDFDocument): PDFObject[] =>
  Array.from({ length: document.countPages() }, (_, at) => document.findPage(at));

/**
 * Pages can take their resources from the branch above. The engine gives a page that it cuts a list
 * of its own, and the old picture would stay in the list of the branch.
 */
export function ownResources(pages: readonly PDFObject[]): void {
  const branches = new Map<number, PDFObject>();
  for (const page of pages) {
    if (!page.get('Resources').isDictionary()) {
      const inherited = page.getInheritable('Resources');
      if (inherited.isDictionary()) page.put('Resources', inherited);
    }
    for (let up = page.get('Parent'); up.isDictionary(); up = up.get('Parent')) {
      if (branches.has(numberOf(up))) break;
      branches.set(numberOf(up), up);
    }
  }
  for (const branch of branches.values()) branch.delete('Resources');
}

/**
 * Pictures, forms and patterns stay in a file as long as a list names them, also if nothing draws
 * them. Many programs write one list for all pages. Takes out the names that nobody with the list uses.
 */
export function forgetUnused(document: mupdf.PDFDocument, pages: readonly PDFObject[]): void {
  const lists = new Map<string, { readonly list: PDFObject; readonly names: Set<string> }>();
  const use = (holder: string, resources: PDFObject, names: ReadonlySet<string>) => {
    if (!resources.isDictionary()) return;
    for (const kind of ['XObject', 'Pattern', 'Shading', 'Properties']) {
      const list = resources.get(kind);
      if (!list.isDictionary()) continue;
      const number = numberOf(list) || numberOf(resources);
      const key = `${kind} ${number === 0 ? holder : String(number)}`;
      const known = lists.get(key) ?? { list, names: new Set<string>() };
      lists.set(key, known);
      for (const name of names) known.names.add(name);
    }
  };
  const readForm = (form: PDFObject) => namesIn(safeBytes(form) ?? new Uint8Array());
  for (const [at, page] of pages.entries()) {
    const names = namesIn(contentOf(page));
    // Forms without a list of their own use that of the page.
    const forms = [
      ...itemsOf(page.get('Annots')).flatMap(looksOf),
      ...entriesOf(page.get('Resources', 'XObject')).flatMap(([, form]) =>
        isForm(form) ? [form] : [],
      ),
    ];
    for (const form of forms)
      if (!form.get('Resources').isDictionary()) for (const name of readForm(form)) names.add(name);
    use(`page ${String(at)}`, page.get('Resources'), names);
  }
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    const isPattern = object.isStream() && object.get('PatternType').isNumber();
    if (isForm(object) || isPattern)
      use(`form ${String(at)}`, object.get('Resources'), readForm(object));
  }
  for (const { list, names } of lists.values())
    for (const [name] of entriesOf(list)) if (!names.has(name)) list.delete(name);
}

export const isForm = (object: PDFObject) =>
  object.isStream() && object.get('Subtype').toString() === '/Form';

/** What went besides the words under the boxes, as far as people should know. */
export interface Cleared {
  readonly wasSigned: boolean;
  /** Pages that lost a note, so that they look different. */
  readonly pages: ReadonlySet<number>;
}

/** Takes out everything that can repeat the text of a page without being part of it. */
export function clearDocument(document: mupdf.PDFDocument, pages: readonly PDFObject[]): Cleared {
  writeProperties(document, 'remove');
  const trailer = document.getTrailer();
  const root = trailer.get('Root');
  const form = root.get('AcroForm');
  const wasSigned = forgetSignatures(form) || root.get('Perms').isDictionary();
  for (const [key] of entriesOf(root)) if (!OF_DOCUMENT.has(key)) root.delete(key);
  if (form.isDictionary()) for (const key of ['XFA', 'CO', 'SigFlags']) form.delete(key);
  renameLayers(document, root.get('OCProperties'));

  const changed = new Set<number>();
  for (const [at, page] of pages.entries()) {
    for (const [key] of entriesOf(page)) if (!OF_PAGE.has(key)) page.delete(key);
    const notes = itemsOf(page.get('Annots'));
    const kept = notes.filter((note) => !HOLDERS.has(note.get('Subtype').toString()));
    if (kept.length < notes.length) {
      changed.add(at);
      page.put('Annots', kept);
    }
  }
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    if (object.isDictionary()) clearObject(object);
  }
  return { wasSigned, pages: changed };
}

function clearObject(object: PDFObject): void {
  clearLists(object);
  const isDrawn = object.isStream() && ['/Form', 'null'].includes(object.get('Subtype').toString());
  // Without a type it is the content of a page, or something that has no labels anyway.
  if (!isDrawn || !['/XObject', '/Pattern', 'null'].includes(object.get('Type').toString())) return;
  const content = safeBytes(object);
  const clean = content === undefined ? undefined : withoutLabels(content);
  if (clean !== undefined && clean !== content) object.writeStream(clean);
}

function clearLists(object: PDFObject): void {
  for (const key of TELLING) object.delete(key);
  if (object.get('AA').isDictionary()) object.delete('AA');
  const action = object.get('A');
  if (action.isDictionary() && action.get('S').isName()) {
    if (!ACTIONS.has(action.get('S').toString())) object.delete('A');
    else action.delete('Next');
  }
  for (const inner of insideOf(object)) clearLists(inner);
}

/** Lists that are written inside an object, without a number of their own. */
export function insideOf(object: PDFObject): PDFObject[] {
  const values = object.isArray() ? itemsOf(object) : entriesOf(object).map(([, value]) => value);
  return values.flatMap((value) => {
    if (value.isIndirect()) return [];
    if (value.isDictionary()) return [value];
    return value.isArray() ? insideOf(value) : [];
  });
}

/** Undefined for data that the engine cannot read, which is then no content either. */
function safeBytes(stream: PDFObject): Uint8Array | undefined {
  try {
    return bytesOf(stream);
  } catch {
    return undefined;
  }
}

/** Layers stay, since pages need them, but their names can say anything. */
function renameLayers(document: mupdf.PDFDocument, layers: PDFObject): void {
  if (!layers.isDictionary()) return;
  for (const [at, layer] of itemsOf(layers.get('OCGs')).entries()) {
    layer.put('Name', document.newString(`Layer ${String(at + 1)}`));
    layer.delete('Usage');
  }
  for (const set of [layers.get('D'), ...itemsOf(layers.get('Configs'))])
    if (set.isDictionary()) for (const key of ['Order', 'Name', 'Creator', 'AS']) set.delete(key);
}

/** A signature is broken by any change, and its certificate names people. */
export function forgetSignatures(form: PDFObject): boolean {
  let wasSigned = false;
  const visit = (field: PDFObject, isSignature: boolean, depth: number) => {
    if (!field.isDictionary() || depth > 20) return;
    const isOne = isSignature || field.get('FT').toString() === '/Sig';
    if (isOne && field.get('V').isDictionary()) {
      wasSigned = true;
      field.delete('V');
    }
    if (isOne) for (const key of ['Lock', 'SV']) field.delete(key);
    for (const kid of itemsOf(field.get('Kids'))) visit(kid, isOne, depth + 1);
  };
  if (form.isDictionary()) for (const field of itemsOf(form.get('Fields'))) visit(field, false, 0);
  return wasSigned;
}

/**
 * A field without its place on the page would keep its value, and the same value can be shown in
 * other places. All of them go. Returns the pages that showed one.
 */
export function forgetFields(
  document: mupdf.PDFDocument,
  pages: readonly PDFObject[],
  places: readonly PDFObject[],
): Set<number> {
  const gone = new Set<number>();
  const add = (field: PDFObject, depth = 0) => {
    if (depth > 20 || !field.isDictionary()) return;
    gone.add(numberOf(field));
    for (const kid of itemsOf(field.get('Kids'))) add(kid, depth + 1);
  };
  for (const place of places) {
    let field = place;
    // The field itself is the one with a name.
    while (field.get('T').isNull() && field.get('Parent').isDictionary())
      field = field.get('Parent');
    add(field);
    gone.add(numberOf(place));
    for (let up: PDFObject = field; up.isDictionary(); up = up.get('Parent'))
      for (const key of ['V', 'DV', 'RV', 'TU', 'TM', 'Opt', 'MK']) up.delete(key);
    const holder = field.get('Parent');
    const [list, key] = holder.isDictionary()
      ? [holder, 'Kids']
      : [document.getTrailer().get('Root', 'AcroForm'), 'Fields'];
    if (list.isDictionary())
      list.put(
        key,
        itemsOf(list.get(key)).filter((item) => !gone.has(numberOf(item))),
      );
  }
  gone.delete(0);
  const changed = new Set<number>();
  if (gone.size === 0) return changed;
  for (const [at, page] of pages.entries()) {
    const notes = itemsOf(page.get('Annots'));
    const kept = notes.filter((note) => !gone.has(numberOf(note)));
    if (kept.length === notes.length) continue;
    page.put('Annots', kept);
    changed.add(at);
  }
  return changed;
}
