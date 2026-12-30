import { describe, expect, test } from 'vitest';
import { readPage, textOf } from '../src/index.ts';
import { line, page, texts } from './pages.ts';
import { lettersFrom, mirrored } from './seen.ts';

/** Lines of one paragraph, as long as each other but for the last. */
const paragraph = (...lines: string[]) =>
  texts(page(lines.flatMap((own, at) => line(own, 200 + at * 14)))).join('\n');

describe('a word that is parted at the end of a line', () => {
  test.each([
    ['is one word again', 'die neue Verord-', 'nung gilt', 'die neue Verordnung gilt'],
    ['with an accent', 'una regla econ\u00F3-', 'mica nueva', 'una regla econ\u00F3mica nueva'],
    ['before an accent', 'uma informa-', '\u00E7\u00E3o nova', 'uma informa\u00E7\u00E3o nova'],
    ['with ß', 'alle Stra\u00DF-', 'en hier', 'alle Stra\u00DFen hier'],
    ['in capitals', 'das SEMICON-', 'SERVAS neu', 'das SEMICONSERVAS neu'],
    ['a name of two', 'Land Baden-', 'W\u00FCrttemberg', 'Land Baden-W\u00FCrttemberg'],
    ['an abbreviation', 'die neue Kfz-', 'Versicherung', 'die neue Kfz-Versicherung'],
    ['a number in a name', 'wegen COVID-', '19 zu Hause', 'wegen COVID-19 zu Hause'],
    ['years', 'im Zeitraum 2020-', '2021 stieg', 'im Zeitraum 2020-2021 stieg'],
    ['one that is left open', 'die Ein-', 'und Ausgabe', 'die Ein- und Ausgabe'],
    ['a name with et', 'dans le Loir-', 'et-Cher ici', 'dans le Loir-et-Cher ici'],
    ['three words in one', "aussi c'est-\u00E0-", 'dire ici', "aussi c'est-\u00E0-dire ici"],
    ['after an article', "la sede dell'-", 'Ufficio qui', "la sede dell'Ufficio qui"],
    ['a gerund', 'custos, destacando-', 'se o ouro', 'custos, destacando-se o ouro'],
    ['a hyphen that breaks no line', 'les aides\u2011', 'soignants', 'les aides-soignants'],
    ['a dash', 'noch etwas -', 'aber nein', 'noch etwas - aber nein'],
  ])('%s', (_, first, second, whole) => {
    expect(paragraph(first, second)).toBe(`paragraph: ${whole}`);
  });

  test('goes on in a line that begins further in, though there is room at the end', () => {
    const letters = [
      ...line('Mesures pour accorder la mili-', 200),
      ...line('taires en Afrique. Et tous les autres mots', 214, 30),
    ];
    expect(texts(page(letters))).toEqual([
      'paragraph: Mesures pour accorder la militaires en Afrique. Et tous les autres mots',
    ]);
  });

  test('the file knows its words', () => {
    expect(paragraph('le porte-parole et le porte-', 'parole')).toBe(
      'paragraph: le porte-parole et le porte-parole',
    );
    expect(paragraph('considera bem e considera-', 'se')).toBe(
      'paragraph: considera bem e considera-se',
    );
    // This one is only the first half of a word.
    expect(paragraph('uma nova clas-', 'se')).toBe('paragraph: uma nova classe');
  });
});

