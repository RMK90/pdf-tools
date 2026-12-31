import type * as mupdf from 'mupdf';
import { latin, numberOf, readOperators, stringBytes, type Token } from '../redact/content.ts';
import { bytesOf, itemsOf } from '../redact/walk.ts';
import { saysNothing } from '../repair-arabic/letters.ts';
import { readTable } from '../repair-arabic/table.ts';
import { namesIn } from '../text/encoding.ts';
import { readProgram, type Program, type Sign } from './program.ts';
import { letterInList, letterOfSignName } from './sign-names.ts';

type PDFObject = mupdf.PDFObject;

/** "outside": the file names the font and does not hold it. "drawings": Type 3, each sign is a small page. */
export type Kind = 'truetype' | 'cff' | 'type1' | 'drawings' | 'outside' | 'unread';

/**
 * How the shapes that an Arabic letter has in a word are told, for docs/studies/edit-text.md. The tool changes no
 * Arabic lines, and goes without.
 */
export interface ShapeNames {
  readonly ofListed: (code: number) => readonly string[];
  readonly ofName: (name: string) => readonly string[];
}

/** The fonts of one file, by their object. Fonts often share a program, which is read once. */
export class Fonts {
  readonly #fonts = new Map<string, PageFont>();
  readonly #programs = new Map<string, Program | undefined>();
  /** Given, and not loaded here: a worker has no engine yet when it starts. */
  readonly mu: typeof mupdf;
  readonly shapes: ShapeNames | undefined;

  constructor(mu: typeof mupdf, shapes?: ShapeNames) {
    this.mu = mu;
    this.shapes = shapes;
  }

  get(font: PDFObject, key: string): PageFont {
    const known = this.#fonts.get(key);
    if (known !== undefined) return known;
    const own = new PageFont(font, this);
    this.#fonts.set(key, own);
    return own;
  }

  values(): Iterable<PageFont> {
    return this.#fonts.values();
  }

  programOf(file: PDFObject): Program | undefined {
    const number = file.asIndirect();
    const key = String(number);
    if (number === 0 || !this.#programs.has(key))
      this.#programs.set(key, readProgram(bytesOf(file)));
    return this.#programs.get(key);
  }
}

/** One font as the pages use it, and what can be written with it. */
export class PageFont {
  readonly object: PDFObject;
  readonly name: string;
  readonly kind: Kind;
  /** Bytes of a letter, or undefined for lists of numbers that this code does not read. */
  readonly step: 1 | 2 | undefined;
  readonly program: Program | undefined;
  /** Letters that can be drawn and found: in the program, by its names and lists, or by the table. */
  readonly held = new Set<string>();
  /** Those that a number of this font leads to already. */
  readonly typed = new Map<string, number>();
  /** The number of its space, if it has one. */
  readonly blank: number | undefined;
  readonly isSerif: boolean;
  readonly isBold: boolean;
  readonly isItalic: boolean;

  readonly #inner: PDFObject | undefined;
  readonly #table: ReadonlyMap<number, string>;
  readonly #names: ReadonlyMap<number, string>;
  readonly #list: string | undefined;
  readonly #isSymbolic: boolean;
  readonly #places: Uint8Array | undefined;
  /** Some files bring a list of their own, from what a page writes to the numbers of the font. */
  readonly #numbers: OwnNumbers | undefined;
  readonly #widths = new Map<number, number>();
  readonly #usualWidth: number;
  readonly #standard: mupdf.Font | undefined;
  readonly #drawings: ReadonlySet<string>;
  readonly #letters = new Map<number, string | undefined>();
  readonly #signs = new Map<number, Sign | undefined>();
  readonly #byUnicode = new Map<number, Sign>();
  readonly #byName = new Map<string, Sign>();
  readonly #byNumber = new Map<number, Sign>();

