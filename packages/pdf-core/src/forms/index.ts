import * as mupdf from 'mupdf';
import type { PageSize } from '../engine.ts';
import { pageFrame, seenToPage } from '../page-frame.ts';
import { FontSheet } from '../text/font-sheet.ts';
import type { TextFonts } from '../text/fonts.ts';
import { canBeWrittenByEngine, putFrame, writeAppearance } from './appearance.ts';

interface FieldFacts {
  /** The same for every place that shows one field. Values are given under it. */
  readonly key: string;
  readonly page: number;
  /** From the top left corner of the page as people see it, in points. */
  readonly box: readonly [x: number, y: number, ...PageSize];
  readonly name: string;
  /** What the author of the form calls it for people, or else its name. */
  readonly label: string;
  readonly isRequired: boolean;
  readonly isReadOnly: boolean;
}

export type FormField = FieldFacts &
  (
    | {
        readonly type: 'text';
        readonly value: string;
        readonly isMultiline: boolean;
        readonly isSecret: boolean;
        readonly maxLength?: number;
      }
    /** Marked while the value of the field is the option of this box. Empty for none. */
    | { readonly type: 'check' | 'radio'; readonly option: string; readonly value: string }
    | {
        readonly type: 'choice';
        readonly value: readonly string[];
        readonly options: readonly { readonly value: string; readonly label: string }[];
        readonly isMultiple: boolean;
      }
  );

export interface FormInfo {
  /** "xfa" is a form of the XML kind only, which has no fields that can be filled in here. */
  readonly kind: 'none' | 'fields' | 'xfa';
  readonly fields: readonly FormField[];
}

/** By the key of the field. */
export type FormValues = Readonly<Record<string, string | readonly string[]>>;

export interface FlattenSettings {
  readonly forms: boolean;
  /** Comments, drawings and stamps. Links are not touched. */
  readonly annotations: boolean;
}

/** A place where a field is shown. */
interface Widget {
  readonly widget: mupdf.PDFWidget;
  readonly object: mupdf.PDFObject;
  readonly field: mupdf.PDFObject;
  readonly page: number;
}

const HIDDEN = (1 << 1) | (1 << 5);
const [READ_ONLY, REQUIRED] = [1 << 0, 1 << 1];
const [MULTILINE, SECRET, MULTIPLE] = [1 << 12, 1 << 13, 1 << 21];

export function readForm(document: mupdf.PDFDocument): FormInfo {
  const form = formOf(document);
  if (form === undefined) return { kind: 'none', fields: [] };
  const fields: FormField[] = [];
  for (const widget of widgetsOf(document)) {
    const field = describe(document, widget);
    if (field !== undefined) fields.push(field);
  }
  if (fields.length > 0) return { kind: 'fields', fields };
  return { kind: form.get('XFA').isNull() ? 'none' : 'xfa', fields };
}

/** Writes values into the fields, and how they look, in the document given. */
export function fillForm(
  document: mupdf.PDFDocument,
  values: FormValues,
  fonts: () => TextFonts,
): void {
  const form = formOf(document);
  if (form === undefined) return;
  const looks = new Appearances(document, fonts);
  const needsAll =
    form.get('NeedAppearances').isBoolean() && form.get('NeedAppearances').asBoolean();
  for (const widget of widgetsOf(document)) {
    // Also what was there before, and in a field that is hidden.
    if (isSecret(widget)) {
      forget(document, widget);
      continue;
    }
    const described = describe(document, widget);
    if (described === undefined) continue;
    const { key, isReadOnly } = described;
    const value = Object.hasOwn(values, key) && !isReadOnly ? values[key] : undefined;
    if (value !== undefined) store(document, widget, described, value);
    if ('option' in described) {
      if (value !== undefined) mark(widget, described.option, String(value));
    } else if (value !== undefined || needsAll || widget.object.get('AP').isNull()) {
      looks.write(widget, textOf(described, value));
    }
  }
  looks.finish();
  // Every field shows its value now. Readers would write the values anew, some without Arabic.
  form.delete('NeedAppearances');
  // The other description of the same form still has the old values, and some readers prefer it.
  form.delete('XFA');
}

const isSecret = ({ widget }: Widget) =>
  widget.getFieldType() === 'text' && (widget.getFieldFlags() & SECRET) !== 0;

/**
 * "To protect password confidentiality, readers should never store the value of the text field in the PDF file if this
 * flag is set" (ISO 32000-1, 12.7.4.3, Table 228, bit 14). Neither what was typed nor what the file had: not as the
 * value, not as the one to go back to, not with styles, and not in the drawing, where even stars tell the length.
 */