describe('signs that a file names otherwise than they look', () => {
  test('a soft hyphen that is drawn is a hyphen, and one without width is nothing', () => {
    expect(paragraph('die neue Verord\u00AD', 'nung gilt')).toBe(
      'paragraph: die neue Verordnung gilt',
    );
    expect(textOf(readPage(lettersFrom('Verord\u00AD')))).toBe('Verord-');
    const unseen = lettersFrom('Ver\u00ADord').map((letter) =>
      letter.text === '\u00AD' ? { ...letter, right: letter.left } : letter,
    );
    expect(textOf(readPage(unseen))).not.toContain('-');
  });

  test('a sign without a name that is far wider than high is the room of a tab', () => {
    const wide = lettersFrom('69\uFFFD10').map((letter) =>
      letter.text === '\uFFFD'
        ? { ...letter, right: letter.left + 5, top: letter.bottom - 2 }
        : letter,
    );
    expect(textOf(readPage(wide))).toBe('69 10');
    expect(textOf(readPage(lettersFrom('69\uFFFD10')))).toBe('69\uFFFD10');
  });

  test('a space that takes no room, with the next letter over it, parts no word', () => {
    const over = [
      ...lettersFrom({ seen: 'gleich', left: 50 }),
      ...lettersFrom({ seen: ' ', left: 80 }).map((own) => ({ ...own, isFirst: false })),
      ...lettersFrom({ seen: 'zeitiger Fall', left: 80 }).map((own) => ({
        ...own,
        isFirst: false,
      })),
    ];
    expect(textOf(readPage(over))).toBe('gleichzeitiger Fall');
  });

  test('an Arabic word that begins over the space after another is a word of its own', () => {
    const places = [
      { text: 'ة', left: 70, right: 73 },
      { text: ' ', left: 68.4, right: 70.1 },
      { text: 'ا', left: 68.4, right: 69.8 },
      { text: 'ل', left: 66.9, right: 68.4 },
      { text: 'د', left: 63.6, right: 66.9 },
    ];
    const letters = lettersFrom('ة الد').map((own, at) => ({ ...own, ...places[at] }));
    expect(textOf(readPage(letters))).toBe('ة الد');
  });

  test('letters that a file gives one width for all are parted by its spaces, not by their room', () => {
    // As programs write unseen text over letters that were turned into shapes.
    const [size, width] = [10, 3];
    const steps: Readonly<Record<string, number>> = { i: 2.5, t: 3.5, ' ': 2.8, w: 8, m: 8.5 };
    let left = 50;
    const letters = lettersFrom('wichtig sind immer').map((own) => {
      const letter = { ...own, size, left, right: left + width };
      left += steps[own.text] ?? 5.6;
      return letter;
    });
    expect(textOf(readPage(letters))).toBe('wichtig sind immer');
    // A space of the engine, as wide as a letter by chance.
    const [n] = letters.filter(({ text }) => text === 'n');
    const at = letters.findIndex((own) => own === n) + 1;
    const room = { left: letters[at - 1]?.right ?? 0, right: letters[at]?.left ?? 0 };
    const more = [
      ...letters.slice(0, at),
      ...lettersFrom(' ').map((own) => ({ ...own, ...room, isFirst: false })),
      ...letters.slice(at),
    ];
    expect(textOf(readPage(more))).toBe('wichtig sind immer');
  });

  test('numbers and typed print, whose letters have one width in truth, keep their spaces', () => {
    // The spaces are narrower than a letter, and fill the room to the last bit.
    const typed = (text: string) => {
      let left = 50;
      const letters = lettersFrom(text).map((own) => {
        const width = own.text === ' ' ? 4 : 5;
        const letter = { ...own, left, right: left + width };
        left += width;
        return letter;
      });
      return textOf(readPage(letters));
    };
    for (const text of ['2010 2011 2012', 'Key = 2b 7e 15 16 28 ae', 'Round Key'])
      expect(typed(text)).toBe(text);
  });

  test.each([
    ['Latin', 'decided by a maj|ority of the judges', 'decided by a majority of the judges'],
    ['Arabic', mirrored('الطريقة التي سيتسي|تخدم بها هنا'), 'الطريقة التي سيتسيتخدم بها هنا'],
  ])(
    'a written space with far less room than the others of its line parts no word: %s',
    (...of) => {
      const [, seen, text] = of;
      let left = 50;
      // "|" is a space of the file, of which the page shows a little, as beside a letter set apart.
      const letters = lettersFrom(seen.replace('|', ' ')).map((own, at) => {
        const room = seen[at] === '|' ? 0.7 : own.text === ' ' ? 3 : 5;
        const letter = { ...own, left, right: left + (own.text === ' ' ? 3 : 5) };
        left += room;
        return letter;
      });
      expect(textOf(readPage(letters))).toBe(text);
    },
  );

  test('a narrow space parts words that are only set a little closer, and signs', () => {
    const read = (seen: string, narrow: number) => {
      let left = 50;
      const letters = lettersFrom(seen.replace('|', ' ')).map((own, at) => {
        const letter = { ...own, left, right: left + (own.text === ' ' ? 3 : 5) };
        left += seen[at] === '|' ? narrow : own.text === ' ' ? 3 : 5;
        return letter;
      });
      return textOf(readPage(letters));
    };
    expect(read('it shall be|fixed by the Court', 0.9)).toBe('it shall be fixed by the Court');
    expect(read('see the notes 67,|68 of this', 0.6)).toBe('see the notes 67, 68 of this');
    // Letters that stand alone are words, as in the name of a resolution of the World Health Assembly.
    const seen = ['٣١ع ', 'ص', '|', 'ج', ' رارقلا يف ةداملا هذهل'].join('');
    expect(read(seen, 0.6)).toBe('لهذه المادة في القرار ج ص ع٣١');
  });

  test('a consonant is no word, so half the usual room parts it from none', () => {
    const read = (seen: string, narrow: number) => {
      let left = 50;
      const letters = lettersFrom(seen.replace('|', ' ')).map((own, at) => {
        const letter = { ...own, left, right: left + (own.text === ' ' ? 3 : 5) };
        left += seen[at] === '|' ? narrow : own.text === ' ' ? 3 : 5;
        return letter;
      });
      return textOf(readPage(letters));
    };
    // The Charter of the United Nations, page 24.
    expect(read('frame rules for carrying ou|t', 1)).toBe('frame rules for carrying out');
    expect(read('frame rules for carrying ou|t', 2.6)).toBe('frame rules for carrying ou t');
    // Vowels are words in our languages, and so are capitals and numbers in names.
    expect(read('uno de los siete u|ocho dias', 1)).toBe('uno de los siete u ocho dias');
    expect(read('see the rules of part|B here', 1)).toBe('see the rules of part B here');
    expect(read('see the rules of part|2 here', 1)).toBe('see the rules of part 2 here');
  });

  test('where all spaces of a line have little room, they part its words', () => {
    let left = 50;
    const letters = lettersFrom('Court may provide for one').map((own) => {
      const letter = { ...own, left, right: left + (own.text === ' ' ? 3 : 5) };
      left += own.text === ' ' ? 0.8 : 5;
      return letter;
    });
    expect(textOf(readPage(letters))).toBe('Court may provide for one');
  });

  test('a space of the file parts two words that stand near each other', () => {
    // Half a point further apart than the letters are.
    const near = [
      ...lettersFrom({ seen: 'resultado', left: 50 }),
      ...lettersFrom({ seen: ' ', left: 95 }).map((own) => ({ ...own, right: 96, isFirst: false })),
      ...lettersFrom({ seen: 'pode', left: 96 }).map((own) => ({ ...own, isFirst: false })),
    ];
    expect(textOf(readPage(near))).toBe('resultado pode');
  });
});
