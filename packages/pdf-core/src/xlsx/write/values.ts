import { monthOf } from './months.ts';

/**
 * Which cells of a table are numbers and dates, and which only look like it. What one cell leaves open,
 * such as "1,234", the others of its column decide, or else those of its table, or else those of the whole
 * file. Where nothing decides, a cell stays text: a wrong number is worse than a text. The rules in words: docs/tools/pdf-to-excel.md.
 */
export interface CellText {
  readonly text: string;
  readonly row: number;
  readonly column: number;
  /** Names of columns stay text, also years. */
  readonly isHead: boolean;
  /** All of its letters are of one size. A smaller number behind another is that of a note. */
  readonly isEven: boolean;
}

export interface CellValue {
  /** As it stands in the file, so that no digit is lost on the way: "1234.50". */
  readonly value: string;
  /** Shows it as the page does. */
  readonly format: string;
  /** Neither its column nor its table says what its signs are, but the other tables of the file do. */
  readonly isByFile?: boolean;
}

/** The values of each table of a file. Undefined for a cell that stays text. */
export function valuesOfFile(
  tables: readonly (readonly CellText[])[],
): (CellValue | undefined)[][] {
  const says = new Set(tables.flatMap(surelySaid));
  const [decimal] = says.size === 1 ? says : [];
  return tables.map((cells) => valuesIn(cells, decimal));
}

/** The same for one table. "file" is the sign before the decimals in the rest of the file, if that is known. */
export function valuesIn(cells: readonly CellText[], file?: Decimal): (CellValue | undefined)[] {
  const shapes = shapesOf(cells);
  const known = shapes.filter((shape) => shape !== undefined);
  const errors = errorRowsIn(cells, known);
  const columns = [...Map.groupBy(known, ({ cell }) => cell.column)].map(
    ([column, own]) => [column, evidenceIn(own)] as const,
  );
  const table = {
    ...evidenceIn(known, file),
    parts: only(columns.map(([, own]) => own.parts)),
    areTwoParts: new Set(columns.flatMap(([, own]) => own.parts ?? [])).size > 1,
    hasSpaces: columns.some(([, own]) => own.spaces !== undefined),
  };
  const losses = new Set(
    [...Map.groupBy(known, ({ cell }) => cell.column)].flatMap(([column, own]) =>
      hasLosses(own, known) ? [column] : [],
    ),
  );
  const evidence = new Map(columns.map(([column, own]) => [column, { own, table, file }] as const));
  const codes = codesIn(cells);
  return shapes.map((shape) => {
    if (shape === undefined) return undefined;
    const { column, row } = shape.cell;
    const said = evidence.get(column);
    if (said === undefined) return undefined;
    if (shape.kind === 'named-date') return shape.value;
    if (shape.kind === 'date') return dateOf(shape, said.own.day ?? table.day);
    const isLoss = losses.has(column) && !errors.has(row) && shape.reading.is === 'clear';
    return numberOf(shape, said, codes.get(column), isLoss);
  });
}

function shapesOf(cells: readonly CellText[]): (Shape | undefined)[] {
  const wrongHeads = rowsOfNumbers(cells.filter(({ isHead }) => isHead));
  return cells.map((cell) =>
    (cell.isHead && !wrongHeads.has(cell.row)) || mayHaveNote(cell) ? undefined : shapeOf(cell),
  );
}

/**
 * A table that goes on from the page before has no head, and the reader can take its first bold row for one.
 * Rows of which most cells are numbers with signs in them. A year has none.
 */
function rowsOfNumbers(heads: readonly CellText[]): Set<number> {
  const isNumber = (cell: CellText) => {
    const shape = shapeOf(cell);
    return shape?.kind === 'number' && shape.digits.length > 1;
  };
  const rows = Map.groupBy(
    heads.filter(({ text }) => text.trim() !== ''),
    ({ row }) => row,
  );
  return new Set(
    [...rows].flatMap(([row, own]) => {
      const count = own.filter(isNumber).length;
      return count > 1 && count * 2 > own.length ? [row] : [];
    }),
  );
}

/**
 * Letters of two sizes: the last digits can be a note, as in "12,5" and the note 1, or the first ones, as in
 * the note 2 before "1,800,000". Neither can be one where what is left is no number.
 */
