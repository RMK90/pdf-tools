import { describe, expect, test } from 'vitest';
import { readPage, readPages, textOf } from '../src/index.ts';
import { lettersFrom, mirrored, type SeenLine } from './seen.ts';

const read = (...lines: (string | SeenLine)[]) => textOf(readPage(lettersFrom(...lines)));

describe('order of a line', () => {
  test.each([
    ['Latin', 'Hello world', 'Hello world'],
    ['Arabic', mirrored('مرحبا بكم'), 'مرحبا بكم'],
    ['a number in Arabic', `${mirrored(' دينار')}350${mirrored('المبلغ ')}`, 'المبلغ 350 دينار'],
    ['an amount', `${mirrored(' دينار')}1,250.75${mirrored('المبلغ ')}`, 'المبلغ 1,250.75 دينار'],
    ['a date', `15/03/2026${mirrored('بتاريخ ')}`, 'بتاريخ 15/03/2026'],
    // The bidirectional algorithm shows the parts of such a date from the right after Arabic letters.
    ['a date with hyphens', `2026-08-31${mirrored('قبل ')}`, 'قبل 31-08-2026'],
    ['Arabic digits', `١٫٢٥${mirrored('السعر ')}`, 'السعر ١٫٢٥'],
    // Fonts for Arabic digits can draw the comma of a number and name it a low quotation mark.
    ['a low mark in a number', `١٣٢٨\u201A٩${mirrored('بلغت ')}`, 'بلغت ١٣٢٨,٩'],
    ['a low mark elsewhere', mirrored('كتاب\u201A 5'), 'كتاب\u201A 5'],
    [
      'thousands with a space',
      `${mirrored(' دينار')}1 250${mirrored('نحو ')}`,
      'نحو 1\u00A0250 دينار',
    ],
    [
      'millions',
      `${mirrored(' نسمة')}١ ٢٥٠ ٠٠٠,٥${mirrored('نحو ')}`,
      'نحو ١\u00A0٢٥٠\u00A0٠٠٠,٥ نسمة',
    ],
    // Numbers beside each other are read from the right, and so are the parts of a telephone number.
    [
      'numbers in a row',
      `${mirrored(' فقط')}7 12 100${mirrored('الأرقام ')}`,
      'الأرقام 100 12 7 فقط',
    ],
    ['a telephone number', `+41 22 338 91 11${mirrored('الهاتف: ')}`, 'الهاتف: 11 91 338 22 41+'],
    ['two numbers', `11${mirrored(' من أصل ')}9${mirrored('حضر ')}`, 'حضر 9 من أصل 11'],
    ['Latin words in Arabic', `Karim Haddad${mirrored('السيد ')}`, 'السيد Karim Haddad'],
    ['a Latin name with a number', `ThinkPad X1${mirrored('من نوع ')}`, 'من نوع ThinkPad X1'],
    ['an address', `office@example.org${mirrored('إلى ')}`, 'إلى office@example.org'],
    [
      'Arabic in Latin',
      `The sign said ${mirrored('أهلا وسهلا')} in red`,
      'The sign said أهلا وسهلا in red',
    ],
    ['a price in Latin', 'drops from $1,800 to $1,650.', 'drops from $1,800 to $1,650.'],
  ])('%s', (_, seen, meant) => {
    // The direction of the page decides where a line has as much of both.
    const page = /^\p{Script=Arabic}/u.test(meant)
      ? 'هذه صفحة باللغة العربية'
      : 'A page in English';
    const isRtl = page !== 'A page in English';
    expect(read(isRtl ? mirrored(page) : page, seen)).toBe(`${page}\n${meant}`);
  });

  test('a line in Arabic stays one on a page that is mostly English', () => {
    const seen = `${mirrored(' الآن')}Chrome${mirrored(' باستخدام ')}PDF${mirrored('افتح ملف ')}`;
    const page = 'All the rest of this page is written in English';
    expect(read(page, seen)).toBe(`${page}\nافتح ملف PDF باستخدام Chrome الآن`);
    // Arabic after an English label does not turn the line around.
    expect(read(page, `Name: ${mirrored('محمد عبد الله')}`)).toBe(`${page}\nName: محمد عبد الله`);
  });

  test('brackets are the right way round, whichever of the two a file stores', () => {
    expect(read(`)${mirrored('للعائلة')}( ${mirrored('تأمين')}`)).toBe('تأمين (للعائلة)');
    expect(read(`(${mirrored('للعائلة')}) ${mirrored('تأمين')}`)).toBe('تأمين (للعائلة)');
    expect(read('a (b) c')).toBe('a (b) c');
  });

  test('cells that stand near each other make no number of their own', () => {
    const beside = [
      ...lettersFrom({ seen: `${mirrored('حصص')} 3`, left: 50 }),
      ...lettersFrom({ seen: `100 ${mirrored('الحصة')}`, left: 84 }),
    ];
    expect(textOf(readPage(beside))).toBe('الحصة 100 3 حصص');
  });

  test('a bracket that closes one of the line above stays as it is', () => {
    const whole = 'تأمين (للعائلة) والسكن';
    const [open, close] = ['خدمة الدفاع (Taxpayer', 'Service) إذا كانوا'];
    const [first, second] = [
      `Taxpayer${mirrored('خدمة الدفاع (')}`,
      `${mirrored(') إذا كانوا')}Service`,
    ];
    expect(read(mirrored(whole), first, second)).toBe(`${whole}\n${open}\n${close}`);
    // The same in a file that stores the brackets that are seen.
    const turned = (text: string) =>
      text.replace(/[()]/g, (bracket) => (bracket === '(' ? ')' : '('));
    expect(read(turned(mirrored(whole)), turned(first), turned(second))).toBe(
      `${whole}\n${open}\n${close}`,
    );
  });
});

