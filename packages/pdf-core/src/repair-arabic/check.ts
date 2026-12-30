import type * as mupdf from 'mupdf';
import { withLooks } from '../compare/pictures.ts';
import { bytesIn, hasSameData, unlistPacking } from '../look-again/same-data.ts';
import { Cursor } from '../look-again/values.ts';
import { lettersOfName } from './names.ts';
import type { FontPlan } from './plan.ts';
import { piecesOf, type Piece } from './repeats.ts';

type PDFObject = mupdf.PDFObject;

/**
 * The questions that a finished copy has to answer before anybody gets it, asked of the saved file after
 * it was opened again. It reads the tables and the fonts in its own way, not with the code that repaired:
 * for the lists of letters it asks the engine. Both documents are changed on the way.
 */
export function looksAsBefore(
  mu: typeof mupdf,
  before: mupdf.PDFDocument,
  after: mupdf.PDFDocument,
  plans: readonly FontPlan[],
  onPage: (share: number) => void,
): boolean {
  if (before.countPages() !== after.countPages()) return false;
  // A page whose fonts all stayed has nothing that could look different: see "onlyTablesDiffer".
  const pages = [...new Set(plans.flatMap((plan) => plan.pages))];
  return pages.every((at, index) => {
    const both = [before.loadPage(at), after.loadPage(at)] as const;
    try {
      const [one, other] = both.map((page) => page.getBounds().join());
      if (one !== other) return false;
      return withLooks(mu, both, (first, second) => {
        if (first.pixels.length !== second.pixels.length) return false;
        return first.pixels.every((value, place) => value === second.pixels[place]);
      });
    } finally {
      for (const page of both) page.destroy();
      onPage((index + 1) / pages.length);
    }
  });
}

/**
 * Whether every object of the two files is the same, but for the tables of these fonts, and for labels that
 * are gone from the content with these numbers ("onlyLabelsGone").
 */
export function onlyTablesDiffer(
  before: mupdf.PDFDocument,
  after: mupdf.PDFDocument,
  plans: readonly FontPlan[],
  streams: ReadonlySet<number> = new Set(),
): boolean {
  /** What may differ: the tables, and what every saving writes anew. */
  const free = new Set<number>();
  for (const document of [before, after]) {
    for (const { font } of plans) {
      const dictionary = document.newIndirect(font);
      free.add(dictionary.get('ToUnicode').asIndirect());
      dictionary.delete('ToUnicode');
    }
    free.add(document.getTrailer().get('Encrypt').asIndirect());
  }
  const roots = [before, after].map((document) => {
    const trailer = document.getTrailer();
    return ['Root', 'Info'].map((key) => trailer.get(key).asIndirect()).join();
  });
  if (roots[0] !== roots[1]) return false;
  const count = Math.max(before.countObjects(), after.countObjects());
  /** Objects that the new file does not have. Nothing in it may lead to one. */
  const gone = new Set<number>();
  const used = new Set<number>();
  for (let at = 1; at < count; at++) {
    const [one, other] = [before, after].map((document) => {
      const object = at < document.countObjects() ? document.newIndirect(at) : undefined;
      return object === undefined || object.resolve().isNull() || isFrame(object)
        ? undefined
        : object;
    });
    if (other === undefined) {
      gone.add(at);
      continue;
    }
    // Reading the data needs the length, which "textOf" takes out.
    const isSame =
      free.has(at) ||
      (one !== undefined &&
        (streams.has(at) ? onlyLabelsGone(one, other) : hasSameData(one, other)));
    const text = textOf(other);
    for (const [, number] of text.matchAll(/(\d+) \d+ R\b/g)) used.add(Number(number));
    if (!isSame || (one !== undefined && !free.has(at) && textOf(one) !== text)) return false;
  }
  return ![...used].some((number) => gone.has(number));
}

/** What holds a file together: lists of objects, which every program packs its own way. */
const isFrame = (object: PDFObject) =>
  object.isStream() && ['/ObjStm', '/XRef'].includes(object.get('Type').toString());