function forget(document: mupdf.PDFDocument, { object }: Widget): void {
  let holder = object;
  while (holder.isDictionary()) {
    for (const entry of ['V', 'DV', 'RV']) holder.delete(entry);
    holder = holder.get('Parent');
  }
  writeAppearance(document, object, '', undefined);
}

/** Makes forms or comments part of what the pages show, in the document given. */
export function flattenPages(
  document: mupdf.PDFDocument,
  { forms, annotations }: FlattenSettings,
  fonts: () => TextFonts,
): void {
  if (forms) {
    // Gives the fields that have no look one, as readers do when they open the file.
    fillForm(document, {}, fonts);
    // The engine would draw its own mark into places for signatures that are still empty.
    for (const { widget, object, page } of widgetsOf(document)) {
      if (widget.getFieldType() !== 'signature' || !object.get('AP').isNull()) continue;
      removeFrom(document.findPage(page).get('Annots'), object);
    }
  }
  document.bake(annotations, forms);
  if (forms) document.getTrailer().get('Root').delete('AcroForm');
}

function removeFrom(list: mupdf.PDFObject, object: mupdf.PDFObject): void {
  for (let at = list.length - 1; at >= 0; at--) {
    if (list.get(at).asIndirect() === object.asIndirect()) list.delete(at);
  }
}

function formOf(document: mupdf.PDFDocument): mupdf.PDFObject | undefined {
  const form = document.getTrailer().get('Root', 'AcroForm');
  return form.isDictionary() ? form : undefined;
}

/**
 * To be used one after another, never as a list: a field of the engine works only while its page is open, and does
 * not keep it open. A page that nobody holds goes when the browser clears its memory, in WebKit also during the work.
 */
function* widgetsOf(document: mupdf.PDFDocument): Generator<Widget, void, undefined> {
  const count = document.countPages();
  for (let page = 0; page < count; page++) {
    // Loading a page is slow, and most pages of long documents have no fields.
    if (!hasWidget(document.findPage(page).get('Annots'))) continue;
    const loaded = document.loadPage(page);
    try {
      for (const widget of loaded.getWidgets()) {
        const object = widget.getObject();
        yield { widget, object, field: fieldOf(object), page };
      }
    } finally {
      loaded.destroy();
    }
  }
}

function hasWidget(annotations: mupdf.PDFObject): boolean {
  let found = false;
  if (annotations.isArray()) {
    annotations.forEach((annotation) => {
      found ||= String(annotation.get('Subtype')) === '/Widget';
    });
  }
  return found;
}

/** What is shown in several places has its name in the object above them. */
function fieldOf(object: mupdf.PDFObject): mupdf.PDFObject {
  const parent = object.get('Parent');
  return object.get('T').isNull() && parent.isDictionary() ? parent : object;
}

function describe(document: mupdf.PDFDocument, shown: Widget): FormField | undefined {
  const { widget, object, field, page } = shown;
  const annotationFlags = object.get('F');
  if (annotationFlags.isNumber() && (annotationFlags.asNumber() & HIDDEN) !== 0) return undefined;
  const flags = widget.getFieldFlags();
  const facts: FieldFacts = {
    key: String(field.isIndirect() ? field.asIndirect() : widget.getName()),
    page,
    box: seenBox(document, page, object),
    name: widget.getName(),
    label: widget.getLabel() || widget.getName(),
    isRequired: (flags & REQUIRED) !== 0,
    isReadOnly: (flags & READ_ONLY) !== 0,
  };
  switch (widget.getFieldType()) {
    case 'text': {
      const maxLength = widget.getMaxLen();
      return {
        ...facts,
        type: 'text',
        value: widget.getValue(),
        isMultiline: (flags & MULTILINE) !== 0,
        isSecret: isSecret(shown),
        ...(maxLength > 0 ? { maxLength } : {}),
      };
    }
    case 'checkbox':
    case 'radiobutton': {
      const value = object.getInheritable('V');
      return {
        ...facts,
        type: widget.getFieldType() === 'checkbox' ? 'check' : 'radio',
        option: optionOf(object),
        value: value.isName() && value.asName() !== 'Off' ? value.asName() : '',
      };
    }
    case 'combobox':
    case 'listbox': {
      const labels = widget.getOptions();
      const options = widget
        .getOptions(true)
        .map((value, at) => ({ value, label: labels[at] ?? value }));
      return {
        ...facts,
        type: 'choice',
        value: chosenIn(object.getInheritable('V')),
        options,
        isMultiple: (flags & MULTIPLE) !== 0,
      };
    }
    default:
      return undefined;
  }
}

function chosenIn(value: mupdf.PDFObject): string[] {
  if (value.isString()) return value.asString() === '' ? [] : [value.asString()];
  const chosen: string[] = [];
  if (value.isArray()) {
    value.forEach((one) => {
      if (one.isString()) chosen.push(one.asString());
    });
  }
  return chosen;
}

