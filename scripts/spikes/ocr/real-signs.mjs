/**
 * The numbers and commas on the 13 scans of "real-scans.txt", read from the pictures by a model, not by a
 * person, in S42. A number is as it is read: "0.5" for what an old page prints as «٠ر٥», "75%" for «٧٥ ٪».
 * What a slash or a dash joins are numbers by themselves. Of a comma «،» the word before it.
 */
export const realSigns = {
  'dz-1965': {
    kind: '٠-٩',
    numbers: `15 1385 75% 1% 10 15% 15% 5% 5% 10% 25% 10% 0.5% 0.5% 3% 0.55 5% 67% 56% 0.60 64 65 0.50 0.10 2
      70.80 91.35 1 1 2 5.35 5.50 3 3 2.45 673 2.75 4 0.70 0.80 5 0.30 14% 2% 5% 3 1 0.60 0.50 0.10 0.60 0.30 2
      0.60 1 0.30 2.75 4 4 1963 15 0.15 0.79 1963 15 0.20`,
    commas: `ذكر المستدير المستطيل المستدير المستطيل المستدير المستطيل المستدير المستطيل الصنع شهر المادة شهر
      كفايته`,
  },
  'dz-1968': {
    kind: '٠-٩',
    numbers: `14 1388 4 5 25 26 6 27 28 29 64 10 421 11 1964 30 31 22 1387 21 1968 68 76 5 1388 3 1968 5 68 9 23
      1387 23 1968 65 182 11 1385 10 1965 67 242 7 1386 18 1967 67 222 15 1387 19 1967 68 9 29 1387 29 1968 5 68
      9 23 1968 1 2 1967 2 5 1388 3 1968`,
    commas: `بها لها المقررة الحكومة الوزراء الداخلية الحكومة البلدى واجتماعي المدرسية`,
  },
  'dz-1970': {
    kind: '٠-٩',
    numbers: `18 1389 2 13 1389 19 1970 13 1389 19 1970 65 182 11 1385 10 1965 69 101 17 1389 26 1969 2 13 1389 19
      1970 13 1389 19 1970 13 1389 19 1970 361 13 1389 19 1970 65 182 11 1385 10 1965 68 69 22 1387 21 1968 68
      619 24 1388 15 1968 69 77 28 1389 13 1969 2 13 1389 19 1970 13 1389 19 1970`,
    commas: `الحكومة الوزراء الحكومة الآلي والتخطيط حسين الحكومة الوزراء الحكومة الكبيرة مغنية الكبيرة الحكومة
      الوزراء`,
  },
  'dz-1975': {
    kind: '0-9',
    numbers: `14 1395 74 213 1394 15 1974 1974 1975 19 1389 26 1970 1969 1970 2 1394 5 1974 10 10.2 4.00 10.3 10.7
      4.125 10.8 11.2 4.125 11.3 11.7 4.3125 11.8 12.2 4.4375 12.3 12.7 4.5625 11 11.2 4.50 11.3 11.7 4.5625 11.8
      12.2 4.625 12.3 12.7 4.6875 12.8 13 4.75 12 12.2 5.5 12.3 12.7 5.5625 12.8 13.2 5.625 13.3 13.7 5.75 13.8 14
      5.875 679 2 7 1395 17 1975 75 82 7 1395 17 1975 65 182 70 53 11 1385 10 1965 18 1390 21 1970 74 116 17 1394
      31 1974 1975 11 75 20 26 1394 9 1975 74 116 17 1394 31 1974 1975 5.349.000 2 1975 5.349.000 3 7 1395 17
      1975`,
    commas: `1975 الحكومة الوزراء المالية الحكومة 1975 منه 1974 والرياضة والرياضة والرياضة يخصه`,
  },
  'dz-1980': {
    kind: '0-9',
    numbers: `772 357 35701 35703 35705 35707 35710 35711 35713 35715 35717 35719 358 35801 35803 35805 35807 35809
      37431 35810 359 35901 35903 35906 35906 35908 35910 35911 35912 35914 28 1400 35915 35917 35919 35920 35922
      35924 35925 35927 35928 35930 35931 35933 35935 35936 35938 35940 35942 35943 35944 35945 35946 35947 35949
      35950 35951 35952 360 36001 36003`,
    commas: `المعدنية`,
  },
  'dz-1985': {
    kind: '0-9',
    numbers: `28 1405 84 387 29 1405 22 1984 84 388 29 1405 22 1984 2 3 1013 42 84 06 7 1984`,
    commas: `المصنفة المصنفة ادارى المالى له الحاجة الديوان به الخصوص المعنيين اعلاه المعلومات المعنية ومراقبتها
      الوطنى وطبعها الجيولوجية يحدث به والاقتصادية باستمرار الدولى دراسية ومعارض الارض الاطار`,
  },
  'dz-1995': {
    kind: '0-9',
    numbers: `28 1416 40 5 1.200.000 1.300.000 2.500.000 33 01 33 03 37 02 338.000 338.000 8.000.000 44 12
      69.000.000 69.000.000 69.000.000 77.000.000 77.000.000 77.000.000 95 194 24 1416 22 1995 116 5 13 6 84 17 8
      1404 7 1984 94 03 27 1415 31 1994 1995 5 1415 7 1995`,
    commas: `1995 الدولة المالية الدستور منه الانتقالية منها المالية والمتمم 1995`,
  },
  'emro-rc31-3': {
    kind: '٠-٩',
    numbers: `25 000 65 000 1986 1987 117`,
    commas: `1987 الكافية المالية والعمالة التكاليف العربية المجالات`,
  },
  'emro-rc33-4': {
    kind: '٠-٩',
    numbers: `8 1 5 1986 1987 1 2 3 4 6 7 1987 52 49 17 1986 77 16 1 77 38`,
    commas: `1 العالمية الدائمة المجلس والوطني الإقليمية العامة وينبغي ذلك والسبعين المنقحة تجريبي العالمية
      والإقليمية والوطنية الإجتماعية المنظمات المجلس الباقية عشرة`,
  },
  'emro-rc36': {
    kind: '٠-٩',
    numbers: `36 6 2 1 4 1 5 2 2 1 2 2 2 3`,
    commas: `أعضاء الإقليمية التخطيط البعثات والفرنسية أشهر الوطني للجميع`,
  },
  'emro-rc38-3': {
    kind: '٠-٩',
    numbers: `38 3 1992 1993 5 1 1991 3.32 2.59 1990 1992 1993 73 550 000 2 1 443 500 3 1992 1993`,
    commas: `دولار دولار الجديد التكاليف التعديلات الدولارية التكاليف تقريبا`,
  },
  'emro-rc40': {
    kind: '٠-٩',
    numbers: `40 3 1 5 1 91 6 46 20 1993 46 20 19 23 6 1993 2 1994 1995 91 12 1994 1995`,
    commas: `6 الأرض جانيرو والبيئة والأربعون 20 والبيئة عمان بالأردن الإقليم الإنمائي الأنروا آسيا الإسلامي
      الجوية الإنمائية الإقليمية للإقليم البيئة القدرات المعلنة الأرض عشرة العشر القرار والأربعين 1995 والتسعين
      الخفض المنقحة تخفيضه تقريبا بالميزانية التقليص`,
  },
  'who-wha51': {
    kind: '٠-٩',
    numbers: `51 1 51 1 101 1998 1 101 6 101 1998 1 101 7 21 2 51 8 21 3 101 1998 1 101 26 51 9 21 4 101 1998 1 101
      9 22 36 23 51 10 23 1 1996 1997 18 11 3 12 9 51 11 51 11 1 51 12 23 2 7 41 7 101 1998 1 101 14 101 17 51 13
      23 3 51 14 4`,
    commas: `1 1 1 1 1997 1`,
  },
};