/** The object itself, not its number. What is locked has another length. */
function textOf(object: PDFObject): string {
  if (object.isStream()) {
    object.delete('Length');
    unlistPacking(object);
  }
  return object.resolve().toString(true, true);
}

/** A label for copying around one sign, as programs write it, and what stands between. */
const LABEL =
  /\/[^\s/<>()[\]]+\s*<<\s*\/ActualText\s*<([0-9A-Fa-f\s]+)>\s*>>\s*BDC([^<>()[\]]*<([0-9A-Fa-f\s]+)>\s*Tj\s*)EMC/g;

/** Goes through the old content once and takes out each label that the new one does not have. */
function withoutGone(
  before: string,
  after: string,
  onGone: (label: string, sign: string, at: number) => void,
): boolean {
  let [from, to] = [0, 0];
  const takes = (text: string) => {
    if (!after.startsWith(text, to)) return false;
    to += text.length;
    return true;
  };
  for (const found of before.matchAll(LABEL)) {
    const [whole, label = '', inner = '', sign = ''] = found;
    if (!takes(before.slice(from, found.index))) return false;
    if (!takes(whole)) {
      if (!takes(inner)) return false;
      onGone(label, sign, found.index);
    }
    from = found.index + whole.length;
  }
  return takes(before.slice(from)) && to === after.length;
}

const textIn = (stream: PDFObject) => new TextDecoder('latin1').decode(bytesIn(stream));

function onlyLabelsGone(one: PDFObject, other: PDFObject): boolean {
  if (!one.isStream() || !other.isStream()) return false;
  if (!withoutGone(textIn(one), textIn(other), () => undefined)) return false;
  // Written anew, so packed anew.
  for (const stream of [one, other])
    for (const key of ['Filter', 'DecodeParms']) stream.delete(key);
  return true;
}

/** Whether each label that is gone said of its sign what the new table of its font says. */
export function everyGoneLabelIsInTable(
  before: mupdf.PDFDocument,
  after: mupdf.PDFDocument,
  plans: readonly FontPlan[],
  streams: ReadonlySet<number>,
): boolean {
  const tables = new Map<number, ReadonlyMap<number, string>>();
  const left = new Set(streams);
  const isRight = ({ stream, resources }: Piece) => {
    const number = stream.asIndirect();
    if (!streams.has(number)) return true;
    left.delete(number);
    const old = textIn(before.newIndirect(number));
    /** The fonts that the content chooses, by where it does so. */
    const chosen = fontsIn(old);
    let areAll = true;
    const isSame = withoutGone(old, textIn(stream), (label, sign, at) => {
      // Inside the label, or before it.
      const inner = old.slice(at, old.indexOf('Tj', at));
      const name = /\/([^\s/<>()[\]]+)\s+\S+\s+Tf/.exec(inner)?.[1] ?? chosen(at);
      const font = resources.get('Font', name ?? '');
      const table = font.isDictionary() ? font.asIndirect() : 0;
      if (!tables.has(table)) tables.set(table, entriesIn(font.get('ToUnicode')));
      const digits = label.replace(/\s/g, '').replace(/^FEFF/i, '');
      const units = digits.match(/.{4}/g) ?? [];
      const letters = String.fromCharCode(...units.map((unit) => Number.parseInt(unit, 16)));
      const entry = tables.get(table)?.get(Number.parseInt(sign.replace(/\s/g, ''), 16));
      if (entry === undefined || plain(entry) !== plain(letters)) areAll = false;
    });
    return isSame && areAll;
  };
  const pages = new Set(plans.flatMap((plan) => plan.pages));
  // Every page that draws it, since each brings its own fonts.
  const isEach = [...pages].every((page) => piecesOf(after.findPage(page)).every(isRight));
  return isEach && left.size === 0;
}

