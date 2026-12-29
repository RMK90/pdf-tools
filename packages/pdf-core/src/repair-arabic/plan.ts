import type * as mupdf from 'mupdf';
import { widthOf } from '../redact/fonts.ts';
import { bytesOf, entriesOf, itemsOf, walkPage } from '../redact/walk.ts';
import { asOneSign } from '../text/pairs.ts';
import { entriesIn, hasSource, listOf, type Lists } from './check.ts';
import { lettersInFont, type LettersOfSigns } from './font-list.ts';
import { codesIn, eachNamedSign } from './labels.ts';
import { isArabic, isSameShape, saysNothing } from './letters.ts';
import { lettersOfName } from './names.ts';
import { readTable, type Letters } from './table.ts';

type PDFObject = mupdf.PDFObject;

/** What becomes of one font. */
export interface FontPlan {
  /** The number of its object. */
  readonly font: number;
  /** How many bytes a page writes for one sign. */
  readonly size: 1 | 2;
  /** What its table says now. Undefined when it has none. */
  readonly before: Letters | undefined;
  /** The whole new table. */
  readonly after: Letters;
  /** Pages that write with this font, counted from 0. */
  readonly pages: readonly number[];
  /** Whether its table says something else about this number than before. */
  readonly isChanged: (code: number) => boolean;
}

export interface Plan {
  readonly fonts: readonly FontPlan[];
  readonly letters: number;
  readonly hasPictures: boolean;
  readonly repairs: number;
  readonly unreadable: number;
}

/** What the pages write with a font. */
interface Shown {
  /** How often, by number. */
  readonly codes: Map<number, number>;
  /** How often of these inside a label for copying that says what they are. */
  readonly named: Map<number, number>;
  readonly pages: number[];
}

/**
 * Finds what the tables of the fonts should say, from what the fonts themselves say: the names of their
 * signs and their lists of letters. Changes nothing. A font that cannot be read stays as it is.
 */
export function planRepair(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  onPage: (share: number) => void,
): Plan {
  const shown = new Map<number, Shown>();
  let letters = 0;
  let hasPictures = false;
  const count = document.countPages();
  for (let at = 0; at < count; at++) {
    try {
      const page = document.findPage(at);
      walkPage(page, {
        onText(font, bytes) {
          const size = widthOf(font) ?? 1;
          letters += bytes.length / size;
          const number = font.asIndirect();
          let own = shown.get(number);
          if (own === undefined)
            shown.set(number, (own = { codes: new Map(), named: new Map(), pages: [] }));
          if (own.pages.at(-1) !== at) own.pages.push(at);
          for (const code of codesIn(bytes, size))
            own.codes.set(code, (own.codes.get(code) ?? 0) + 1);
        },
        onDraw(_, kind) {
          if (kind === 'picture') hasPictures = true;
        },
      });
      eachNamedSign(page, (font, code) => {
        const named = shown.get(font)?.named;
        named?.set(code, (named.get(code) ?? 0) + 1);
      });
    } catch {
      // A page that cannot be read. The others still can.
    }
    onPage((at + 1) / count);
  }
  // Written inside a list, without a number of its own. No program does that.
  shown.delete(0);

  const lists = { ours: new Map<number, LettersOfSigns>(), engine: new Map() as Lists };
  const plans: FontPlan[] = [];
  let [repairs, unreadable] = [0, 0];
  for (const [number, own] of shown) {
    try {
      const found = planFont(mu, document.newIndirect(number), number, own, lists);
      if (found === undefined) continue;
      unreadable += found.unreadable;
      repairs += found.repairs;
      if (found.plan !== undefined) plans.push(found.plan);
    } catch {
      // Broken in a way that nobody thought of. Its letters stay as they are.
    }
  }
  return { fonts: plans, letters: Math.round(letters), hasPictures, repairs, unreadable };
}

