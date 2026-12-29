import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { entriesIn } from '../../../packages/pdf-core/src/repair-arabic/check.ts';
import { asOneSign } from '../../../packages/pdf-core/src/text/pairs.ts';
import { countsOf, readers, wanted } from './count.ts';

/**
 * What in a printed file makes its text come out broken: changes one thing at a time, and counts the right
 * words in five readers. Prints also whether the page still looks the same, to the pixel.
 *
 *   PDFIUM=<python with pypdfium2> node scripts/spikes/arabic-printed/cause.ts <folder of the files> [name] [--texts]
 */
const [folder = '', only = 'chromium'] = process.argv.slice(2);

type Letters = ReadonlyMap<string, ReadonlyMap<number, string>>;
/** Changes the text of the page. Works on what Skia writes, not on any file. */
type Change = (page: string, letters: Letters, document: mupdf.PDFDocument) => string;

const LABEL = /\/Span\s*<<\s*\/ActualText\s*<FEFF([0-9A-F]*)>\s*>>\s*BDC\n([\s\S]*?)EMC\n/g;
const SIGN = /((?:\/F\d+ [\d.]+ Tf\n)?(?:[^\n]* Tm\n)?(?:[^\n]*? Td )?)<([0-9A-F]+)> Tj\n/g;
const hex = (text: string) =>
  Array.from({ length: text.length }, (_, at) =>
    text.charCodeAt(at).toString(16).toUpperCase().padStart(4, '0'),
  ).join('');
const labelled = (letters: string, page: string) =>
  `/Span<</ActualText <FEFF${hex(letters)}> >> BDC\n${page}EMC\n`;

/**
 * Puts another label, or none, around each sign. The first sign that Chromium draws of a word is its last
 * letter, on the left. Firefox begins on the right.
 */
const relabelled =
  (
    labelOf: (own: string | undefined, table: string, isFirst: boolean) => string | undefined,
  ): Change =>
  (page, letters) => {
    let isFirst = true;
    let font = '';
    return page.replace(
      new RegExp(`${LABEL.source}|${SIGN.source}`, 'g'),
      (
        whole,
        label: string | undefined,
        inner: string | undefined,
        move: string | undefined,
        sign,
      ) => {
        const plain = inner ?? whole;
        font = /\/(F\d+) /.exec(plain)?.[1] ?? font;
        const codes = String(sign ?? /<([0-9A-F]+)> Tj/.exec(plain)?.[1]).match(/.{4}/g) ?? [];
        const says = codes.map((code) => letters.get(font)?.get(Number.parseInt(code, 16)) ?? '');
        const table = says.join('');
        const own = label && Buffer.from(label, 'hex').swap16().toString('utf16le');
        const isSpace = table === ' ';
        const next = isSpace ? undefined : labelOf(own, table.normalize('NFKC'), isFirst);
        isFirst = isSpace;
        return next === undefined ? plain : labelled(next, plain);
      },
    );
  };

/** A sign with its place, and the letters that the file says it is: by its label, or else by its table. */
interface Sign {
  readonly font: string;
  readonly size: string;
  readonly code: number;
  readonly x: number;
  readonly y: number;
  /** It stands above or below the line, as dots do. */
  readonly isRaised: boolean;
}
/** Signs that share a label, or one that has none. */
interface Group {
  readonly letters: string;
  readonly signs: readonly Sign[];
}

/** Draws the text anew, piece by piece ("BT" to "ET"). What each sign looks like and where it stands stays. */
const drawnAnew =
  (draw: (groups: readonly Group[], document: mupdf.PDFDocument) => string): Change =>
  (page, letters, document) => {
    let [font, size, matrix] = ['', '', [0, 0]];
    return page.replace(/BT\n([\s\S]*?)ET\n/g, (_, piece: string) => {
      const groups: { letters: string; signs: Sign[] }[] = [];
      let label: { letters: string; signs: Sign[] } | undefined;
      let [x, y, pen] = [0, 0, 0];
      for (const [, open, name, points, tx, ty, dx, dy, codes, close] of piece.matchAll(
        /ActualText\s*<FEFF([0-9A-F]*)>|\/(F\d+) ([\d.]+) Tf|1 0 0 -1 (\S+) (\S+) Tm|(\S+) (\S+) Td|<([0-9A-F]+)> Tj|^(EMC)$/gm,
      )) {
        if (open !== undefined) {
          label = { letters: Buffer.from(open, 'hex').swap16().toString('utf16le'), signs: [] };
          groups.push(label);
        }
        if (name !== undefined) [font, size] = [name, points ?? ''];
        if (tx !== undefined) [matrix, x, y, pen] = [[Number(tx), Number(ty)], 0, 0, 0];
        if (dx !== undefined) [x, y, pen] = [x + Number(dx), y + Number(dy), 0];
        if (close !== undefined) label = undefined;
        for (const [one] of (codes ?? '').matchAll(/.{4}/g)) {
          const code = Number.parseInt(one, 16);
          const [left = 0, top = 0] = matrix;
          // The page is upside down here, and so is what "Td" moves.
          const place = { x: left + x + pen, y: top - y, isRaised: Math.abs(y) > 0.01 };
          const sign = { font, size, code, ...place };
          // Without a "Td" the next sign follows where this one ends.
          const inner = document.findPage(0).get('Resources', 'Font', font, 'DescendantFonts', 0);
          pen += (widthIn(inner, code) * Number(size)) / 1000;
          if (label !== undefined) label.signs.push(sign);
          else
            groups.push({
              letters: (letters.get(font)?.get(code) ?? '').normalize('NFKC'),
              signs: [sign],
            });
        }
      }
      return `BT\n${draw(groups, document)}ET\n`;
    });
  };