/** Which font the content has chosen at a place, by the name that it has there. */
function fontsIn(content: string): (at: number) => string | undefined {
  const choices: { readonly at: number; readonly font: string | undefined }[] = [];
  const saved: (string | undefined)[] = [];
  let font: string | undefined;
  for (const { 0: whole, 1: name, index } of content.matchAll(
    /(?<!\S)(?:\/([^\s/<>()[\]]+)\s+\S+\s+Tf|[qQ])(?!\S)/g,
  )) {
    if (whole === 'q') saved.push(font);
    else font = whole === 'Q' ? saved.pop() : name;
    choices.push({ at: index, font });
  }
  let next = 0;
  // Asked from the front to the back.
  return (at) => {
    while ((choices[next + 1]?.at ?? Infinity) < at) next++;
    const choice = choices[next];
    return choice !== undefined && choice.at < at ? choice.font : undefined;
  };
}

/** Whether every entry of the new tables was there before, or is what the font says. */
export function everyEntryHasSource(
  mu: typeof mupdf,
  before: mupdf.PDFDocument,
  after: mupdf.PDFDocument,
  plans: readonly FontPlan[],
): boolean {
  const lists: Lists = new Map();
  return plans.every(({ font: number }) => {
    const [old, font] = [before.newIndirect(number), after.newIndirect(number)];
    const [known, table] = [old, font].map((one) => entriesIn(one.get('ToUnicode')));
    if (known === undefined || table === undefined) return false;
    // No entry was lost, but for a second space.
    const hasSpace = [...table.values()].includes(' ');
    const isLost = ([code, letters]: [number, string]) =>
      !table.has(code) && !(letters === ' ' && hasSpace);
    if ([...known].some(isLost)) return false;
    const changed = [...table].filter(([code, letters]) => known.get(code) !== letters);
    // A digit that its sign shares with another language needs one that can only be of its own.
    const isDecided = changed.every(([code, letters]) => {
      const block = blockOf(letters);
      if (block === undefined || (lettersFor(mu, font, code, lists)?.size ?? 1) === 1) return true;
      return [...table].some(
        ([one, digit]) => blockOf(digit) === block && lettersFor(mu, font, one, lists)?.size === 1,
      );
    });
    return (
      isDecided &&
      [...table].every(([code, letters]) =>
        hasSource(mu, font, code, known.get(code), letters, lists),
      )
    );
  });
}

/** The letters of each sign, by the number of the font file. Null for one that the engine cannot open. */
export type Lists = Map<number, ReadonlyMap<number, ReadonlySet<string>> | null>;

/** Whether an entry says what it said before, or what the font itself says. */
export function hasSource(
  mu: typeof mupdf,
  font: PDFObject,
  code: number,
  own: string | undefined,
  letters: string,
  lists: Lists,
): boolean {
  if (own === letters || (own !== undefined && plain(own) === plain(letters))) return true;
  return font.get('Subtype').toString() === '/Type0'
    ? isInList(mu, font, code, plain(letters), lists)
    : isInName(font.get('Encoding', 'Differences'), code, plain(letters));
}

const plain = (letters: string) => letters.normalize('NFKC').replace(/^ (?=.)/u, '');

/** Reads a table with the reader that looks at finished files, which knows nothing of ours. */
export function entriesIn(table: PDFObject): Map<number, string> {
  const entries = new Map<number, string>();
  if (!table.isStream()) return entries;
  const bytes = bytesIn(table);
  const cursor = new Cursor(bytes);
  let values: unknown[] = [];
  const codeOf = (value: unknown) =>
    value instanceof Uint8Array ? value.reduce((sum, byte) => sum * 256 + byte, 0) : NaN;
  const put = (code: number, value: unknown, more = 0) => {
    if (!(value instanceof Uint8Array)) return;
    const units = value.length === 1 ? [...value] : [];
    for (let at = 0; at + 1 < value.length; at += 2)
      units.push((value[at] ?? 0) * 256 + (value[at + 1] ?? 0));
    if (units.length > 0) units.push(((units.pop() ?? 0) + more) & 0xffff);
    entries.set(code, String.fromCharCode(...units));
  };
  for (;;) {
    cursor.skipSpace();
    if (cursor.at >= bytes.length) return entries;
    const start = cursor.at;
    // What is between them says nothing about letters, and some programs leave it broken.
    if (cursor.takes('<<') || cursor.takes('>>')) continue;
    if ('<[(/'.includes(String.fromCharCode(bytes[start] ?? 0))) {
      try {
        values.push(cursor.value());
      } catch {
        cursor.at = start + 1;
      }
      continue;
    }
    const word = cursor.word();
    // A bracket that closes nothing.
    if (word === '') cursor.at++;
    if (word === 'endbfchar')
      for (let at = 0; at + 1 < values.length; at += 2) put(codeOf(values[at]), values[at + 1]);
    if (word === 'endbfrange')
      for (let at = 0; at + 2 < values.length; at += 3) {
        const [first, last, target] = [codeOf(values[at]), codeOf(values[at + 1]), values[at + 2]];
        if (Array.isArray(target))
          for (const [more, value] of (target as unknown[]).entries()) put(first + more, value);
        else
          for (let code = first; code <= Math.min(last, 0xffff); code++)
            put(code, target, code - first);
      }
    values = [];
  }
}