describe('letters', () => {
  test('shapes become the letters they stand for, also lam with alef', () => {
    expect(read('\uFE91\uFEFC\uFEB3')).toBe('سلاب');
    expect(read('\uFB01ne')).toBe('fine');
  });

  test('vowel marks stay with their letter', () => {
    expect(read(mirrored('مُحَمَّد'))).toBe('مُحَمَّد');
  });

  test('a mark that a file gives after another line goes to its own', () => {
    const [above, below] = [mirrored('الآن'), mirrored('رسالة')].map((seen, at) =>
      lettersFrom({ seen, y: 100 + at * 14 }),
    );
    const last = below?.[0];
    if (above === undefined || below === undefined || last === undefined) throw new Error('Empty');
    const mark = { ...last, text: '\u064E', right: last.left, isFirst: false };
    expect(textOf(readPage([...above, mark, ...below]))).toBe('الآن\nرسالةَ');
  });

  test('a letter without width goes to the one it was drawn with', () => {
    const letters = lettersFrom(mirrored('سلم'));
    const lam = letters[1];
    if (lam === undefined) throw new Error('There is no lam');
    const alef = { ...lam, text: 'ا', left: lam.right, right: lam.right };
    expect(textOf(readPage(letters.toSpliced(2, 0, alef)))).toBe('سلام');
  });

  /** A letter without a width, so many points below the line of the one that it is drawn with. */
  const drawnBelow = (text: string, word: string, at: number, below: number) => {
    const letters = lettersFrom(mirrored(word));
    const own = letters.find((letter) => letter.text === word.at(at));
    if (own === undefined) throw new Error('No letter');
    const x = (own.left + own.right) / 2;
    const [baseline, top] = [own.baseline + below, own.top + below];
    return [...letters, { ...own, text, left: x, right: x, baseline, top, isFirst: true }];
  };

  test('nor is one lost whose font draws it a little off the line', () => {
    // As the statistics of Jordan have "في": the last letter stands under the one before it.
    expect(textOf(readPage(drawnBelow('ي', 'ف', -1, 3)))).toBe('في');
    // Dots under a yeh without them are one letter with it.
    expect(textOf(readPage(drawnBelow('ي', 'حوالى', -1, 3)))).toBe('حوالي');
    // Dots of a letter can have the name of another one. They stand further off.
    expect(textOf(readPage(drawnBelow('ن', 'ف', -1, -5)))).toBe('ف');
  });

  test('signs that nobody sees are left out', () => {
    expect(read('soft\u200E\u0007')).toBe('soft');
  });

  test('text drawn twice to look bold is read once', () => {
    const letters = lettersFrom('Total');
    const again = letters.map((own) => ({ ...own, left: own.left + 0.2, right: own.right + 0.2 }));
    expect(textOf(readPage([...letters, ...again]))).toBe('Total');
  });
});