const western = (text) =>
  text
    .replaceAll(/[٠-٩]/g, (digit) => String(digit.codePointAt(0) & 15))
    .replaceAll(/[٫،٬,]/g, '.');

/** The numbers of a text as above, with a percent sign on either side. */
export const numbersOf = (text) =>
  [...text.matchAll(/([٪%]\s?)?((?:[0-9٠-٩]+(?:[.,٫،٬](?=[0-9٠-٩]))?)+)(\s?[٪%])?/gu)].map(
    ([, before, number, after]) => `${western(number)}${before || after ? '%' : ''}`,
  );
const folded = (word) =>
  western(word)
    .normalize('NFKC')
    .replaceAll(/[^\p{L}\p{Nd}]/gu, '')
    .replaceAll(/[أإآ]/g, 'ا')
    .replaceAll('ى', 'ي')
    .replaceAll('ة', 'ه');

/** How many of the wanted ones are there, each once, and how many others. */
function matched(wanted, there, isSame = (one, other) => one === other) {
  const left = [...there];
  let right = 0;
  for (const one of wanted) {
    const at = left.findIndex((other) => isSame(one, other));
    if (at < 0) continue;
    left.splice(at, 1);
    right++;
  }
  return { right, others: left };
}

/** Words that differ by a letter or two are the same: here only the sign after them counts. */
const isAlike = (one, other) => {
  if (one === other) return true;
  if (one.length < 3 || other.length < 3) return false;
  const pairs = (word) =>
    Array.from({ length: word.length - 1 }, (_, at) => word.slice(at, at + 2));
  const [a, b] = [pairs(one), pairs(other)];
  return a.filter((pair) => b.includes(pair)).length >= 0.5 * Math.max(a.length, b.length);
};

/** What a reading has right of the numbers and signs of a scan. */
export function signsRight(id, text) {
  const { kind, numbers, commas } = realSigns[id];
  const [wanted, there] = [numbers.trim().split(/\s+/), numbersOf(text)];
  const plain = (all) => all.map((one) => one.replace('%', ''));
  const only = (all, sign) => all.filter((one) => one.includes(sign));
  const isDecimal = (one) => /^\d+\.\d+%?$/.test(one);
  const all = matched(plain(wanted), plain(there));
  const percent = matched(only(wanted, '%'), only(there, '%'));
  const decimal = matched(plain(wanted.filter(isDecimal)), plain(there.filter(isDecimal)));
  const before = [...text.matchAll(/([^\s،]+)\s*،/gu)].map(([, word]) => folded(word));
  const comma = matched(commas.trim().split(/\s+/).map(folded), before, isAlike);
  const wrongKind = kind === '0-9' ? /[٠-٩]/g : /[0-9]/g;
  return {
    numbers: [all.right, wanted.length],
    percent: [percent.right, only(wanted, '%').length],
    decimals: [decimal.right, wanted.filter(isDecimal).length],
    commas: [comma.right, commas.trim().split(/\s+/).length],
    'numbers not there': all.others.length,
    'signs not there': percent.others.length + comma.others.length,
    'digits of the other kind': (text.match(wrongKind) ?? []).length,
    others: all.others,
  };
}
