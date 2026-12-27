import { expect, test } from 'vitest';
import { asksForExact, matches, matchesExact, searchable, searchableExact } from './search.ts';

const tool = (...texts: string[]) => searchable(texts);

test.each([
  ['capitals and accents', 'Résumé MERGE', 'resume merge'],
  ['Spanish accents', 'Eliminar páginas, contraseña', 'eliminar paginas contrasena'],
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

test.each(['5 mb', '5mb', '٥ ميجا', '480', 'png', 'JPEG', 'to webp'])(
  '"%s" asks for an exact need',
  (query) => {
    expect(asksForExact(query)).toBe(true);
  },
);

test.each(['', 'merge', 'compress', 'ضغط', 'pn'])('"%s" does not', (query) => {
  expect(asksForExact(query)).toBe(false);
});

test('an exact need is found only by its own number, and by words of its tool', () => {
  const five = searchableExact(['Compress PDF to 5MB', '5 ميجابايت', 'reduce smaller']);
  const fifty = searchableExact(['Compress PDF to 50KB', '500KB', 'reduce smaller']);
  for (const query of ['5 mb', '5mb', '٥ ميجا', 'reduce to 5 mb', 'compress 5'])
    expect(matchesExact(five, query), query).toBe(true);
  for (const query of ['5', '5 kb', '5 mb']) expect(matchesExact(fifty, query), query).toBe(false);
  expect(matchesExact(five, 'merge 5 mb')).toBe(false);
});

test('width and height are found however they are joined', () => {
  const text = searchableExact(['Resize an image to 480 x 640 pixels']);
  for (const query of ['480x640', '480×640', '480*640', '480 640', '640 480'])
    expect(matchesExact(text, query), query).toBe(true);
  expect(matchesExact(text, '480x64')).toBe(false);
});