describe('letters that share a shape with those of another language', () => {
  test('in Arabic they are Arabic', () => {
    // As Arial, Tahoma and Times give them back.
    expect(read(mirrored('الریاضیات علی اللجنة'))).toBe('الرياضيات على اللجنة');
    expect(read(mirrored('ھذا الکتاب للمدرسة'))).toBe('هذا الكتاب للمدرسة');
    expect(read(mirrored('المدرسة '), `۱۲۳${mirrored('الرقم ')}`)).toContain('الرقم ١٢٣');
  });

  test('Persian and Urdu keep theirs', () => {
    expect(read(mirrored('این کتاب کوچک گلهای بهاری است'))).toBe('این کتاب کوچک گلهای بهاری است');
    expect(read(mirrored('بچوں کے لیے لکھی گئی ہے'))).toBe('بچوں کے لیے لکھی گئی ہے');
  });

  test('a word that says nothing goes with the rest of the file', () => {
    const pages = [lettersFrom(mirrored('سریع')), lettersFrom(mirrored('اللغة العربیة والمدرسة'))];
    expect(readPages(pages).map(textOf)).toEqual(['سريع', 'اللغة العربية والمدرسة']);
    const persian = [lettersFrom(mirrored('سریع')), lettersFrom(mirrored('چاپ گلهای پنج'))];
    expect(readPages(persian).map(textOf)[0]).toBe('سریع');
  });
});