function isInName(names: PDFObject, code: number, letters: string): boolean {
  let at = 0;
  let name = '';
  if (names.isArray())
    names.forEach((item) => {
      if (item.isNumber()) at = item.asNumber();
      else if (at++ === code) name = item.asName();
    });
  return lettersOfName(name) === letters;
}

/** Where a font can have letters: those that people type, and the shapes of Arabic ones. */
const RANGES = [
  [0x20, 0x17f],
  [0x600, 0x6ff],
  [0x750, 0x77f],
  [0x8a0, 0x8ff],
  [0x2000, 0x206f],
  [0xfb50, 0xfdff],
  [0xfe70, 0xfefc],
] as const;
/** Letters without their dots, which are no letters of their own. */
const BARE = '\u066E\u066F\u06A1\u06BA';

/** Asks the engine which sign the font has for each letter, and looks which letters have this one. */
function isInList(
  mu: typeof mupdf,
  font: PDFObject,
  code: number,
  letters: string,
  lists: Lists,
): boolean {
  const found = lettersFor(mu, font, code, lists);
  if (found?.has(letters) !== true) return false;
  // Or the same digit twice, of Arabic and of Persian. "everyEntryHasSource" asks what decides.
  const blocks = new Set([...found].map(blockOf));
  const values = new Set([...found].map((letter) => letter.charCodeAt(0) & 15));
  return found.size === 1 || (found.size === 2 && !blocks.has(undefined) && values.size === 1);
}

/** 0x66 for the digits of Arabic, 0x6f for those of Persian. */
const blockOf = (letters: string): number | undefined =>
  /^[\u0660-\u0669\u06F0-\u06F9]$/.test(letters) ? letters.charCodeAt(0) >> 4 : undefined;

/** All letters for which the font has the sign of this number. */
function lettersFor(mu: typeof mupdf, font: PDFObject, code: number, lists: Lists) {
  if (font.get('Subtype').toString() !== '/Type0') return undefined;
  const inner = font.get('DescendantFonts', 0);
  const list = listOf(mu, inner.get('FontDescriptor', 'FontFile2'), lists);
  const places = inner.get('CIDToGIDMap');
  let sign = code;
  if (places.isStream()) {
    const map = bytesIn(places);
    sign = (map[code * 2] ?? 0) * 256 + (map[code * 2 + 1] ?? 0);
  }
  return list?.get(sign);
}

/** What the engine says about a font file. Null if it cannot open it. */
export function listOf(mu: typeof mupdf, file: PDFObject, lists: Lists) {
  if (!file.isStream()) return null;
  const number = file.asIndirect();
  const known = lists.get(number);
  if (known !== undefined) return known;
  let list: Map<number, Set<string>> | null = new Map<number, Set<string>>();
  try {
    const own = new mu.Font('check', file.readStream());
    try {
      for (const [first, last] of RANGES)
        for (let letter = first; letter <= last; letter++) {
          const text = String.fromCharCode(letter);
          const sign = BARE.includes(text) ? 0 : own.encodeCharacter(letter);
          if (sign > 0) list.set(sign, (list.get(sign) ?? new Set()).add(plain(text)));
        }
    } finally {
      own.destroy();
    }
  } catch {
    list = null;
  }
  lists.set(number, list);
  return list;
}
