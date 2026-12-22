import { catalogueOf, forEachInTree, type Copier, type Pdf, type PdfObject } from './copier.ts';
import { UniqueNames } from './names.ts';

/**
 * Named destinations: a name for a page and a position on it. Names are bytes and need not be
 * text, so they are handled as strings with one character per byte.
 */
type Named = ReadonlyMap<string, PdfObject>;

export class Destinations {
  readonly #target: Pdf;
  readonly #sources: readonly Named[];
  readonly #names: UniqueNames;
  readonly #merged = new Map<string, PdfObject>();

  constructor(target: Pdf, sources: readonly Pdf[]) {
    this.#target = target;
    this.#sources = sources.map(readNamed);
    this.#names = new UniqueNames(this.#sources.flatMap((named) => [...named.keys()]));
  }

  /** Prepares one source, in the order of the merge. Returns how its targets change. */
  forSource(index: number) {
    const named = this.#sources[index] ?? new Map<string, PdfObject>();
    const renamed = this.#names.claim(named.keys(), appendNumber);

    /** Whether a target is on a page that exists in the source but was not copied. */
    const isLeftBehind = (value: PdfObject, copier: Copier, isNamed = false): boolean => {
      const name = nameBytes(value);
      // A name stands for a page and a place, never for another name.
      if (name !== undefined) {
        const target = named.get(name);
        return !isNamed && target !== undefined && isLeftBehind(target, copier, true);
      }
      if (value.isDictionary()) return isLeftBehind(value.get('D'), copier, isNamed);
      return value.isArray() && value.length > 0 && copier.isPageLeftBehind(value.get(0));
    };

    /**
     * A target that does not exist in its own file becomes null, or it could lead to another file.
     * So does a target on a page that was left behind, and a name for one.
     */
    const rewrite = (value: PdfObject, copier: Copier): PdfObject => {
      const name = nameBytes(value);
      if (name !== undefined) {
        const newName = renamed.get(name);
        return newName === undefined || isLeftBehind(value, copier)
          ? this.#target.newNull()
          : this.#target.newByteString(toBytes(newName));
      }
      if (value.isDictionary()) return rewrite(value.get('D'), copier);
      if (!value.isArray() || value.length === 0) return this.#target.newNull();

      const page = value.get(0);
      // Some programs write the number of the page where a reference to it is required.
      const copied = page.isNumber() ? copier.page(page.asNumber()) : copier.copy(page);
      if (copied.isNull()) return copied;
      const copy = this.#target.newArray();
      copy.push(copied);
      for (let at = 1; at < value.length; at++) copy.push(copier.copy(value.get(at)));
      return copy;
    };

    return {
      rewrite,
      isLeftBehind,
      /** Needs the pages of the source to be copied. */
      copyNamed: (copier: Copier): void => {
        for (const [name, value] of named) {
          const copy = rewrite(value, copier);
          if (!copy.isNull()) this.#merged.set(renamed.get(name) ?? name, copy);
        }
      },
    };
  }

  finish(): void {
    if (this.#merged.size === 0) return;
    // Readers search this list by halving, so it must be in the order of the bytes.
    const pairs = this.#target.newArray();
    for (const [name, value] of [...this.#merged].sort(([a], [b]) => (a < b ? -1 : 1))) {
      pairs.push(this.#target.newByteString(toBytes(name)));
      pairs.push(value);
    }
    const tree = this.#target.newDictionary();
    tree.put('Names', pairs);
    const names = this.#target.newDictionary();
    names.put('Dests', this.#target.addObject(tree));
    catalogueOf(this.#target).put('Names', names);
  }
}

function readNamed(pdf: Pdf): Named {
  const named = new Map<string, PdfObject>();
  const add = (name: string | undefined, value: PdfObject) => {
    if (name !== undefined && !named.has(name)) named.set(name, value);
  };
  forEachInTree(catalogueOf(pdf).get('Names', 'Dests'), 'Names', (key, value) => {
    add(nameBytes(key), value);
  });
  // Where PDF 1.1 kept them.
  const old = catalogueOf(pdf).get('Dests');
  if (old.isDictionary()) {
    old.forEach((value, key) => {
      add(fromBytes(new TextEncoder().encode(String(key))), value);
    });
  }
  return named;
}

function nameBytes(value: PdfObject): string | undefined {
  if (value.isString()) return fromBytes(value.asByteString());
  if (value.isName()) return fromBytes(new TextEncoder().encode(value.asName()));
  return undefined;
}

function fromBytes(bytes: Uint8Array): string {
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return text;
}

const toBytes = (name: string) => Uint8Array.from(name, (character) => character.charCodeAt(0));

function appendNumber(name: string, number: number): string {
  const suffix = `_${String(number)}`;
  // Text in UTF-16 has two bytes per character.
  return name + (name.startsWith('\xFE\xFF') ? suffix.replaceAll(/./g, '\0$&') : suffix);
}
