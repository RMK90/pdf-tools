import { expect, test } from 'vitest';
import { matches, searchable } from './search.ts';

const tool = (...texts: string[]) => searchable(texts);

test.each([
  ['capitals and accents', 'Résumé MERGE', 'resume merge'],
  ['diacritics', 'دَمْج مَلفّات', 'دمج ملفات'],
  ['tatweel', 'دمــــج', 'دمج'],
  ['forms of alef', 'إضافة أرقام آخر ٱسم', 'اضافه ارقام اخر اسم'],
  ['alef maqsura and ya', 'على علي', 'علي علي'],
  ['ta marbuta and ha', 'كلمة كلمه', 'كلمه كلمه'],
  ['Arabic digits', '٢٠٠ كيلوبايت', '200 كيلوبايت'],
  ['kilobytes in one word or two', '200 كيلوبايت', '200 كيلو بايت'],
  ['megabytes in one word or two', '2 ميجابايت', '2 ميجا بايت'],
  ['megabytes in short', '2 ميجابايت', '2 ميجا'],
  ['spaces and signs', '  «دمج»,  PDF! ', 'دمج pdf'],
])('reads %s alike', (_name, first, second) => {
  expect(searchable([first])).toBe(searchable([second]));
});

test('finds a tool by any of its texts, word by word and in any order', () => {
  const text = tool('Compress to a set size', 'Fit a limit', '200 KB');
  for (const query of ['compress', 'COMP', 'compress to 200 kb', 'size set', '200kb', ''])
    expect(matches(text, query), query).toBe(true);
  for (const query of ['merge', 'compress merge', '300 kb'])
    expect(matches(text, query), query).toBe(false);
});

test('finds Arabic words with and without the article, and however they are typed', () => {
  const text = tool('ترتيب صفحات PDF', 'إضافة علامة مائية');
  for (const query of ['الصفحات', 'صَفحات', 'اضافه', 'علامه', 'والعلامة'])
    expect(matches(text, query), query).toBe(true);
  expect(matches(text, 'الدمج')).toBe(false);
});

test('finds a size in Arabic however its unit is typed, also while it is being typed', () => {
  const text = tool('ضغط ملف PDF إلى حجم محدد', '200 كيلوبايت', '1 ميجابايت');
  for (const query of [
    '200 كيلو',
    '200 كيلو ب',
    '٢٠٠ كيلو بايت',
    '1 ميجا',
    '1 ميجاب',
    'بالميجا',
    '1ميجا',
  ])
    expect(matches(text, query), query).toBe(true);
  expect(matches(text, '3 ميجا')).toBe(false);
});