const shown = ({ font, size, x, y }: Sign, code: number) =>
  `/${font} ${size} Tf\n1 0 0 -1 ${x.toFixed(5)} ${y.toFixed(5)} Tm\n<${hex(String.fromCharCode(code))}> Tj\n`;

/** From the left to the right, as the letters stand on the page. */
const fromLeft = (groups: readonly Group[]) =>
  groups
    .filter(({ signs }) => signs.length > 0)
    .toSorted(
      (one, other) =>
        Math.min(...one.signs.map(({ x }) => x)) - Math.min(...other.signs.map(({ x }) => x)),
    );

function wordsOf(groups: readonly Group[]): Group[][] {
  const words: Group[][] = [[]];
  for (const group of fromLeft(groups))
    if (group.letters.trim() === '') words.push([group], []);
    else words.at(-1)?.push(group);
  return words.filter((word) => word.length > 0);
}
/** Its letters in the order in which it is read. Numbers and Latin words stand as they are read. */
const readAs = (word: readonly Group[]) =>
  (word.some(({ letters }) => /[\u0600-\u06FF]/.test(letters)) ? word.toReversed() : word)
    .map(({ letters }) => letters)
    .join('');
const signsOf = (groups: readonly Group[]) => groups.flatMap(({ signs }) => signs);

/** The lowest number that no font of these pages has for a sign. */
const FREE = 0x4000;
/** Numbers of our own, one for each sign and what it is: by font, sign and letters. */
const numbers = new Map<string, number>();
/** Gives a sign a number of its own for these letters. It looks the same: both numbers lead to one drawing. */
function ownNumber(document: mupdf.PDFDocument, { font, code }: Sign, letters: string): number {
  const key = `${font} ${String(code)} ${letters}`;
  const known = numbers.get(key);
  if (known !== undefined) return known;
  const own = FREE + numbers.size;
  numbers.set(key, own);
  const dictionary = document.findPage(0).get('Resources', 'Font', font);
  const inner = dictionary.get('DescendantFonts', 0);
  const places = inner.get('CIDToGIDMap');
  const map = Buffer.alloc((own + 1) * 2);
  if (places.isStream()) Buffer.from(places.readStream().asUint8Array()).copy(map);
  else for (let at = 0; at < FREE; at++) map.writeUInt16BE(at, at * 2);
  map.writeUInt16BE(code, own * 2);
  if (places.isStream()) places.writeStream(map);
  else inner.put('CIDToGIDMap', document.addStream(map, {}));
  inner.get('W').push(own);
  inner.get('W').push([widthIn(inner, code)]);
  const table = dictionary.get('ToUnicode');
  const text = Buffer.from(table.readStream().asUint8Array()).toString('latin1');
  const entry = `1 beginbfchar\n<${hex(String.fromCharCode(own))}> <${hex(letters)}>\nendbfchar\nendcmap`;
  table.writeStream(text.replace('endcmap', entry));
  return own;
}
function widthIn(inner: mupdf.PDFObject, code: number): number {
  const widths = inner.get('W');
  for (let at = 0; at < widths.length;) {
    const [first, next] = [widths.get(at).asNumber(), widths.get(at + 1)];
    if (next.isArray()) {
      if (code >= first && code < first + next.length) return next.get(code - first).asNumber();
      at += 2;
    } else {
      if (code >= first && code <= next.asNumber()) return widths.get(at + 2).asNumber();
      at += 3;
    }
  }
  return inner.get('DW').asNumber();
}

/** Dots and other small marks: all but the sign that stands on the line. */
const onLine = ({ signs }: Group) => {
  const sign = signs.find(({ isRaised }) => !isRaised) ?? signs[0];
  if (sign === undefined) throw new Error('A label without a sign');
  return sign;
};
/** What nobody sees. Every reader measured leaves it out, or this script does. */
const NOTHING = '\u200B';