function mayHaveNote({ text, isEven }: CellText): boolean {
  if (isEven) return false;
  const body = NUMBER.exec(plain(text) ?? '')?.groups?.body ?? '';
  const isNumber = (own: string) =>
    /^\d(?:.*\d)?$/.test(own) && readingOf(partsOf(own)) !== undefined;
  const isNote = (own: string) => /^\d+$/.test(own);
  return [1, 2].some(
    (count) =>
      (isNote(body.slice(-count)) && isNumber(body.slice(0, -count))) ||
      (isNote(body.slice(0, count)) && isNumber(body.slice(count))),
  );
}

type Shape = NumberShape | DateShape | NamedDateShape;

interface NumberShape {
  readonly kind: 'number';
  readonly cell: CellText;
  readonly minus: 'none' | 'before' | 'behind' | 'brackets';
  readonly hasPlus: boolean;
  /** "- 5", as a line of a list can begin too. */
  readonly isApart: boolean;
  readonly isPercent: boolean;
  /** With the space beside it. */
  readonly currency: readonly [before: string, behind: string];
  /** Digits, and between them signs. */
  readonly digits: readonly string[];
  readonly reading: Reading;
}

type Point = '.' | ',' | '٫' | '';
type Between = '.' | ',' | '٬' | "'" | ' ' | '';

/** What the signs between the digits are. "either" is for those that can be both. */
type Reading =
  | { readonly is: 'clear'; readonly point: Point; readonly between: Between }
  | { readonly is: 'either'; readonly sign: '.' | ',' }
  /** Groups of three with a space: a number, or several, or a telephone number. */
  | { readonly is: 'spaced' };

const MINUS = '[-\u2212\u2010\u2011\u2013]';
/** With a space behind it, a long dash is a minus too. */
const APART = '[-\u2212\u2010\u2011\u2013\u2014+] +';
const MONEY = String.raw`(?:(?:US|CA|AU|NZ|HK|R|A|C)?\$|\p{Sc}|CHF|EUR|USD|GBP|BRL|DM)`;
const NUMBER = new RegExp(
  String.raw`^(?<open>\()?(?:(?<apart>${APART})|(?<sign>${MINUS}|\+))?(?<before>${MONEY} ?)?(?<late>${MINUS})?(?:(?<share>%) ?)?` +
    String.raw`(?<body>[.,٫]?\d(?:[\d.,'٫٬ ]*\d)?)` +
    String.raw`(?: ?(?<percent>%))?(?<behind> ?${MONEY})?(?<minus>${MINUS})?(?<close>\))?$`,
  'u',
);