/** The state of a box that is not "Off". */
function optionOf(object: mupdf.PDFObject): string {
  let option = 'Yes';
  const states = object.get('AP', 'N');
  if (states.isDictionary() && !states.isStream()) {
    states.forEach((_, name) => {
      if (name !== 'Off') option = String(name);
    });
  }
  return option;
}

function seenBox(
  document: mupdf.PDFDocument,
  page: number,
  object: mupdf.PDFObject,
): FieldFacts['box'] {
  const [a = 0, b = 0, c = 0, d = 0] = [0, 1, 2, 3].map((at) => {
    const side = object.get('Rect', at);
    return side.isNumber() ? side.asNumber() : 0;
  });
  const toSeen = mupdf.Matrix.invert(seenToPage(pageFrame(document.findPage(page))));
  const rect = [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)] as const;
  const [x0, y0, x1, y1] = mupdf.Rect.transform([...rect], toSeen);
  return [x0, y0, x1 - x0, y1 - y0];
}

function store(
  document: mupdf.PDFDocument,
  { field }: Widget,
  described: FormField,
  value: string | readonly string[],
): void {
  switch (described.type) {
    case 'text':
      field.put('V', document.newString(limited(described, value)));
      // The same value with styles, which would be out of date.
      field.delete('RV');
      return;
    case 'check':
    case 'radio':
      field.put('V', document.newName(value === '' ? 'Off' : String(value)));
      return;
    case 'choice': {
      const chosen = [value].flat();
      const strings = chosen.map((one) => document.newString(one));
      field.delete('I');
      if (strings.length === 0) field.delete('V');
      else field.put('V', strings.length === 1 ? strings[0] : strings);
      // Where several can be chosen, their places in the list belong to them.
      if (described.isMultiple && strings.length > 0) {
        const places = described.options.flatMap(({ value: one }, at) =>
          chosen.includes(one) ? [at] : [],
        );
        field.put('I', places);
      }
    }
  }
}

const limited = (
  { maxLength = Infinity }: { readonly maxLength?: number },
  value: string | readonly string[],
) => Array.from(String(value)).slice(0, maxLength).join('');

function mark({ object }: Widget, option: string, value: string): void {
  object.put('AS', option === value ? option : 'Off');
}

/** What a field shows once it has a value, or with the one it has. */
function textOf(
  described: Extract<FormField, { type: 'text' | 'choice' }>,
  value: string | readonly string[] | undefined,
): string {
  if (described.type === 'text')
    return value === undefined ? described.value : limited(described, value);
  const chosen = value === undefined ? described.value : [value].flat();
  const labelOf = (one: string) =>
    described.options.find((option) => option.value === one)?.label ?? one;
  return chosen.map(labelOf).join('\n');
}

/** Draws the values of fields. */
class Appearances {
  readonly #document: mupdf.PDFDocument;
  readonly #fonts: () => TextFonts;
  #sheet: FontSheet | undefined;

  constructor(document: mupdf.PDFDocument, fonts: () => TextFonts) {
    this.#document = document;
    this.#fonts = fonts;
  }

  write(shown: Widget, text: string): void {
    const { widget, object } = shown;
    const isList = widget.getFieldType() === 'listbox';
    // The engine draws a list with every option, and letters it has no font for not at all.
    if (!isList && canBeWrittenByEngine(text) && byEngine(this.#document, shown, text)) {
      putFrame(object);
      return;
    }
    this.#sheet ??= new FontSheet(this.#document, this.#fonts());
    writeAppearance(this.#document, object, text, {
      sheet: this.#sheet,
      fonts: this.#fonts(),
      isMultiline: isList || (widget.getFieldFlags() & MULTILINE) !== 0,
    });
  }

  finish(): void {
    this.#sheet?.finish();
  }
}

/**
 * The engine draws a field again only when it has set the value itself, and a drop-down with what is stored instead of
 * what it is called. So it is given the words, and the value is put back. False if it has drawn nothing.
 */
function byEngine(
  document: mupdf.PDFDocument,
  { widget, object, field }: Widget,
  text: string,
): boolean {
  // A drawing can belong to several fields, and the engine would write into it.
  object.delete('AP');
  if (widget.getFieldType() === 'text') {
    widget.setTextValue(text);
    widget.update();
  } else {
    const value = field.get('V');
    // Tells the engine that there is something to draw. It looks the words up in the list, and writes what is stored.
    widget.setChoiceValue(text);
    object.put('V', document.newString(text));
    widget.update();
    for (const holder of [object, field]) holder.delete('V');
    if (!value.isNull()) field.put('V', value);
  }
  return object.get('AP', 'N').isStream();
}
