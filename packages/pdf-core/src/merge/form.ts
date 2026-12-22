import {
  catalogueOf,
  lostAllWidgets,
  nameOf,
  type Copier,
  type Pdf,
  type PdfObject,
} from './copier.ts';
import { UniqueNames } from './names.ts';

/**
 * Form fields. Fields with the same full name are one field to a reader and share a value, so
 * files that use the same name would overwrite each other. A name that is taken changes by the rule
 * in names.ts. Only the outermost part of a name changes: "address.city" becomes "address_2.city".
 * Scripts inside a form that look up a renamed field by its name no longer find it.
 */
export class Form {
  readonly #target: Pdf;
  readonly #names: UniqueNames;
  readonly #fields: PdfObject;
  readonly #resources: PdfObject;
  readonly #order: PdfObject;
  /** Describes each font by its key, to tell whether two files mean the same one. */
  readonly #fonts = new Map<string, string>();
  #needsAppearances = false;

  constructor(target: Pdf, sources: readonly Pdf[]) {
    this.#target = target;
    this.#names = new UniqueNames(sources.flatMap(rootNames));
    this.#fields = target.newArray();
    this.#resources = target.newDictionary();
    this.#order = target.newArray();
  }

  /**
   * Fonts have short names such as "F1", which differ in meaning between files. Returns how the
   * text settings of this file change.
   */
  mergeFonts(source: Pdf, copier: Copier): (appearance: string) => string {
    const renamed = new Map<string, string>();
    const resources = catalogueOf(source).get('AcroForm', 'DR');
    if (resources.isDictionary()) {
      resources.forEach((category, name) => {
        if (!category.isDictionary()) return;
        const key = String(name);
        if (this.#resources.get(key).isNull()) {
          this.#resources.put(key, this.#target.newDictionary());
        }
        const merged = this.#resources.get(key);
        category.forEach((value, item) => {
          const own = String(item);
          const free = key === 'Font' ? this.#fontKey(own, describeFont(value)) : own;
          if (free !== own) renamed.set(own, free);
          if (merged.get(free).isNull()) merged.put(free, copier.share(value));
        });
      });
    }
    return (appearance) =>
      appearance.replaceAll(/\/([^\s/()<>[\]{}%]+)/g, (whole, font: string) => {
        const name = renamed.get(font);
        return name === undefined ? whole : `/${name}`;
      });
  }

  #fontKey(own: string, description: string): string {
    let key = own;
    for (let number = 2; ![undefined, description].includes(this.#fonts.get(key)); number++) {
      key = `${own}_${String(number)}`;
    }
    this.#fonts.set(key, description);
    return key;
  }

  addFields(source: Pdf, copier: Copier, rewriteAppearance: (value: string) => string): void {
    const form = catalogueOf(source).get('AcroForm');
    if (!form.isDictionary()) return;
    const renamed = this.#names.claim(rootNames(source));

    const fields = form.get('Fields');
    if (fields.isArray()) {
      fields.forEach((field) => {
        const copy = copier.copy(field);
        // Gone with the pages it was on.
        if (!copy.isDictionary() || lostAllWidgets(field, copy)) return;
        const ref = copy.isIndirect() ? copy : this.#target.addObject(copy);
        const name = ref.get('T');
        if (name.isString()) {
          const newName = renamed.get(name.asString());
          if (newName !== undefined) ref.put('T', this.#target.newString(newName));
        }
        // What the form sets for all its fields would otherwise be lost, or apply to other files.
        const appearance = form.get('DA');
        if (ref.get('DA').isNull() && appearance.isString()) {
          ref.put('DA', this.#target.newString(rewriteAppearance(appearance.asString())));
        }
        const alignment = form.get('Q');
        if (ref.get('Q').isNull() && alignment.isNumber()) ref.put('Q', copier.copy(alignment));
        this.#fields.push(ref);
      });
    }

    const order = form.get('CO');
    if (order.isArray()) {
      order.forEach((field) => {
        const copy = copier.copy(field);
        if (copy.isDictionary()) this.#order.push(copy);
      });
    }
    const flag = form.get('NeedAppearances');
    if (flag.isBoolean() && flag.asBoolean()) this.#needsAppearances = true;
  }

  finish(): void {
    if (this.#fields.length === 0) return;
    const form = this.#target.newDictionary();
    form.put('Fields', this.#fields);
    form.put('DR', this.#resources);
    if (this.#order.length > 0) form.put('CO', this.#order);
    if (this.#needsAppearances) form.put('NeedAppearances', this.#target.newBoolean(true));
    catalogueOf(this.#target).put('AcroForm', this.#target.addObject(form));
  }
}

function rootNames(pdf: Pdf): string[] {
  const names: string[] = [];
  const fields = catalogueOf(pdf).get('AcroForm', 'Fields');
  if (fields.isArray()) {
    fields.forEach((field) => {
      const name = field.get('T');
      if (name.isString()) names.push(name.asString());
    });
  }
  return names;
}

function describeFont(font: PdfObject): string {
  if (!font.isDictionary()) return '';
  const encoding = font.get('Encoding');
  return [
    nameOf(font.get('Subtype')),
    nameOf(font.get('BaseFont')),
    encoding.isNull() ? '' : encoding.resolve().toString(true),
  ].join(' ');
}
