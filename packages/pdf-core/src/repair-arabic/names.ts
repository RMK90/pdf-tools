import { meaningOf } from './letters.ts';

/**
 * Letters by the names that Unicode and the list of Adobe give them, without "arabic", "letter", "form"
 * and "with". A font writes "tehmarbutafinal", "lamalefhamzaaboveisolatedarabic" or "uni0649".
 */
const letters = named(
  0x621,
  'hamza alefmaddaabove alefhamzaabove wawhamzaabove alefhamzabelow yehhamzaabove alef beh tehmarbuta ' +
    'teh theh jeem hah khah dal thal reh zain seen sheen sad dad tah zah ain ghain',
);
named(
  0x640,
  'tatweel feh qaf kaf lam meem noon heh waw alefmaksura yeh fathatan dammatan kasratan fatha damma ' +
    'kasra shadda sukun',
  letters,
);
for (const [name, code] of Object.entries({
  kashida: 0x640,
  superscriptalef: 0x670,
  alefwasla: 0x671,
  peh: 0x67e,
  tcheh: 0x686,
  jeh: 0x698,
  veh: 0x6a4,
  keheh: 0x6a9,
  gaf: 0x6af,
  farsiyeh: 0x6cc,
}))
  letters.set(name, code);

const DIGITS = 'zero one two three four five six seven eight nine';
const digits = named(0x660, DIGITS);
/** Signs that have the name of a Latin one, with "arabic". */
const signs = new Map([
  ['comma', 0x60c],
  ['semicolon', 0x61b],
  ['question', 0x61f],
  ['questionmark', 0x61f],
  ['percent', 0x66a],
  ['percentsign', 0x66a],
]);

const latin = named(0x30, DIGITS);
named(
  0x20,
  'space exclam quotedbl numbersign dollar percent ampersand quotesingle parenleft parenright asterisk ' +
    'plus comma hyphen period slash',
  latin,
);
named(0x3a, 'colon semicolon less equal greater question at', latin);
named(0x5b, 'bracketleft backslash bracketright asciicircum underscore grave', latin);
named(0x7b, 'braceleft bar braceright asciitilde', latin);
for (const [name, code] of Object.entries({
  hyphenminus: 0x2d,
  guillemotleft: 0xab,
  guillemotright: 0xbb,
  endash: 0x2013,
  emdash: 0x2014,
  quoteleft: 0x2018,
  quoteright: 0x2019,
  quotedblleft: 0x201c,
  quotedblright: 0x201d,
  bullet: 0x2022,
  ellipsis: 0x2026,
}))
  latin.set(name, code);

function named(from: number, names: string, into = new Map<string, number>()) {
  for (const [at, name] of names.split(' ').entries()) into.set(name, from + at);
  return into;
}

/** Of one font only a few hundred names are asked for. None that means something is longer. */
const LONGEST = 80;
/** The longest name first: "alefmaksura" begins with "alef". */
const NAMES = [...letters.keys()].sort((a, b) => b.length - a.length).join('|');
/** Up to four letters that are one sign, and the shape they have. One known font writes "isolatedd". */
const WORDS = new RegExp(`^((?:${NAMES}){1,4})(?:isolatedd?|initial|medial|final|low|high)?$`);
const WORD = new RegExp(NAMES, 'g');

/** What the name of a sign says it is, or nothing: "g12" names no letter. */
export function lettersOfName(name: string): string | undefined {
  if (name.length > LONGEST) return undefined;
  const [own = ''] = name.split('.');
  // "lam_alef-ar" is one sign made of two.
  const parts = own.replace(/-(?:ar|arab)$/, '').split('_');
  const found = parts.map(partOf);
  return found.includes(undefined) ? undefined : found.join('') || undefined;
}

function partOf(name: string): string | undefined {
  const codes = /^uni((?:[0-9A-F]{4})+)$/.exec(name)?.[1]?.match(/.{4}/g) ?? [
    ...(/^u([0-9A-F]{4,6})$/.exec(name)?.slice(1) ?? []),
  ];
  if (codes.length > 0) return joined(codes.map((code) => Number.parseInt(code, 16)));
  const adobe = /^afii57(\d{3})$/.exec(name)?.[1];
  if (adobe !== undefined) return ofAdobe(Number(adobe));
  if (/^[A-Za-z]$/.test(name)) return name;
  const plain = latin.get(name);
  if (plain !== undefined) return meaningOf(plain);

  const word = name.toLowerCase().replace(/arabic|letter|ligature|form$|with/g, '');
  const digit = /^(?:indicdigit)?([a-z]+)$/.exec(word)?.[1] ?? '';
  const isMarked = word !== name.toLowerCase();
  const own = isMarked ? (digits.get(digit) ?? signs.get(word)) : undefined;
  if (own !== undefined) return meaningOf(own);
  const sequence = WORDS.exec(word)?.[1]?.match(WORD);
  return joined((sequence ?? []).map((one) => letters.get(one) ?? 0));
}

const joined = (codes: readonly number[]): string | undefined => {
  const found = codes.map(meaningOf);
  return found.length === 0 || found.includes(undefined) ? undefined : found.join('');
};

/** The numbers that Adobe gave the letters: 57409 is hamza, 57441 feh. */
function ofAdobe(number: number): string | undefined {
  const others: Readonly<Record<number, number>> = {
    381: 0x66a,
    388: 0x60c,
    403: 0x61b,
    407: 0x61f,
    470: 0x647,
    506: 0x67e,
    507: 0x686,
    508: 0x698,
    509: 0x6af,
  };
  const code =
    others[number] ??
    (number >= 392 && number <= 401
      ? 0x660 + number - 392
      : number >= 409 && number <= 434
        ? 0x621 + number - 409
        : number >= 440 && number <= 458 && number !== 447
          ? 0x640 + number - 440
          : undefined);
  return code === undefined ? undefined : meaningOf(code);
}
