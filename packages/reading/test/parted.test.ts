import { describe, expect, test } from 'vitest';
import { readPage, textOf } from '../src/index.ts';
import { line, page, texts } from './pages.ts';
import { lettersFrom } from './seen.ts';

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

  test('room within a word is no space, where the file writes all others', () => {
    // The two letters after "di" stand a seventh of their size further off.
    const line = 'para a direta e a mesma coisa em tudo';
    const at = line.indexOf('direta') + 1;
    const spread = (seen: string) =>
      lettersFrom(seen).map((own, nth) =>
        nth > at ? { ...own, left: own.left + 1.5, right: own.right + 1.5 } : own,
      );
    expect(textOf(readPage(spread(line)))).toBe(line);
    // A file without spaces says nothing.
    const bare = spread(line).filter(({ text }) => text !== ' ');
    expect(textOf(readPage(bare))).toBe(line.replace('direta', 'di reta'));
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
