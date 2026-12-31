import * as mupdf from 'mupdf';

export type Box = readonly number[];

export interface PageSnapshot {
  readonly label: string;
  readonly mediaBox: Box;
  readonly cropBox: Box;
  readonly rotation: number;
  readonly text: string;
  readonly links: { readonly internal: number; readonly external: number };
  /** Number of annotations of each type. Links and form fields are counted on their own. */
  readonly annotations: Readonly<Record<string, number>>;
  readonly widgets: number;
}

export interface Bookmark {
  readonly title: string;
  /** Counted from 1. Null if it does not lead to a page of this document. */
  readonly page: number | null;
  readonly children: readonly Bookmark[];
}

export interface FormField {
  readonly name: string;
  readonly type: string;
}

/** The structure of a document, in a form that is equal whenever the documents are equivalent. */
export interface PdfSnapshot {
  readonly encryption: string | null;
  readonly metadata: Readonly<Record<string, string>>;
  readonly outline: readonly Bookmark[];
  readonly fields: readonly FormField[];
  readonly attachments: readonly string[];
  readonly pages: readonly PageSnapshot[];
  /** Each page in reading order, in the cases that read it. */
  readonly read?: readonly string[];
  /** Words with their places, links and bookmarks, in the cases that read as the editor does. */
  readonly reader?: readonly string[];
  /** What is different in the second input, in the cases that compare. */
  readonly compared?: readonly string[];
  /** What the first input holds that its pages do not show, in the cases that inspect it. */
  readonly found?: readonly string[];
  /** What a repair of the Arabic text did to the first input, or why it did nothing. */
  readonly repaired?: readonly string[];
  /** What each page had before a text layer, and which pages got one. */
  readonly layered?: readonly string[];
  /** Headings, paragraphs, lists, tables and pictures, in the cases that ask for them. */
  readonly blocks?: readonly string[];
  /** What a Word file of the first input does not have, and its text, in the cases that make one. */
  readonly word?: readonly string[];
  /** The same of an Excel file. */
  readonly excel?: readonly string[];
}

export function openPdf(bytes: Uint8Array, password?: string): mupdf.PDFDocument {
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  if (pdf.needsPassword() && pdf.authenticatePassword(password ?? '') === 0) {
    throw new Error('The password is missing or wrong');
  }
  return pdf;
}

export function snapshotPdf(bytes: Uint8Array, password?: string): PdfSnapshot {
  const pdf = openPdf(bytes, password);
  try {
    const encryption = pdf.getMetaData('encryption');
    return {
      encryption: encryption === undefined || encryption === 'None' ? null : encryption,
      metadata: normaliseInfo(readInfo(pdf)),
      outline: readOutline(pdf.loadOutline() ?? []),
      fields: readFields(pdf.getTrailer().get('Root', 'AcroForm', 'Fields')),
      attachments: Object.keys(pdf.getEmbeddedFiles()).sort(),
      pages: Array.from({ length: pdf.countPages() }, (_, index) => readPage(pdf, index)),
    };
  } finally {
    pdf.destroy();
  }
}

/** The text of a golden file. */
export const goldenText = (snapshot: PdfSnapshot): string =>
  `${JSON.stringify(snapshot, null, 2)}\n`;

/** Hides values that change from run to run, and puts the entries in a fixed order. */
export function normaliseInfo(info: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(info)
      .map(([key, value]) => {
        if (key === 'CreationDate' || key === 'ModDate') return [key, '<date>'] as const;
        if (key === 'Producer') return [key, '<producer>'] as const;
        return [key, value] as const;
      })
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
}

function readInfo(pdf: mupdf.PDFDocument): Record<string, string> {
  const info: Record<string, string> = {};
  const dictionary = pdf.getTrailer().get('Info');
  if (dictionary.isDictionary()) {
    dictionary.forEach((value, key) => {
      info[String(key)] = value.isString() ? value.asString() : value.toString();
    });
  }
  return info;
}

type OutlineItems = NonNullable<ReturnType<mupdf.PDFDocument['loadOutline']>>;

function readOutline(items: OutlineItems): Bookmark[] {
  return items.map(({ title = '', page, down }) => ({
    title,
    page: page === undefined || page < 0 ? null : page + 1,
    children: readOutline(down ?? []),
  }));
}

/** Walks the tree of fields. A field without a name of its own only adds a widget to its parent. */
function readFields(fields: mupdf.PDFObject, parent = ''): FormField[] {
  const found: FormField[] = [];
  if (!fields.isArray()) return found;
  fields.forEach((field) => {
    const own = field.get('T');
    if (!own.isString()) return;
    const name = [parent, own.asString()].filter(Boolean).join('.');
    const below = readFields(field.get('Kids'), name);
    if (below.length > 0) found.push(...below);
    else found.push({ name, type: fieldType(field) });
  });
  return found;
}

function fieldType(field: mupdf.PDFObject): string {
  const flags = field.getInheritable('Ff');
  const has = (bit: number) => flags.isNumber() && (flags.asNumber() & bit) !== 0;
  const type = field.getInheritable('FT');
  switch (type.isName() ? type.asName() : '') {
    case 'Tx':
      return 'text';
    case 'Btn':
      if (has(mupdf.PDFWidget.BTN_FIELD_IS_RADIO)) return 'radio';
      return has(mupdf.PDFWidget.BTN_FIELD_IS_PUSHBUTTON) ? 'button' : 'checkbox';
    case 'Ch':
      return has(mupdf.PDFWidget.CH_FIELD_IS_COMBO) ? 'combobox' : 'listbox';
    case 'Sig':
      return 'signature';
    default:
      return 'unknown';
  }
}

function readPage(pdf: mupdf.PDFDocument, index: number): PageSnapshot {
  const dictionary = pdf.findPage(index);
  const page = pdf.loadPage(index);
  const mediaBox = readBox(dictionary.getInheritable('MediaBox')) ?? [];
  const rotation = dictionary.getInheritable('Rotate');
  const links = page.getLinks();
  const external = links.filter((link) => link.isExternal()).length;

  const annotations: Record<string, number> = {};
  const types = page.getAnnotations().map((annotation) => annotation.getType());
  for (const type of types.sort()) annotations[type] = (annotations[type] ?? 0) + 1;

  return {
    label: page.getLabel(),
    mediaBox,
    cropBox: readBox(dictionary.getInheritable('CropBox')) ?? mediaBox,
    rotation: rotation.isNumber() ? ((rotation.asNumber() % 360) + 360) % 360 : 0,
    text: page.toStructuredText('').asText().trim(),
    links: { internal: links.length - external, external },
    annotations,
    widgets: page.getWidgets().length,
  };
}

function readBox(box: mupdf.PDFObject): number[] | undefined {
  if (!box.isArray()) return undefined;
  return [0, 1, 2, 3].map((at) => Math.round(box.get(at).asNumber() * 100) / 100);
}