  constructor(font: PDFObject, fonts: Fonts) {
    this.object = font;
    const subtype = font.get('Subtype').toString();
    this.#inner = subtype === '/Type0' ? itemsOf(font.get('DescendantFonts'))[0] : undefined;
    const described = this.#inner ?? font;
    const descriptor = described.get('FontDescriptor');
    const base = font.get('BaseFont');
    this.name = (base.isName() ? base.asName() : 'no name').replace(/^(?:[A-Z]{6}\+)+/, '');
    const encoding = font.get('Encoding');
    this.#numbers =
      this.#inner !== undefined && encoding.isStream() ? numbersIn(bytesOf(encoding)) : undefined;
    this.step =
      subtype !== '/Type0'
        ? 1
        : /^\/Identity-[HV]$/.test(encoding.toString())
          ? 2
          : this.#numbers?.step;
    const own = numberIn(descriptor, 'Flags', 0);
    this.#isSymbolic = (own & 4) !== 0;
    this.isSerif =
      !/arial|helvetica|sans|calibri|verdana|gothic|frutiger|univers|myriad|segoe|tahoma/i.test(
        this.name,
      ) &&
      ((own & 2) !== 0 ||
        /times|serif|roman|georgia|garamond|cambria|palatino|minion|century/i.test(this.name));
    this.isBold = /bold|black|heavy|[-,]bd/i.test(this.name) || (own & 0x40000) !== 0;
    this.isItalic = /italic|oblique|[-,]it\b/i.test(this.name) || (own & 64) !== 0;

    const files = descriptor.isDictionary()
      ? ['FontFile', 'FontFile2', 'FontFile3'].map((key) => descriptor.get(key))
      : [];
    const file = files.find((one) => one.isStream());
    this.program = file === undefined ? undefined : fonts.programOf(file);
    this.kind =
      subtype === '/Type3'
        ? 'drawings'
        : file === undefined
          ? 'outside'
          : (this.program?.kind ?? 'unread');

    const table = font.get('ToUnicode');
    this.#table =
      (table.isStream() ? readTable(bytesOf(table), this.step ?? 2) : undefined) ?? new Map();
    this.#names = namesIn(encoding);
    const list = encoding.isDictionary() ? encoding.get('BaseEncoding') : encoding;
    this.#list = this.step === 1 && list.isName() ? list.asName() : undefined;
    const places = this.#inner?.get('CIDToGIDMap');
    this.#places = places?.isStream() === true ? bytesOf(places) : undefined;
    this.#drawings = new Set(
      subtype === '/Type3'
        ? entries(font.get('CharProcs')).flatMap(([name, one]) =>
            one.isStream() && isDrawing(bytesOf(one)) ? [name] : [],
          )
        : [],
    );
    for (const sign of this.program?.signs ?? []) {
      for (const code of sign.listed) this.#byUnicode.set(code, sign);
      if (sign.name !== undefined && !this.#byName.has(sign.name))
        this.#byName.set(sign.name, sign);
      const number = this.program?.numbers?.get(sign.id);
      if (number !== undefined) this.#byNumber.set(number, sign);
    }
    this.#usualWidth = this.#readWidths(font, described, descriptor);
    this.#standard =
      this.kind === 'outside' && this.#widths.size === 0 && this.step === 1
        ? new fonts.mu.Font(standardFor(this.name, this.isBold, this.isItalic))
        : undefined;
    this.blank = this.#fill(fonts.shapes);
  }

  #readWidths(font: PDFObject, described: PDFObject, descriptor: PDFObject): number {
    if (this.#inner !== undefined) {
      const items = itemsOf(described.get('W'));
      for (let at = 0; at < items.length;) {
        const first = items[at]?.asNumber() ?? 0;
        const second = items[at + 1];
        if (second?.isArray() === true) {
          for (const [more, width] of itemsOf(second).entries())
            this.#widths.set(first + more, width.asNumber());
          at += 2;
          continue;
        }
        const [last, width] = [second?.asNumber() ?? 0, items[at + 2]?.asNumber() ?? 0];
        for (let code = first; code <= Math.min(last, first + 0xffff); code++)
          this.#widths.set(code, width);
        at += 3;
      }
      return numberIn(described, 'DW', 1000);
    }
    const first = font.get('FirstChar');
    const scale =
      font.get('Subtype').toString() === '/Type3'
        ? (itemsOf(font.get('FontMatrix'))[0]?.asNumber() ?? 0.001) * 1000
        : 1;
    for (const [at, width] of itemsOf(font.get('Widths')).entries())
      if (width.isNumber())
        this.#widths.set((first.isNumber() ? first.asNumber() : 0) + at, width.asNumber() * scale);
    return numberIn(descriptor, 'MissingWidth', 0);
  }

