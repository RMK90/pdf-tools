import { placedWords, readPage, textOfPage, type WordsOfPage } from '@pdf-tools/pdf-core';
import { describe, expect, test } from 'vitest';
import { boxesOf, countIn, findIn, foldQuery, foldText } from './search.ts';

const found = (text: string, query: string) =>
  findIn(text, query).map(([from, to]) => text.slice(from, to));

describe('words are found however they are written', () => {
  test.each([
    ['The Annual report', 'annual', ['Annual']],
    ['Résumé and resume', 'resume', ['Résumé', 'resume']],
    // Over the end of a line, a cell and a number with groups.
    ['one two\nthree\tfour', 'two three four', ['two\nthree\tfour']],
    ['4\u00A0968 pages', '4 968', ['4\u00A0968']],
    // Without vowel signs and with any Alef, as people type.
    ['كَتَبَ مُحَمَّدٌ الرِّسَالَةَ', 'محمد', ['مُحَمَّدٌ']],
    ['إلغاء الطلب', 'الغاء', ['إلغاء']],
    ['الصفحة ١٢٣', '123', ['١٢٣']],
    ['page 123', '١٢٣', ['123']],
    ['the ﬁrst', 'first', ['ﬁrst']],
    ['aaaa', 'aa', ['aa', 'aa']],
    ['nothing here', 'some', []],
    ['nothing here', '  ', []],
  ])('%j, looking for %j', (text, query, wanted) => {
    expect(found(text, query)).toEqual(wanted);
    expect(countIn(foldText(text), foldQuery(query))).toBe(wanted.length);
  });

  test('a letter with its signs is found as a whole', () => {
    expect(found('مُحَمَّدٌ', 'مح')).toEqual(['مُحَ']);
  });
});

describe('where it is on the page', () => {
  /** Letters of one size, ten points wide each. */
  const letters = (text: string, y: number, left = 0) =>
    Array.from(text, (letter, at) => ({
      ...{ text: letter, left: left + at * 10, right: left + at * 10 + 10 },
      ...{ top: y - 8, bottom: y + 2, baseline: y, size: 10, turn: 0, isFirst: at === 0 },
    }));
  const boxes = (page: WordsOfPage, query: string) =>
    findIn(textOfPage(page), query).map((range) => boxesOf(placedWords(page), range));

  test('one box for each line, over the words and what is between them', () => {
    const page = readPage([...letters('one two', 100), ...letters('three', 120)]);
    expect(textOfPage(page)).toBe('one two\nthree');
    expect(boxes(page, 'two')).toEqual([[[40, 92, 70, 102]]]);
    expect(boxes(page, 'one two three')).toEqual([
      [
        [0, 92, 70, 102],
        [0, 112, 50, 122],
      ],
    ]);
  });

  test('a part of a word is a part of its box, from the right in Arabic', () => {
    const page = readPage(letters('report', 100));
    expect(boxes(page, 'port')).toEqual([[[20, 92, 60, 102]]]);
    const arabic = readPage(letters(Array.from('مرحبا').reverse().join(''), 100));
    expect(textOfPage(arabic)).toBe('مرحبا');
    expect(boxes(arabic, 'مر')).toEqual([[[30, 92, 50, 102]]]);
  });
});