function planFont(
  mu: typeof mupdf,
  font: PDFObject,
  number: number,
  { codes, named, pages }: Shown,
  lists: { readonly ours: Map<number, LettersOfSigns>; readonly engine: Lists },
): { plan: FontPlan | undefined; repairs: number; unreadable: number } | undefined {
  const size = widthOf(font);
  const table = font.get('ToUnicode');
  // Readers draw a font that is not in the file with another one, and may choose its signs by this table.
  if (size === undefined || !isInFile(font) || table.isName()) return undefined;
  const before = table.isStream() ? readTable(bytesOf(table), size) : undefined;
  if (table.isStream() && before === undefined) return undefined;
  // A broken table that two readers read in two ways has no meaning that could be kept.
  if (before !== undefined && !isSameTable(before, entriesIn(table))) return undefined;
  // Nor does a font that no program can open say anything, or look the same everywhere.
  const file = itemsOf(font.get('DescendantFonts'))[0]?.get('FontDescriptor', 'FontFile2');
  if (file?.isStream() === true && listOf(mu, file, lists.engine) === null) return undefined;

  const source = sourceOf(font, size, lists.ours);
  const known = [...codes.keys()].map(
    (code) => [before?.get(code), source.lettersOf(code)] as const,
  );
  const hasArabic = known.some((both) =>
    both.some((letters = '') => isArabic(letters.normalize('NFKC'))),
  );
  const isMute = known.every(([own = '', other]) => saysNothing(own) && other === undefined);
  const after = new Map(before);
  const changed = new Set<number>();
  let [repairs, unreadable] = [0, 0];
  for (const [code, often] of codes) {
    const own = before?.get(code) ?? '';
    const better = betterLetters(own, hasArabic ? source.lettersOf(code) : undefined);
    // The check at the end asks the engine too. Where the two disagree, the entry stays.
    const isSure = hasSource(mu, font, code, before?.get(code), better, lists.engine);
    const letters = isSure ? better : own;
    if (saysNothing(letters)) {
      if ((hasArabic || isMute) && !source.isKnownElsewhere(code))
        unreadable += often - (named.get(code) ?? 0);
      continue;
    }
    if (letters === own) continue;
    after.set(code, letters);
    changed.add(code);
    if (letters.trim() !== '') repairs += often;
  }
  // Chrome measures the gaps between letters by the space of the table. Some programs fill every unused
  // number, and the filler for the number 32 is a second space with a wrong width: words fall apart.
  const spaces = [...after].filter(([, letters]) => letters === ' ').map(([code]) => code);
  if (spaces.some((code) => codes.has(code)))
    for (const code of spaces) if (!codes.has(code)) after.delete(code);
  const isChanged = (code: number) => changed.has(code);
  const plan = { font: number, size, before, after, pages, isChanged };
  return { plan: repairs === 0 ? undefined : plan, repairs, unreadable };
}

const isSameTable = (one: Letters, other: Letters) =>
  one.size === other.size && [...one].every(([code, letters]) => other.get(code) === letters);

/** What the table should say about a sign, from what it says and what the font says. */
function betterLetters(own: string, source: string | undefined): string {
  const plain = own.normalize('NFKC');
  const isWrong =
    source !== undefined &&
    (saysNothing(own) ||
      (isArabic(source) &&
        plain.replace(/^ (?=.)/u, '') !== source &&
        !isSameShape(plain, source)));
  const letters = isWrong ? source : own;
  const sign = isArabic(letters) ? asOneSign(letters.normalize('NFKC')) : letters;
  return Array.from(sign).length === 1 && Array.from(letters).length > 1 ? sign : letters;
}

const isInFile = (font: PDFObject): boolean => {
  if (font.get('Subtype').toString() === '/Type3') return true;
  const descriptor = (itemsOf(font.get('DescendantFonts'))[0] ?? font).get('FontDescriptor');
  return (
    descriptor.isDictionary() &&
    ['FontFile', 'FontFile2', 'FontFile3'].some((key) => descriptor.get(key).isStream())
  );
};

/** What a font says about its signs besides its table. */
interface Source {
  /** Undefined when it says nothing, or two things. */
  readonly lettersOf: (code: number) => string | undefined;
  /** Every reader knows this one by the usual lists of names, although this code does not. */
  readonly isKnownElsewhere: (code: number) => boolean;
}

const HEBREW = /^(?:bet|gimel|vav|zayin|samekh|lamed|tsadi|finalmem)$/;
/** "g12", "cid_7": a number instead of a name. */
const NUMBER = /^[a-z]{0,5}_?\d+$/i;