/** Digits, and between them signs. */
const partsOf = (body: string): string[] => body.split(/([.,'٫٬ ])/);

/** Digits as 0 to 9, and signs that say the same as one. Undefined if it has two kinds of digits. */
function plain(text: string): string | undefined {
  const own = text.trim();
  const kinds = [/\d/, /[٠-٩]/, /[۰-۹]/].filter((digits) => digits.test(own));
  if (kinds.length !== 1) return undefined;
  return own
    .replace(/[٠-٩۰-۹]/g, (digit) => String((digit.codePointAt(0) ?? 0) & 0xf))
    .replace(/[\u00A0\u2007\u2009\u202F]/g, ' ')
    .replace(/[\u201A،]/g, ',')
    .replaceAll('’', "'")
    .replaceAll('٪', '%');
}

function shapeOf(cell: CellText): Shape | undefined {
  const text = plain(cell.text);
  if (text === undefined) return undefined;
  const date = dateShape(cell, text) ?? namedDate(cell, text);
  if (date !== undefined) return date;
  const found = NUMBER.exec(text)?.groups;
  if (found === undefined) return undefined;
  const {
    open,
    apart,
    sign,
    before = '',
    late,
    share,
    body = '',
    percent,
    behind = '',
    minus,
    close,
  } = found;
  const first = sign ?? apart?.trim();
  const hasBrackets = open !== undefined;
  const signs = [first, late, minus, open].filter((one) => one !== undefined);
  if (hasBrackets !== (close !== undefined) || signs.length > 1) return undefined;
  if (share !== undefined && percent !== undefined) return undefined;
  if (before !== '' && behind !== '') return undefined;
  const digits = withPoint(partsOf(body));
  const reading = readingOf(digits);
  if (reading === undefined) return undefined;
  return {
    kind: 'number',
    cell,
    minus: hasBrackets
      ? 'brackets'
      : minus !== undefined
        ? 'behind'
        : late !== undefined || (first !== undefined && first !== '+')
          ? 'before'
          : 'none',
    hasPlus: first === '+',
    isApart: apart !== undefined,
    isPercent: share !== undefined || percent !== undefined,
    currency: [before, behind],
    digits,
    reading,
  };
}

/**
 * "٬" parts thousands, but some write it before the decimals. Where no three digits follow it, it can be
 * nothing else.
 */
function withPoint(digits: readonly string[]): string[] {
  const isOdd =
    digits.at(-2) === '٬' &&
    digits.indexOf('٬') === digits.length - 2 &&
    (digits.at(-1) ?? '').length !== 3;
  return isOdd ? digits.with(-2, '٫') : [...digits];
}

const CLEAR = (point: Point, between: Between): Reading => ({ is: 'clear', point, between });

/** What the signs can be, from their places alone. Undefined if they make no number. */
function readingOf(digits: readonly string[]): Reading | undefined {
  const parts = digits.filter((_, at) => at % 2 === 0);
  const signs = digits.filter((_, at) => at % 2 === 1);
  const [first = '', ...rest] = parts;
  const last = rest.at(-1) ?? '';
  if (parts.some((part, at) => part === '' && at > 0)) return undefined;
  const sign = signs.at(-1);
  if (sign === undefined) return CLEAR('', '');
  const isOnlyZero = first === '0' || first === '';
  /** Thousands: up to three digits, and then three in every group. */
  const areGroups = (groups: readonly string[]) =>
    /^[1-9]\d{0,2}$/.test(first) && groups.every((group) => group.length === 3);
  const kinds = new Set(signs);

  if (kinds.size === 1 && signs.length === 1) {
    if (sign === '٫' || ((sign === '.' || sign === ',') && !areGroups(rest)))
      return isOnlyZero || !first.startsWith('0') ? CLEAR(sign, '') : undefined;
    if (!areGroups(rest)) return undefined;
    if (sign === '.' || sign === ',') return { is: 'either', sign };
    return sign === ' ' ? { is: 'spaced' } : CLEAR('', sign as Between);
  }
  if (kinds.size === 1) {
    if (sign === '٫' || !areGroups(rest)) return undefined;
    return sign === ' ' ? { is: 'spaced' } : CLEAR('', sign as Between);
  }
  // Two signs: the last one stands before the decimals, and the others part thousands.
  const [between] = signs;
  const isPoint = sign === '.' || sign === ',' || sign === '٫';
  if (kinds.size > 2 || !isPoint || signs.indexOf(sign) < signs.length - 1) return undefined;
  if (between === '٫' || last === '' || !areGroups(rest.slice(0, -1))) return undefined;
  return CLEAR(sign, between as Between);
}

type Decimal = 'point' | 'comma';

interface Evidence {
  /** Which sign stands before the decimals. */
  readonly decimal: Decimal | undefined;
  /** Some numbers have the one there, and some the other. */
  readonly saysBoth: boolean;
  /** The same, from how the numbers stand together: this sign parts thousands. */
  readonly parts: '.' | ',' | undefined;
  /** Whether spaces part thousands: by a number with decimals behind them, or by how numbers stand. */
  readonly spaces: 'clear' | 'likely' | undefined;
  /** Whole numbers of five digits and more without any sign. */
  readonly hasLong: boolean;
  /** "٬" stands before decimals, so it says nothing of thousands either. */
  readonly hasOddPoint: boolean;
  readonly day: 'first' | 'second' | undefined;
  readonly minusBehind: boolean;
  /** "- 19,8" or "+ 7": no list begins its lines with a plus, or has such numbers. */
  readonly signsAreApart: boolean;
  readonly bracketsAreMinus: boolean;
  /** Rows whose brackets hold 1, 2, 3 and so on: the numbers of the columns. */
  readonly counted: ReadonlySet<number>;
}

function evidenceIn(shapes: readonly Shape[], file?: Decimal): Evidence {
  const numbers = shapes.filter((shape) => shape.kind === 'number');
  const says = numbers.map(({ reading }) => decimalIn(reading));
  const decimal = moreOf(says);
  const parts = partsIn(numbers);
  return {
    decimal,
    saysBoth: says.includes('point') && says.includes('comma'),
    parts,
    spaces: spacesIn(numbers),
    hasLong: numbers.some((own) => isWhole(own) && lengthOf(own) > 4),
    hasOddPoint: numbers.some(
      ({ cell, reading }) =>
        cell.text.includes('٬') &&
        reading.is === 'clear' &&
        reading.point === '٫' &&
        !cell.text.includes('٫'),
    ),
    day: dayIn(shapes.filter((shape) => shape.kind === 'date')),
    minusBehind: numbers.some(({ minus, digits }) => minus === 'behind' && digits.length > 1),
    signsAreApart: numbers.some(
      ({ isApart, hasPlus, digits }) => isApart && (hasPlus || digits.length > 1),
    ),
    bracketsAreMinus: areMinus(numbers, decimal ?? decimalWith(parts) ?? file),
    counted: countedRows(numbers),
  };
}

/** So many numbers of a column say what they say together. */
const SURE = 3;

/**
 * What the columns of a table say of the signs, where no other reading is likely. "1.2" can be the number of
 * a chapter, and so says nothing of the rest of the file.
 */
function surelySaid(cells: readonly CellText[]): Decimal[] {
  const numbers = shapesOf(cells).filter((shape) => shape?.kind === 'number');
  return [...Map.groupBy(numbers, ({ cell }) => cell.column).values()].flatMap((own) => {
    const plainly = own.filter(
      ({ reading, digits, isPercent, currency }) =>
        reading.is === 'clear' &&
        (reading.between !== '' ||
          isPercent ||
          currency.some((sign) => sign !== '') ||
          /^0?$/.test(digits[0] ?? '')),
    );
    const parts = decimalWith(partsIn(own));
    const isParted = own.filter(({ reading }) => reading.is === 'either').length >= SURE;
    const said = moreOf([
      ...plainly.map(({ reading }) => decimalIn(reading)),
      ...(isParted ? [parts] : []),
      ...(goesUp(own) ? [] : own.filter(isWithDecimals).map(({ reading }) => decimalIn(reading))),
    ]);
    return said === undefined ? [] : [said];
  });
}
const isWithDecimals = ({ reading }: NumberShape) => reading.is === 'clear' && reading.point !== '';

/** Whether numbers with decimals follow each other from small to large, as chapters do, or are only a few. */
function goesUp(numbers: readonly NumberShape[]): boolean {
  const own = numbers
    .filter(isWithDecimals)
    .toSorted((a, b) => a.cell.row - b.cell.row)
    .map(({ digits }) => [Number(digits[0]), Number(digits.at(-1))] as const);
  return (
    own.length < SURE ||
    own.every(([whole, part], at) => {
      const [before = 0, last = 0] = own[at - 1] ?? [];
      return whole > before || (whole === before && part >= last);
    })
  );
}

function decimalIn(reading: Reading): Decimal | undefined {
  if (reading.is !== 'clear') return undefined;
  if (reading.point === '.' || reading.between === ',') return 'point';
  return reading.point === ',' || reading.between === '.' ? 'comma' : undefined;
}

/** What is said more often. Undefined if nothing is, or both alike. */
function moreOf<Said extends string>(says: readonly (Said | undefined)[]): Said | undefined {
  const counts = new Map<Said, number>();
  for (const one of says) if (one !== undefined) counts.set(one, (counts.get(one) ?? 0) + 1);
  const [most, next] = [...counts].sort(([, a], [, b]) => b - a);
  return most !== undefined && most[1] > (next?.[1] ?? 0) ? most[0] : undefined;
}

/** What all of them say that say something. */
function only<Said extends string>(says: readonly (Said | undefined)[]): Said | undefined {
  const all = new Set(says.filter((one) => one !== undefined));
  return all.size === 1 ? [...all][0] : undefined;
}

/** A sign that parts thousands leaves the other one for the decimals. */
const decimalWith = (parts: '.' | ',' | undefined): Decimal | undefined =>
  parts === undefined ? undefined : parts === ',' ? 'point' : 'comma';

const lengthOf = ({ digits }: NumberShape) =>
  digits.filter((_, at) => at % 2 === 0).join('').length;
const isWhole = ({ digits, isPercent }: NumberShape) => digits.length === 1 && !isPercent;

/**
 * "1,234" and "567" below each other, and never "1234": the sign parts thousands. Decimals would stand
 * behind the second number too.
 */
function partsIn(numbers: readonly NumberShape[]): '.' | ',' | undefined {
  const signs = numbers.flatMap(({ reading }) => (reading.is === 'either' ? [reading.sign] : []));
  const [sign] = signs;
  const whole = numbers.filter(isWhole);
  const isAlike = signs.length > 1 && signs.every((one) => one === sign);
  return isAlike && whole.length > 0 && whole.every((own) => lengthOf(own) < 4) ? sign : undefined;
}

/** Telephone numbers are all of one length. Numbers are not. */
function spacesIn(numbers: readonly NumberShape[]): Evidence['spaces'] {
  if (numbers.some(({ reading }) => reading.is === 'clear' && reading.between === ' '))
    return 'clear';
  const spaced = numbers.filter(({ reading }) => reading.is === 'spaced');
  const whole = numbers.filter(isWhole);
  if (spaced.length === 0 || whole.some((own) => lengthOf(own) > 4)) return undefined;
  // "5 068" is no two numbers, since none begins with 0.
  const isOne = ({ digits }: NumberShape) => digits.slice(1).some((group) => /^0\d/.test(group));
  const areNumbers =
    new Set([...spaced, ...whole].map(lengthOf)).size > 1 ||
    (spaced.some(isOne) && !spaced.some(isLikePhone));
  return areNumbers ? 'likely' : undefined;
}
/** "612 345 678", also with the number of a country before it. */
const isLikePhone = (own: NumberShape) => [9, 11, 12].includes(lengthOf(own));

/** Money lost, and not the error of a value: there is money, or thousands, and most have no brackets. */
function areMinus(numbers: readonly NumberShape[], decimal: Decimal | undefined): boolean {
  const inBrackets = numbers.filter(({ minus }) => minus === 'brackets');
  if (inBrackets.length === 0 || inBrackets.length * 2 >= numbers.length) return false;
  if (numbers.some(({ minus }) => minus === 'before' || minus === 'behind')) return false;
  return (
    numbers.some(({ currency }) => currency.some((sign) => sign !== '')) ||
    inBrackets.some(({ reading }) =>
      reading.is === 'either'
        ? decimal !== undefined && (decimal === 'point') === (reading.sign === ',')
        : reading.is === 'clear' && reading.between !== '',
    )
  );
}

const isInBrackets = ({ minus }: NumberShape) => minus === 'brackets';
const decimalsOf = ({ digits, reading }: NumberShape) =>
  reading.is === 'clear' && reading.point !== '' ? (digits.at(-1)?.length ?? 0) : 0;

/**
 * "(150.25)" in a column of numbers with two decimals is a loss, also without a sign of money. Without
 * decimals it can be a count, and with others than its column a share. A minus elsewhere in the table says
 * that brackets say something else there, but for that of a share, which is written with one beside money too.
 */
function hasLosses(column: readonly Shape[], table: readonly Shape[]): boolean {
  const numbers = column.filter((shape) => shape.kind === 'number');
  const [inBrackets, others] = [
    numbers.filter(isInBrackets),
    numbers.filter((own) => !isInBrackets(own)),
  ];
  const isMinus = (own: Shape) =>
    own.kind === 'number' && (own.minus === 'before' || own.minus === 'behind');
  const isElsewhere = (own: Shape) => isMinus(own) && own.kind === 'number' && !own.isPercent;
  if (inBrackets.length === 0 || inBrackets.length >= others.length) return false;
  if (column.some(isMinus) || table.some(isElsewhere)) return false;
  const counts = Map.groupBy(others, decimalsOf);
  const [usual = 0] = [...counts].sort(([, a], [, b]) => b.length - a.length)[0] ?? [];
  return usual > 0 && inBrackets.every((own) => decimalsOf(own) === usual);
}

/** As the names of such rows say it, in the languages of the site. */
const ERROR =
  /(?:^|[^\p{L}])(?:s\.? ?[ed]\.?|std|standard|errors?|erreurs?|fehler|errore|erro|est[áa]ndar|padr[ãa]o|t-?(?:stat\w*|values?)|خطأ|الخطأ|انحراف|الانحراف)(?:[^\p{L}]|$)/iu;

/**
 * Rows whose brackets hold the error of the value above: the row has no name while others have one, or the
 * same name as another such row, or one that says it. In a table without names there is such a row below at
 * least every second value.
 */
function errorRowsIn(cells: readonly CellText[], shapes: readonly Shape[]): Set<number> {
  const numbers = Map.groupBy(
    shapes.filter((shape) => shape.kind === 'number'),
    ({ cell }) => cell.row,
  );
  const names = new Map<number, string>();
  for (const { text, row, isHead } of cells)
    if (!isHead && /\p{L}/u.test(text) && !names.has(row)) names.set(row, text.trim());
  const rows = [...numbers].flatMap(([row, own]) => (own.every(isInBrackets) ? [row] : []));
  if (names.size === 0) return new Set(rows.length * SURE > numbers.size ? rows : []);
  const isRepeated = (name: string | undefined) =>
    rows.filter((row) => names.get(row) === name).length > 1;
  return new Set(
    rows.filter((row) => {
      const name = names.get(row);
      return name === undefined || isRepeated(name) || ERROR.test(name);
    }),
  );
}

function countedRows(numbers: readonly NumberShape[]): Set<number> {
  const rows = Map.groupBy(
    numbers.filter((own) => own.minus === 'brackets' && isWhole(own)),
    ({ cell }) => cell.row,
  );
  const isCounted = (own: readonly NumberShape[]) =>
    own.length > 1 &&
    own.every(({ digits }, at) => Number(digits[0]) === Number(own[0]?.digits[0]) + at);
  return new Set([...rows].flatMap(([row, own]) => (isCounted(own) ? [row] : [])));
}

interface TableEvidence extends Evidence {
  /** Whether one of its columns says that "." parts thousands, and another that "," does. */
  readonly areTwoParts: boolean;
  /** In one of its columns spaces part thousands. */
  readonly hasSpaces: boolean;
}

interface Codes {
  /** Lengths of whole numbers of which one begins with 0, or that stand among others such as "d2". */
  readonly lengths: ReadonlySet<number>;
  /** Long whole numbers, all of one length. */
  readonly areLong: boolean;
  /** Such as "1.2.1". Then "1.2" beside it is none of the numbers either. */
  readonly haveParts: boolean;
}

function codesIn(cells: readonly CellText[]): Map<number, Codes> {
  const columns = Map.groupBy(
    cells.filter(({ isHead }) => !isHead),
    ({ column }) => column,
  );
  const mixed = [...columns.values()].map((own) =>
    own.flatMap(({ text }) => (/^[\da-f]*[a-f][\da-f]*\d$/i.test(text) ? [text.length] : [])),
  );
  /** A table of codes, and not one of numbers with a code before each row. */
  const everywhere = mixed.filter(({ length }) => length > 0).length * 2 > mixed.length;
  return new Map(
    [...columns].map(([column, own], at) => {
      const texts = own.flatMap(({ text }) => plain(text) ?? []);
      const whole = texts.filter((text) => /^\d+$/.test(text));
      const [first = ''] = whole;
      return [
        column,
        {
          lengths: new Set([
            ...whole.filter((text) => /^0\d/.test(text)).map(({ length }) => length),
            ...(everywhere ? mixed.flat() : (mixed[at] ?? [])),
          ]),
          areLong:
            whole.length > 2 &&
            first.length > 6 &&
            whole.every((one) => one.length === first.length),
          haveParts: texts.some(
            (text) =>
              /^\d+(?:\.\d+){2,}\.?$/.test(text) && readingOf(text.split(/(\.)/)) === undefined,
          ),
        },
      ];
    }),
  );
}

/** More digits than this are lost in a cell. */
const DIGITS = 15;
/** Whole numbers without a sign for thousands are longer than this only if they are codes. */
const CODE = 9;
const PHONE = 6;

interface Said {
  readonly own: Evidence;
  readonly table: TableEvidence;
  readonly file: Decimal | undefined;
}

function numberOf(
  shape: NumberShape,
  { own, table, file }: Said,
  codes: Codes | undefined,
  isLoss: boolean,
): CellValue | undefined {
  const { cell, minus, hasPlus, isPercent, currency, digits, reading } = shape;
  const known =
    evident(shape) ??
    settled(reading, own, table) ??
    byFile(reading, own, table, file) ??
    // The columns beside it have spaces for thousands.
    (reading.is === 'spaced' && table.hasSpaces && !own.hasLong && !isLikePhone(shape)
      ? { point: '', between: ' ' }
      : undefined);
  if (known === undefined) return undefined;
  const { point, between } = known;
  const parts = digits.filter((_, at) => at % 2 === 0);
  const decimals = point === '' ? '' : (parts.at(-1) ?? '');
  const whole = (point === '' ? parts : parts.slice(0, -1)).join('');
  if (whole.length > 1 && whole.startsWith('0')) return undefined;
  if (`${whole}${decimals}`.replace(/^0+/, '').length > DIGITS) return undefined;
  if (digits.length === 1) {
    if (whole.length > (hasPlus ? PHONE : CODE)) return undefined;
    if (codes?.areLong === true || codes?.lengths.has(whole.length) === true) return undefined;
  }
  if (codes?.haveParts === true && digits.includes('.')) return undefined;
  if (minus === 'brackets' && !isLoss && !table.bracketsAreMinus) return undefined;
  if (minus === 'brackets' && table.counted.has(cell.row)) return undefined;
  if (shape.isApart && !own.signsAreApart) return undefined;
  if (shape.isApart && hasPlus && isLikePhone(shape)) return undefined;
  // "3-" is how some people write the third.
  if (minus === 'behind' && digits.length === 1 && !own.minusBehind) return undefined;

  const value = isPercent ? hundredth(whole, decimals) : joined(whole, decimals);
  const isZero = !/[1-9]/.test(value);
  const shown =
    (whole === '' ? '#' : between === '' ? '0' : '#,##0') +
    (decimals === '' ? '' : `.${'0'.repeat(decimals.length)}`) +
    (isPercent ? '%' : '');
  const [before, behind] = currency.map((sign) => (sign === '' ? '' : `"${sign}"`));
  const format = `${before ?? ''}${shown}${behind ?? ''}`;
  return {
    value: minus === 'none' || isZero ? value : `-${value}`,
    format:
      minus === 'brackets' ? `${format};(${format})` : hasPlus ? `+${format};-${format}` : format,
    ...('isByFile' in known ? { isByFile: true } : {}),
  };
}

/**
 * "23,1 %" and "1.118,40" can be read in one way only, also in a column that writes its other numbers the other
 * way. "1,2" can be the number of a chapter, and "1.234 %" is open.
 */
function evident({ reading, isPercent }: NumberShape) {
  if (reading.is !== 'clear' || (reading.point !== '.' && reading.point !== ',')) return undefined;
  const { point, between } = reading;
  return isPercent || between === '.' || between === ',' ? { point, between } : undefined;
}

/** What the signs of a number are, by itself or by what stands around it. */
function settled(
  reading: Reading,
  own: Evidence,
  table: Evidence,
): Pick<Extract<Reading, { is: 'clear' }>, 'point' | 'between'> | undefined {
  if (reading.is === 'spaced')
    return own.spaces !== undefined || table.spaces === 'clear'
      ? { point: '', between: ' ' }
      : undefined;
  if (reading.is === 'clear') {
    if (reading.between === '٬' && table.hasOddPoint) return undefined;
    const says = decimalIn(reading);
    // The column writes it the other way, or in both ways alike.
    return says === undefined || says === own.decimal ? reading : undefined;
  }
  const { sign } = reading;
  const decimal =
    own.decimal ??
    // Where the column and the table say something else, nothing is known.
    only([decimalWith(own.parts), table.decimal ?? decimalWith(table.parts)]);
  return decimal === undefined ? undefined : signsWith(decimal, sign);
}

const signsWith = (decimal: Decimal, sign: '.' | ',') =>
  (decimal === 'point') === (sign === '.')
    ? ({ point: sign, between: '' } as const)
    : ({ point: '', between: sign } as const);

/** Only where the column and the table say nothing. Where they say two things, the file does not decide. */
function byFile(reading: Reading, own: Evidence, table: Said['table'], file: Decimal | undefined) {
  const isOpen = [own.decimal, own.parts, table.decimal, table.parts].every(
    (one) => one === undefined,
  );
  return reading.is === 'either' &&
    file !== undefined &&
    isOpen &&
    !table.saysBoth &&
    !table.areTwoParts
    ? { ...signsWith(file, reading.sign), isByFile: true }
    : undefined;
}

const joined = (whole: string, decimals: string) =>
  `${whole === '' ? '0' : whole}${decimals === '' ? '' : `.${decimals}`}`;

/** By moving the point, so that no digit changes. */
function hundredth(whole: string, decimals: string): string {
  const all = `00${whole}`;
  const [left, right] = [all.slice(0, -2).replace(/^0+(?=\d)/, ''), `${all.slice(-2)}${decimals}`];
  return joined(left === '' ? '0' : left, right.replace(/0+$/, '') === '' ? '' : right);
}

interface NamedDateShape {
  readonly kind: 'named-date';
  readonly cell: CellText;
  readonly value: CellValue;
}

const NAMED = [
  /^(?<day>\d{1,2})(?<one>\.? ?|-)(?<name>\p{L}{3,10})(?<two>\.? ?|-)(?<year>\d{4})$/u,
  /^(?<name>\p{L}{3,10})(?<one>\.? )(?<day>\d{1,2})(?<two>, ?| )(?<year>\d{4})$/u,
];

/** "15 Jan 2026": with the name of its month a date leaves nothing open. */
function namedDate(cell: CellText, text: string): NamedDateShape | undefined {
  for (const pattern of NAMED) {
    const { day = '', one = '', name = '', two = '', year = '' } = pattern.exec(text)?.groups ?? {};
    const month = monthOf(name);
    if (month === undefined) continue;
    const value = daysUntil(Number(year), month.number, Number(day));
    if (value === undefined) return undefined;
    const [days, called] = ['d'.repeat(day.length), month.isShort ? 'mmm' : 'mmmm'];
    const [first, second] = text.startsWith(day) ? [days, called] : [called, days];
    const between = (sign: string) => (sign === '' ? '' : `"${sign}"`);
    const format = `[$-${month.language}]${first}${between(one)}${second}${between(two)}yyyy`;
    return { kind: 'named-date', cell, value: { value, format } };
  }
  return undefined;
}

interface DateShape {
  readonly kind: 'date';
  readonly cell: CellText;
  /** As they stand: two of them are the day and the month. */
  readonly parts: readonly [string, string, string];
  readonly sign: string;
  readonly yearIsFirst: boolean;
}

function dateShape(cell: CellText, text: string): DateShape | undefined {
  const [, first = '', sign = '', second = '', third = ''] =
    /^(\d{1,4})([-/.])(\d{1,2})\2(\d{1,4})$/.exec(text) ?? [];
  const lengths = [first.length, third.length];
  const yearIsFirst = lengths[0] === 4 && (lengths[1] ?? 0) < 3;
  if (!yearIsFirst && !(lengths[1] === 4 && (lengths[0] ?? 0) < 3)) return undefined;
  return { kind: 'date', cell, parts: [first, second, third], sign, yearIsFirst };
}

/** Where the day stands, by the dates that leave no choice. With points it is always first. */
function dayIn(dates: readonly DateShape[]): Evidence['day'] {
  const says = dates.flatMap(({ parts: [first, second], sign, yearIsFirst }) => {
    if (yearIsFirst) return [];
    if (sign === '.' || Number(first) > 12) return ['first' as const];
    return Number(second) > 12 ? ['second' as const] : [];
  });
  return new Set(says).size === 1 ? says[0] : undefined;
}

/** The format counts 1900 as a year with 29 February. From March on its days are right. */
const FIRST_DAY = 61;

/** A day as the format counts it. Undefined if there is no such day, or if the format counts it wrong. */
function daysUntil(year: number, month: number, date: number): string | undefined {
  const found = new Date(Date.UTC(year, month - 1, date));
  if (found.getUTCMonth() !== month - 1 || found.getUTCDate() !== date) return undefined;
  const count = Math.round((found.getTime() - Date.UTC(1899, 11, 30)) / 86_400_000);
  return count < FIRST_DAY ? undefined : String(count);
}

function dateOf(
  { parts, sign, yearIsFirst }: DateShape,
  day: Evidence['day'],
): CellValue | undefined {
  // The same day and month say the same either way, but that is no reason to begin a new kind of cell.
  if (!yearIsFirst && day === undefined) return undefined;
  const names = yearIsFirst ? 'ymd' : day === 'first' ? 'dmy' : 'mdy';
  const numberOf = (name: string) => Number(parts[names.indexOf(name)]);
  const [year, month, date] = ['y', 'm', 'd'].map(numberOf) as [number, number, number];
  const value = daysUntil(year, month, date);
  if (value === undefined) return undefined;
  return {
    value,
    format: parts.map(({ length }, at) => (names[at] ?? '').repeat(length)).join(`"${sign}"`),
  };
}
