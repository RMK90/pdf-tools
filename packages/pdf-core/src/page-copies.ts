import type * as mupdf from 'mupdf';

type Pdf = mupdf.PDFDocument;
type PdfObject = mupdf.PDFObject;

/** What a page can have from the pages above it in the tree of the file. */
const INHERITED = ['Resources', 'MediaBox', 'CropBox', 'Rotate'];
/** What says where something stands in the file, which is true of the original alone. */
const OF_THE_ORIGINAL = new Set(['Parent', 'Annots', 'StructParents', 'StructParent', 'B']);

/**
 * Adds copies of pages at the end of an open file, in this order, each with marks, links and fields of its own.
 * Letters, pictures and fonts are shared, so a copy takes next to no room. The same file with the same pages gives the
 * same objects with the same numbers each time (docs/tools/edit-pdf-pages.md, "A copy of a page").
 */
export function addPageCopies(document: Pdf, pages: readonly number[]): void {
  const names = new FieldNames(document);
  for (const page of pages) copyPage(document, document.findPage(page), names);
}

function copyPage(document: Pdf, original: PdfObject, names: FieldNames): void {
  const page = document.newDictionary();
  for (const key of INHERITED) {
    const value = original.getInheritable(key);
    if (!value.isNull()) page.put(key, own(document, value));
  }
  original.forEach((value, name) => {
    const key = String(name);
    if (!OF_THE_ORIGINAL.has(key) && !INHERITED.includes(key)) page.put(key, own(document, value));
  });
  const copy = document.addObject(page);
  const list = original.get('Annots');
  if (list.isArray() && list.length > 0) copyThings(document, { original, copy, list }, names);
  document.insertPage(-1, copy);
}

interface OnPage {
  readonly original: PdfObject;
  readonly copy: PdfObject;
  readonly list: PdfObject;
}

/** Marks, links and fields. What they say of each other, they say of the copies of each other. */
function copyThings(document: Pdf, { original, copy, list }: OnPage, names: FieldNames): void {
  const things = Array.from({ length: list.length }, (_, at) => list.get(at)).filter((thing) =>
    thing.isDictionary(),
  );
  const made = things.map(() => document.addObject(document.newDictionary()));
  const copies = new Map([[original.asIndirect(), copy]]);
  for (const [at, thing] of things.entries()) {
    const one = made[at];
    if (one !== undefined && thing.isIndirect()) copies.set(thing.asIndirect(), one);
  }
  /** Fields that are shown in several places, by their number in the file. */
  const fields = new Map<number, PdfObject>();
  const annotations = document.newArray();
  for (const [at, thing] of things.entries()) {
    const one = made[at];
    if (one === undefined) continue;
    const isField = thing.get('Subtype').asName() === 'Widget';
    thing.forEach((value, name) => {
      const key = String(name);
      if (key === 'StructParent' || (isField && key === 'Parent')) return;
      const known = value.isIndirect() ? copies.get(value.asIndirect()) : undefined;
      // The window of a note that no list names belongs to the original.
      if (key === 'Popup' && known === undefined) return;
      if (key === 'AP') one.put(key, ownLooks(document, value));
      else one.put(key, known ?? own(document, value));
    });
    one.put('P', copy);
    if (isField) addField(document, thing, one, { fields, names });
    annotations.push(one);
  }
  copy.put('Annots', annotations);
}

/**
 * A field of the copy has a name of its own, or both would be one field with one answer. It hangs where the
 * original does. One that is shown in several places keeps those on this page.
 */
function addField(
  document: Pdf,
  original: PdfObject,
  copy: PdfObject,
  { fields, names }: { readonly fields: Map<number, PdfObject>; readonly names: FieldNames },
): void {
  const parent = original.get('Parent');
  if (!original.get('T').isNull() || !parent.isDictionary()) {
    names.place(original, copy);
    withoutSignature(copy);
    return;
  }
  const number = parent.asIndirect();
  let field = fields.get(number);
  if (field === undefined) {
    field = document.addObject(document.newDictionary());
    fields.set(number, field);
    for (const [key, value] of entriesOf(parent))
      if (key !== 'Kids' && key !== 'Parent') field.put(key, own(document, value));
    field.put('Kids', document.newArray());
    names.place(parent, field);
    withoutSignature(field);
  }
  copy.put('Parent', field);
  field.get('Kids').push(copy);
}

/** A signature is for the file as it was signed. */
function withoutSignature(field: PdfObject): void {
  if (field.getInheritable('FT').asName() === 'Sig') field.delete('V');
}

/** Gives fields names that no other field beside them has. */
class FieldNames {
  readonly #document: Pdf;
  /** By the number of what they hang on. 0 stands for the form itself. */
  readonly #taken = new Map<number, Set<string>>();

  constructor(document: Pdf) {
    this.#document = document;
  }

  place(original: PdfObject, copy: PdfObject): void {
    const parent = original.get('Parent');
    const hangs = parent.isDictionary();
    const beside = hangs ? parent.get('Kids') : this.#all();
    if (hangs) copy.put('Parent', parent);
    const name = original.get('T');
    if (name.isString()) {
      const taken = this.#namesIn(hangs && parent.isIndirect() ? parent.asIndirect() : 0, beside);
      const wanted = name.asString();
      let free = wanted;
      for (let number = 2; taken.has(free); number++) free = `${wanted}_${String(number)}`;
      taken.add(free);
      copy.put('T', this.#document.newString(free));
    }
    if (beside?.isArray() === true) beside.push(copy);
  }

  #all(): PdfObject | undefined {
    const fields = this.#document.getTrailer().get('Root', 'AcroForm', 'Fields');
    return fields.isArray() ? fields : undefined;
  }

  #namesIn(number: number, fields: PdfObject | undefined): Set<string> {
    const known = this.#taken.get(number);
    if (known !== undefined) return known;
    const names = new Set<string>();
    fields?.forEach((field) => {
      const name = field.get('T');
      if (name.isString()) names.add(name.asString());
    });
    this.#taken.set(number, names);
    return names;
  }
}

/** What stands in the object itself is copied with it, and what it leads to is shared. */
function own(document: Pdf, value: PdfObject): PdfObject {
  if (value.isIndirect()) return value;
  if (value.isArray()) {
    const copy = document.newArray();
    value.forEach((one) => {
      copy.push(own(document, one));
    });
    return copy;
  }
  if (!value.isDictionary()) return value;
  const copy = document.newDictionary();
  for (const [key, one] of entriesOf(value)) copy.put(key, own(document, one));
  return copy;
}

/** How a mark or a field looks is written over when somebody changes it, so each has its own. */
function ownLooks(document: Pdf, value: PdfObject): PdfObject {
  if (value.isStream()) {
    const copy = document.newDictionary();
    for (const [key, one] of entriesOf(value))
      if (key !== 'Length') copy.put(key, own(document, one));
    return document.addRawStream(value.readRawStream(), copy);
  }
  if (!value.isDictionary()) return value;
  const copy = document.newDictionary();
  for (const [key, one] of entriesOf(value)) copy.put(key, ownLooks(document, one));
  return copy;
}

function entriesOf(value: PdfObject): (readonly [key: string, value: PdfObject])[] {
  const entries: (readonly [string, PdfObject])[] = [];
  value.forEach((one, name) => {
    entries.push([String(name), one]);
  });
  return entries;
}