describe('the page', () => {
  test('cells of a row have a tab between them, from the right in Arabic', () => {
    expect(read('Place\tKm', 'Aqaba\t330')).toBe('Place\tKm\nAqaba\t330');
    const row = (price: string, name: string) => `${price}\t${mirrored(name)}`;
    expect(read(row(mirrored('السعر'), 'المادة'), row('12', 'طحين'))).toBe(
      'المادة\tالسعر\nطحين\t12',
    );
  });

  test('columns are read one after the other', () => {
    const left = [
      'These lines stand in the first',
      'of two columns, and they fill',
      'all of the room they have got',
    ];
    const right = [
      'Here the second column begins',
      'which must be read only after',
      'the first one came to its end',
    ];
    const lines = left.flatMap((seen, at) => [
      { seen, y: 100 + at * 14 },
      { seen: right[at] ?? '', left: 240, y: 100 + at * 14 },
    ]);
    expect(read(...lines)).toBe([...left, ...right].join('\n'));
  });

  test('columns are found when one of them begins with a short heading', () => {
    const long = [
      'and here come some lines that',
      'fill the whole of the column',
      'which they stand in, one by',
      'one until the end of it here',
    ];
    const page = (left: string[], right: string[], edge = 240) => {
      const width = (seen: string) => seen.length * 5;
      return [
        ...left.map((seen, at) => ({ seen, y: 100 + at * 14 })),
        // From the right edge in Arabic, from the left one otherwise.
        ...right.map((seen, at) => ({
          seen,
          left: /\p{Script=Arabic}/u.test(seen) ? 385 - width(seen) : edge,
          y: 100 + at * 14,
        })),
      ];
    };
    const begins = ['Boats', ...long];
    expect(read(...page(begins, long))).toBe([...begins, ...long].join('\n'));
    expect(read(...page(long, begins))).toBe([...long, ...begins].join('\n'));
    expect(read(...page(begins, begins))).toBe([...begins, ...begins].join('\n'));

    const arabic = [
      'هذه السطور تملأ العمود كله هنا',
      'وتأتي واحدا بعد الآخر من فوق',
      'حتى ينتهي العمود في آخر سطر',
      'ثم يبدأ العمود الآخر من جديد',
    ];
    const title = ['القوارب', ...arabic];
    const seen = (lines: string[]) => lines.map(mirrored);
    expect(read(...page(seen(arabic), seen(title)))).toBe([...title, ...arabic].join('\n'));
    expect(read(...page(seen(title), seen(arabic)))).toBe([...arabic, ...title].join('\n'));
  });

  test('a table with a narrow first column stays one', () => {
    const rows = [
      'Tool\tWhat you should know of it',
      'Drill\tComes with its two batteries',
      'Ladder\tReaches up to four metres',
      'Saw\tBring it back clean and dry',
    ];
    const lines = rows.map((seen, at) => ({ seen, y: 100 + at * 14 }));
    expect(read(...lines)).toBe(rows.join('\n'));
  });

  describe('a large first letter', () => {
    const lines = [
      'nce upon a time there was a boat',
      'that went out every morning, and',
      'came back in the evening with no',
    ];
    const last = 'fish at all, since nobody had a net';
    /** Lines 11 points apart, the first three beside a letter that stands on the third. */
    const page = (first: SeenLine[], left = 72) => [
      ...first,
      ...lines.map((seen, at) => ({ seen, left, y: 100 + at * 11 })),
      { seen: last, y: 133 },
    ];

    test('begins the first line, and draws no other into it', () => {
      const text = [`O${lines[0] ?? ''}`, ...lines.slice(1), last].join('\n');
      expect(read(...page([{ seen: 'O', y: 122, size: 42 }]))).toBe(text);
      // Some files write it last.
      const [first, ...others] = page([{ seen: 'O', y: 122, size: 42 }]);
      expect(read(...others, first ?? '')).toBe(text);
    });

    test('also from the right, in Arabic', () => {
      const text = [
        'كان في قديم الزمان مركب صغير',
        'يخرج كل صباح إلى البحر الكبير',
        'ثم يعود في المساء ولا سمك فيه',
      ];
      const rows = text.map((line, at) => ({
        seen: mirrored(at === 0 ? line.slice(1) : line),
        left: 200 - (at === 0 ? line.length - 1 : line.length) * 5,
        y: 100 + at * 11,
      }));
      expect(read({ seen: 'ك', left: 201, y: 122, size: 42 }, ...rows)).toBe(text.join('\n'));
    });

    test('the room beside it is a space only if it can be a word', () => {
      const apart = (first: string, rest: string) =>
        read(
          { seen: first, y: 111, size: 24 },
          { seen: rest, left: 65, y: 100 },
          { seen: 'that went out every morning, and', left: 65, y: 111 },
          { seen: last, y: 122 },
        ).split('\n')[0];
      expect(apart('T', 'here was a boat')).toBe('There was a boat');
      expect(apart('A', 'boat went out')).toBe('A boat went out');
    });

    test('a sign in front of a note is one too, but no line above it takes it', () => {
      const above = 'This line goes over the whole width';
      const [title, ...rest] = read(
        { seen: above, y: 89 },
        ...page([{ seen: '▲', y: 122, size: 42 }]),
      ).split('\n');
      expect(title).toBe(above);
      expect(rest).toEqual([`▲${lines[0] ?? ''}`, ...lines.slice(1), last]);
    });

    test('letters of a large word and brackets around lines are none', () => {
      const first = lines[0] ?? '';
      expect(read(...page([{ seen: 'ON', y: 122, size: 42 }], 100)).split('\n')[0]).toBe(first);
      expect(read(...page([{ seen: '{', y: 122, size: 42 }])).split('\n')[0]).toBe(first);
    });
  });

  test('lines are read from the top, whatever order the file has', () => {
    expect(read({ seen: 'second', y: 200 }, { seen: 'first', y: 100 })).toBe('first\nsecond');
  });

  test('turned text comes after the rest and is read as if it stood upright', () => {
    const page = readPage(
      lettersFrom({ seen: 'DRAFT copy', y: 10, turn: -90 }, { seen: 'The text', y: 300 }),
    );
    expect(textOf(page)).toBe('The text\nDRAFT copy');
  });

  test('an empty page has no text', () => {
    expect(readPage([])).toEqual({ lines: [] });
    expect(read('   ')).toBe('');
  });
});

describe('places of words', () => {
  test('each word has a box around its letters', () => {
    const [line] = readPage(lettersFrom('one two')).lines;
    expect(line?.cells).toEqual([
      [
        { text: 'one', box: [50, 91, 65, 102] },
        { text: 'two', box: [70, 91, 85, 102] },
      ],
    ]);
  });

  test('words of a turned line have their box where the page shows them', () => {
    const [line] = readPage(lettersFrom({ seen: 'up', y: 100, turn: -90 })).lines;
    // Measured on the page turned back, x runs up the page and y to the right.
    const [word] = line?.cells[0] ?? [];
    expect(word?.box.map(Math.round)).toEqual([91, -60, 102, -50]);
  });
});