  /** In thousandths of the size. */
  widthOf(code: number): number {
    const known = this.#widths.get(this.#numbers?.numbers.get(code) ?? code);
    if (known !== undefined) return known;
    if (this.#standard === undefined) return this.#usualWidth;
    const letter = this.letterOf(code);
    if (letter === undefined) return 0;
    return this.#standard.advanceGlyph(this.#standard.encodeCharacter(letter)) * 1000;
  }

  /** What a reader copies: the table, a name, or a list that the format or a Type 1 font has. */
  letterOf(code: number): string | undefined {
    if (this.#letters.has(code)) return this.#letters.get(code);
    const letter = this.#findLetter(code);
    this.#letters.set(code, letter);
    return letter;
  }

  /**
   * Whether readers know the letter too: from the table, from a list of the format, or from a name that the
   * list of Adobe has. Names such as "tehmarbutafinal" are clear to a person, and readers copy nothing.
   */
  isReadable(code: number): boolean {
    const letter = this.letterOf(code);
    if (letter === undefined) return false;
    const said = this.#table.get(code);
    if (said !== undefined && !saysNothing(said)) return true;
    const name =
      this.#nameOf(code) ?? (this.#inner === undefined ? undefined : this.signOf(code)?.name);
    return (
      name === undefined ||
      !/\p{Script=Arabic}/u.test(letter) ||
      /^(?:uni|afii|u)[0-9A-F]+$/.test(name)
    );
  }

  #findLetter(code: number): string | undefined {
    const said = this.#table.get(code);
    if (said !== undefined && said.trim() === '' && said !== '') return ' ';
    if (said !== undefined && !saysNothing(said)) return said;
    if (this.#inner !== undefined) {
      if (this.kind !== 'cff') return undefined;
      const name = this.signOf(code)?.name;
      return name === undefined ? undefined : letterOfSignName(name);
    }
    const name = this.#nameOf(code);
    if (name !== undefined) return name === 'space' ? ' ' : letterOfSignName(name);
    return this.#listed(code);
  }

  /** By a list that the format has. A font of its own kind has none. */
  #listed(code: number): string | undefined {
    if (this.#list !== undefined) return letterInList(this.#list, code);
    if (this.kind === 'drawings' || this.program?.kind === 'cff' || this.program?.kind === 'type1')
      return undefined;
    return this.kind === 'outside' || !this.#isSymbolic
      ? letterInList('StandardEncoding', code)
      : undefined;
  }

  #nameOf(code: number): string | undefined {
    const name = this.#names.get(code);
    if (name !== undefined) return name;
    return this.#list === undefined ? this.program?.namesByCode.get(code) : undefined;
  }

