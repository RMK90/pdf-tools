import type * as mupdf from 'mupdf';
import { edited, type Edit } from '../redact/content.ts';
import { entriesOf } from '../redact/walk.ts';
import type { Content } from './walk.ts';

type PDFObject = mupdf.PDFObject;

/**
 * Writes the changed content of a page. A form can be drawn on many pages, so the page gets a form of its own
 * that has the change, and no other page can lose anything by it.
 */
export function writeContents(
  document: mupdf.PDFDocument,
  page: PDFObject,
  edits: ReadonlyMap<Content, readonly Edit[]>,
  /** Fonts that a piece of content has to know now, by their names. */
  fonts: ReadonlyMap<Content, ReadonlyMap<string, PDFObject>> = new Map(),
): void {
  const all = new Map([...edits].map(([content, own]) => [content, [...own]]));
  /** Forms that a piece of content has to know now, by their names. */
  const added = new Map<Content, Map<string, PDFObject>>();
  for (;;) {
    // The innermost first: each one changes what draws it.
    const [content] = [...all.keys()].sort((a, b) => depthOf(b) - depthOf(a));
    if (content === undefined) return;
    const own = all.get(content) ?? [];
    all.delete(content);
    const bytes = edited(
      content.bytes,
      own.toSorted((a, b) => a.start - b.start),
    );
    const forms = added.get(content);
    const resources = withAdded(document, content, { XObject: forms, Font: fonts.get(content) });
    const { drawnBy } = content;
    if (drawnBy === undefined) {
      page.put('Contents', document.addStream(bytes, {}));
      if (resources !== undefined) page.put('Resources', resources);
      continue;
    }
    const form = document.newDictionary();
    for (const [key, value] of entriesOf(drawnBy.object))
      if (!OF_THE_STREAM.has(key)) form.put(key, into(document, value));
    if (resources !== undefined) form.put('Resources', resources);
    const parent = drawnBy.content;
    const known = added.get(parent) ?? new Map<string, PDFObject>();
    added.set(parent, known);
    const name = freeName(parent, known);
    known.set(name, document.addStream(bytes, form));
    const { start, end } = drawnBy.name;
    all.set(parent, [...(all.get(parent) ?? []), { start, end, text: `/${name}` }]);
  }
}

/**
 * The same object in a copy of the file, where everything has the number that it has in the file. The lines were
 * read in the file, and what is written goes into the copy.
 */
function into(document: mupdf.PDFDocument, value: PDFObject): PDFObject {
  if (value.isIndirect()) return document.newIndirect(value.asIndirect());
  if (value.isArray()) {
    const list = document.newArray();
    for (let at = 0; at < value.length; at++) list.push(into(document, value.get(at)));
    return list;
  }
  if (value.isDictionary()) {
    const own = document.newDictionary();
    for (const [key, one] of entriesOf(value)) own.put(key, into(document, one));
    return own;
  }
  if (value.isName()) return document.newName(value.asName());
  if (value.isInteger()) return document.newInteger(value.asNumber());
  if (value.isReal()) return document.newReal(value.asNumber());
  if (value.isBoolean()) return document.newBoolean(value.asBoolean());
  if (value.isString()) return document.newByteString(value.asByteString());
  return document.newNull();
}

const OF_THE_STREAM = new Set(['Length', 'Filter', 'DecodeParms', 'DL']);

const depthOf = ({ drawnBy }: Content): number =>
  drawnBy === undefined ? 0 : 1 + depthOf(drawnBy.content);

const listIn = ({ resources }: Content, kind: string) =>
  resources.isDictionary() ? resources.get(kind) : resources;

/** A name that nothing of this kind has in a piece of content. */
export function freeName(
  content: Content,
  known: ReadonlyMap<string, PDFObject>,
  kind: 'XObject' | 'Font' = 'XObject',
): string {
  const taken = new Set(entriesOf(listIn(content, kind)).map(([name]) => name));
  for (let nth = 1; ; nth++) {
    const name = `Line${String(nth)}`;
    if (!taken.has(name) && !known.has(name)) return name;
  }
}

/** Lists can be shared with other pages, so this piece of content gets its own. */
function withAdded(
  document: mupdf.PDFDocument,
  content: Content,
  added: Readonly<Record<'XObject' | 'Font', ReadonlyMap<string, PDFObject> | undefined>>,
): PDFObject | undefined {
  const lists = Object.entries(added).filter(([, list]) => list !== undefined && list.size > 0);
  if (lists.length === 0) return undefined;
  const copy = (from: PDFObject) => {
    const to = document.newDictionary();
    for (const [key, value] of entriesOf(from)) to.put(key, into(document, value));
    return to;
  };
  const resources = copy(content.resources);
  for (const [kind, list] of lists) {
    const own = copy(listIn(content, kind));
    for (const [name, one] of list ?? []) own.put(name, one);
    resources.put(kind, own);
  }
  return resources;
}