function sourceOf(font: PDFObject, size: 1 | 2, lists: Map<number, LettersOfSigns>): Source {
  if (size === 1) {
    const names = namesIn(font.get('Encoding'));
    // Some letters of Hebrew have names that Arabic ones have too.
    const isHebrew = [...names.values()].some((name) => HEBREW.test(name));
    const isUsual = hasUsualNames(font);
    return {
      lettersOf: (code) => {
        const name = names.get(code);
        return name === undefined || isHebrew ? undefined : lettersOfName(name);
      },
      isKnownElsewhere: (code) => {
        const name = names.get(code);
        return name === undefined ? isUsual : !NUMBER.test(name);
      },
    };
  }
  const inner = itemsOf(font.get('DescendantFonts'))[0];
  const file = inner?.get('FontDescriptor', 'FontFile2');
  if (inner === undefined || file?.isStream() !== true)
    return { lettersOf: () => undefined, isKnownElsewhere: () => false };
  const number = file.asIndirect();
  const list = lists.get(number) ?? lettersInFont(bytesOf(file));
  lists.set(number, list);
  const places = inner.get('CIDToGIDMap');
  const map = places.isStream() ? bytesOf(places) : undefined;
  return {
    lettersOf: (code) => {
      const sign = map === undefined ? code : (map[code * 2] ?? 0) * 256 + (map[code * 2 + 1] ?? 0);
      const letters = list.get(sign);
      return letters?.size === 1 ? [...letters][0] : undefined;
    },
    isKnownElsewhere: () => false,
  };
}

/** The flag of a font that means its numbers in its own way. */
const SYMBOLIC = 4;

/**
 * Whether every reader knows the numbers of a font of one byte that it gives no names. It does by the
 * lists that the format has, and in a Type 1 font by the names inside. A TrueType font of its own kind, as
 * LibreOffice writes it, has neither: only its table says what it draws.
 */
function hasUsualNames(font: PDFObject): boolean {
  const encoding = font.get('Encoding');
  const list = encoding.isDictionary() ? encoding.get('BaseEncoding') : encoding;
  if (list.isName()) return true;
  const kind = font.get('Subtype').toString();
  if (kind === '/Type3') return false;
  const flags = font.get('FontDescriptor', 'Flags');
  return kind !== '/TrueType' || !flags.isNumber() || (flags.asNumber() & SYMBOLIC) === 0;
}

/** The names that a font gives to numbers. */
export function namesIn(encoding: PDFObject): Map<number, string> {
  const names = new Map<number, string>();
  if (!encoding.isDictionary()) return names;
  let code = 0;
  for (const item of itemsOf(encoding.get('Differences'))) {
    if (item.isNumber()) code = item.asNumber();
    else if (item.isName()) names.set(code++, item.asName());
  }
  return names;
}

/** Writes the tables into the document, each into the place of the old one. */
export function writeTables(
  document: mupdf.PDFDocument,
  plans: readonly FontPlan[],
  tableFor: (plan: FontPlan) => Uint8Array | undefined,
): void {
  const users = usersOfTables(document);
  for (const plan of plans) {
    const table = tableFor(plan);
    if (table === undefined) continue;
    const font = document.newIndirect(plan.font);
    const old = font.get('ToUnicode').asIndirect();
    const left = (users.get(old) ?? 1) - 1;
    users.set(old, left);
    // The last font that uses a table can write over it, so that nothing of the old one stays.
    if (old !== 0 && left === 0) {
      const stream = document.newIndirect(old);
      for (const [key] of entriesOf(stream)) if (key !== 'Length') stream.delete(key);
      stream.writeStream(table);
    } else font.put('ToUnicode', document.addStream(table, {}));
  }
}

/** How many fonts use each table, by its number. */
function usersOfTables(document: mupdf.PDFDocument): Map<number, number> {
  const users = new Map<number, number>();
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    const table = object.isDictionary() ? object.get('ToUnicode').asIndirect() : 0;
    if (table !== 0) users.set(table, (users.get(table) ?? 0) + 1);
  }
  return users;
}