  signOf(code: number): Sign | undefined {
    if (this.#signs.has(code)) return this.#signs.get(code);
    const sign = this.#findSign(code);
    this.#signs.set(code, sign);
    return sign;
  }

  #findSign(written: number): Sign | undefined {
    const { program } = this;
    const code = this.#numbers?.numbers.get(written) ?? written;
    if (program === undefined) return undefined;
    if (this.#inner !== undefined) {
      if (program.numbers !== undefined) return this.#byNumber.get(code);
      const places = this.#places;
      const id =
        places === undefined ? code : (places[code * 2] ?? 0) * 256 + (places[code * 2 + 1] ?? 0);
      return program.signs[id];
    }
    const name = this.#nameOf(code);
    if (program.kind !== 'truetype') {
      if (name !== undefined) return this.#byName.get(name);
      const letter = this.#listed(code);
      return letter === undefined
        ? undefined
        : program.signs.find(({ letters }) => letters.has(letter));
    }
    const letter = name === undefined ? this.#listed(code) : letterOfSignName(name);
    const point = letter?.codePointAt(0);
    const isNamed = this.#list !== undefined || this.#names.size > 0;
    if (point !== undefined && (isNamed || !this.#isSymbolic)) {
      const sign = this.#byUnicode.get(point) ?? this.#byName.get(name ?? '');
      if (sign !== undefined) return sign;
    }
    const [mac, own] = [program.ownLists.get(1), program.ownLists.get(3)];
    const id = own?.get(code) ?? own?.get(0xf000 + code) ?? mac?.get(code);
    if (id !== undefined) return program.signs[id];
    return this.#byUnicode.get(code);
  }

  #fill(names: ShapeNames | undefined): number | undefined {
    const shapeOfListed = (code: number) => names?.ofListed(code) ?? [];
    const shapeOfName = (name: string) => names?.ofName(name) ?? [];
    const add = (sign: Sign) => {
      for (const letter of sign.letters) this.held.add(letter);
      for (const code of sign.listed) for (const shape of shapeOfListed(code)) this.held.add(shape);
      if (sign.name !== undefined) for (const shape of shapeOfName(sign.name)) this.held.add(shape);
    };
    for (const sign of this.program?.signs ?? []) if (sign.isDrawn) add(sign);
    const own = new Set<string>();
    let blank: number | undefined;
    const codes =
      this.#inner === undefined
        ? Array.from({ length: 256 }, (_, code) => code)
        : [...this.#table.keys()];
    for (const code of codes) {
      const letter = this.letterOf(code);
      if (letter === ' ' && this.#hasWidth(code)) blank ??= code;
      if (letter === undefined || letter === ' ' || !this.isDrawn(code)) continue;
      if (this.kind === 'outside' && this.step === 1 && !this.#hasWidth(code)) continue;
      const plain = letter.normalize('NFKC');
      this.held.add(plain);
      if (!this.agrees(code, plain)) continue;
      // Some fonts have a small raised 2 before the usual one, and the list of signs alike calls both a 2.
      if (letter === plain && !own.has(plain)) this.typed.set(plain, code);
      if (letter === plain) own.add(plain);
      for (const one of [plain, letter]) if (!this.typed.has(one)) this.typed.set(one, code);
      const shapes = letter === plain ? [] : shapeOfListed(letter.codePointAt(0) ?? 0);
      const name = this.#nameOf(code) ?? this.signOf(code)?.name;
      for (const shape of [...shapes, ...(name === undefined ? [] : shapeOfName(name))]) {
        this.held.add(shape);
        if (!this.typed.has(shape)) this.typed.set(shape, code);
      }
    }
    return blank;
  }

  /**
   * Whether the program says nothing else of the sign than the table. Tables can be wrong: one of the public
   * files calls the stretching sign a yeh, and a yeh written with it would be a line.
   */
  agrees(code: number, letter: string): boolean {
    const letters = this.signOf(code)?.letters;
    return letters === undefined || letters.size === 0 || letters.has(letter);
  }

  #hasWidth(code: number): boolean {
    return (
      this.#standard !== undefined ||
      (this.#widths.get(this.#numbers?.numbers.get(code) ?? code) ?? 0) > 0
    );
  }

  /**
   * Whether a letter of this number takes the room on the page that its drawing needs. A font that was cut
   * down says no width for letters that the file never used, and they would lie on top of each other.
   */
  hasRoom(code: number): boolean {
    if (this.#hasWidth(code)) return true;
    const advance = this.signOf(code)?.advance;
    const width = this.widthOf(code);
    return advance !== undefined && width > 0 && Math.abs(width - advance) < 20;
  }

  /** Whether the number leads to a drawing. For fonts outside of the file, whether anything may be there. */
  isDrawn(code: number): boolean {
    if (this.kind === 'drawings') return this.#drawings.has(this.#names.get(code) ?? '');
    if (this.program === undefined) return true;
    return this.signOf(code)?.isDrawn ?? false;
  }
}

/** Fonts of the standard have no description, and the engine asks nothing of what is not there. */
const numberIn = (dictionary: PDFObject, key: string, otherwise: number): number => {
  const value = dictionary.isDictionary() ? dictionary.get(key) : undefined;
  return value?.isNumber() === true ? value.asNumber() : otherwise;
};

interface OwnNumbers {
  readonly step: 1 | 2;
  readonly numbers: ReadonlyMap<number, number>;
}
function numbersIn(list: Uint8Array): OwnNumbers | undefined {
  const numbers = new Map<number, number>();
  const steps = new Set<number>();
  const valueOf = (token: Token | undefined) =>
    token === undefined
      ? 0
      : token.kind === 'hex'
        ? stringBytes(list, token).reduce((sum, byte) => sum * 256 + byte, 0)
        : numberOf(list, token);
  readOperators(list, (operator, operands) => {
    if (operator === 'endcodespacerange')
      for (const token of operands) steps.add(stringBytes(list, token).length);
    if (operator === 'endcidchar')
      for (let at = 0; at + 1 < operands.length; at += 2)
        numbers.set(valueOf(operands[at]), valueOf(operands[at + 1]));
    if (operator === 'endcidrange')
      for (let at = 0; at + 2 < operands.length; at += 3) {
        const [first, last, number] = [at, at + 1, at + 2].map((one) => valueOf(operands[one]));
        for (let code = first ?? 0; code <= Math.min(last ?? 0, 0xffff); code++)
          numbers.set(code, (number ?? 0) + code - (first ?? 0));
      }
  });
  const [step] = steps;
  return steps.size === 1 && (step === 1 || step === 2) ? { step, numbers } : undefined;
}

const entries = (dictionary: PDFObject): [string, PDFObject][] => {
  const all: [string, PDFObject][] = [];
  if (dictionary.isDictionary()) dictionary.forEach((value, key) => all.push([String(key), value]));
  return all;
};

/** A small page that paints something. */
const isDrawing = (content: Uint8Array): boolean =>
  /(?:^|\s)(?:f|F|f\*|B|b|S|s|Do|EI|Tj|TJ)(?:\s|$)/.test(latin(content));

const standardFor = (name: string, isBold: boolean, isItalic: boolean): string => {
  if (/courier/i.test(name))
    return `Courier${isBold || isItalic ? '-' : ''}${isBold ? 'Bold' : ''}${isItalic ? 'Oblique' : ''}`;
  if (/times/i.test(name))
    return `Times-${isBold ? 'Bold' : ''}${isItalic ? 'Italic' : ''}`.replace(/-$/, '-Roman');
  if (/symbol/i.test(name)) return 'Symbol';
  if (/dingbats/i.test(name)) return 'ZapfDingbats';
  return `Helvetica${isBold || isItalic ? '-' : ''}${isBold ? 'Bold' : ''}${isItalic ? 'Oblique' : ''}`;
};