const changes: Readonly<Record<string, Change>> = {
  'as it is': (page) => page,
  'no labels': (page) => page.replace(LABEL, '$2'),
  'no /ReversedChars': (page) =>
    page.replace(/\/ReversedChars BMC\n([\s\S]*?)(EMC\n)(?=ET\n)/g, '$1'),
  'no label that repeats the table': (page, letters) =>
    page.replace(LABEL, (whole, label: string, inner: string) => {
      const signs = [...inner.matchAll(/([0-9A-F]{4})(?=[0-9A-F]*> Tj)/g)];
      const [code] = signs.map(([, one = '']) => Number.parseInt(one, 16));
      const says = [...letters.values()].map((table) => table.get(code ?? 0)?.normalize('NFKC'));
      const own = Buffer.from(label, 'hex').swap16().toString('utf16le');
      return signs.length === 1 && says.includes(own) ? inner : whole;
    }),
  'a label on every letter': relabelled((own, table) => own ?? table),
  'no label on the sign of a word that is drawn first': relabelled((own, _, isFirst) =>
    isFirst ? undefined : own,
  ),
  'a label on the sign of a word that is drawn first, alone': relabelled((own, table, isFirst) =>
    isFirst ? (own ?? table) : undefined,
  ),
  'drawn from the left': drawnAnew((groups) =>
    fromLeft(groups)
      .map(({ letters, signs }) =>
        signs.length > 1 || letters !== ''
          ? labelled(letters, signs.map((sign) => shown(sign, sign.code)).join(''))
          : '',
      )
      .join(''),
  ),
  'drawn from the left, no labels': drawnAnew((groups) =>
    signsOf(fromLeft(groups))
      .map((sign) => shown(sign, sign.code))
      .join(''),
  ),
  'one label for each word': drawnAnew((groups) =>
    wordsOf(groups)
      .map((word) =>
        labelled(
          readAs(word),
          signsOf(word)
            .map((sign) => shown(sign, sign.code))
            .join(''),
        ),
      )
      .join(''),
  ),
  'dots after the line': drawnAnew((groups) => {
    const line = fromLeft(groups);
    const isDot = (group: Group) => (sign: Sign) => sign !== onLine(group);
    return [...line.map(onLine), ...line.flatMap((group) => group.signs.filter(isDot(group)))]
      .map((sign) => shown(sign, sign.code))
      .join('');
  }),
  'a number for each letter': drawnAnew((groups, document) =>
    fromLeft(groups)
      .flatMap((group) =>
        group.signs.map((sign) =>
          shown(
            sign,
            ownNumber(document, sign, sign === onLine(group) ? asOneSign(group.letters) : NOTHING),
          ),
        ),
      )
      .join(''),
  ),
  'both of these': drawnAnew((groups, document) => {
    const line = fromLeft(groups);
    const letters = line.map((group) => {
      const sign = onLine(group);
      return shown(sign, ownNumber(document, sign, asOneSign(group.letters)));
    });
    const dots = line.flatMap((group) =>
      group.signs
        .filter((sign) => sign !== onLine(group))
        .map((sign) => shown(sign, ownNumber(document, sign, NOTHING))),
    );
    return [...letters, ...dots].join('');
  }),
};

function changed(bytes: Uint8Array, change: Change): Uint8Array {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  numbers.clear();
  const page = document.findPage(0);
  const letters = new Map<string, ReadonlyMap<number, string>>();
  page.get('Resources', 'Font').forEach((font, name) => {
    letters.set(String(name), entriesIn(font.get('ToUnicode')));
  });
  const contents = page.get('Contents');
  const text = Buffer.from(contents.readStream().asUint8Array()).toString('latin1');
  contents.writeStream(Buffer.from(change(text, letters, document), 'latin1'));
  return document.saveToBuffer('garbage').asUint8Array().slice();
}

function lookOf(bytes: Uint8Array): Uint8Array {
  const page = mupdf.Document.openDocument(bytes, 'application/pdf').loadPage(0);
  const picture = page.toPixmap(mupdf.Matrix.scale(2, 2), mupdf.ColorSpace.DeviceRGB, false);
  return new Uint8Array(picture.getPixels());
}

const names = readdirSync(folder).filter((name) => name.endsWith('.pdf') && name.includes(only));
const files: {
  readonly name: string;
  readonly change: string;
  readonly bytes: Uint8Array;
  readonly isSame: boolean;
}[] = [];
for (const name of names) {
  const bytes = new Uint8Array(readFileSync(path.join(folder, name)));
  const look = lookOf(bytes);
  for (const [change, make] of Object.entries(changes)) {
    const own = changed(bytes, make);
    const isSame = Buffer.compare(look, lookOf(own)) === 0;
    files.push({ name: name.replace('.pdf', ''), change, bytes: own, isSame });
    if (process.env.KEEP !== undefined)
      writeFileSync(path.join(process.env.KEEP, `${change.replace(/\W+/g, '-')}-${name}`), own);
  }
}
const counts = await countsOf(files.map(({ bytes }) => bytes));
console.log(
  `| Right words of ${String(wanted.length)} | Changed | ${readers.join(' | ')} | Looks the same |`,
);
console.log(`|${' --- |'.repeat(readers.length + 3)}`);
for (const [at, { name, change, isSame }] of files.entries()) {
  const cells = readers.map((reader) => String(counts[at]?.[reader].right));
  console.log(`| ${[name, change, ...cells, isSame ? 'yes' : 'no'].join(' | ')} |`);
  if (process.argv.includes('--texts'))
    for (const reader of readers) console.log(`--- ${reader}\n${counts[at]?.[reader].text ?? ''}`);
}
