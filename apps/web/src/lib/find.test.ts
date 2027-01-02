import type { Locale } from '@pdf-tools/i18n';
import { describe, expect, test } from 'vitest';
import { find, isNear } from './find.ts';
import { searchEntries, siteLocales } from './site.ts';
import { sizeIn } from './size-in.ts';

/** What the search offers, as "tool", "tool/page" or "tool#size". */
const offered = (locale: Locale, query: string) =>
  find(searchEntries(locale), query).map(
    ({ entry: { tool, variant }, size }) =>
      `${tool}${variant === undefined ? '' : `/${variant}`}${size === undefined ? '' : `#${size.id}`}`,
  );

describe('a size in what was typed', () => {
  test.each([
    ['200 KB', '200kb'],
    ['compress to 200KB', '200kb'],
    ['make pdf smaller than 2 mb', '2mb'],
    ['٢٠٠ كيلوبايت', '200kb'],
    ['ضغط الى ۲۰۰ كيلو بايت', '200kb'],
    ['أصغر من ٢ ميجا', '2mb'],
    ['أقل من 5 ميغابايت', '5mb'],
    ['٥٠٠ ك.ب', '500kb'],
    ['1,5 Mo', '1500kb'],
    ['1.5mb', '1500kb'],
    ['١٫٥ ميجابايت', '1500kb'],
    ['1000 kb', '1mb'],
    ['1.000 KB', '1mb'],
    ['1 000 Ko', '1mb'],
    ['200 kilo-octets', '200kb'],
    ['3 megas', '3mb'],
    ['unter 300 Kilobyte', '300kb'],
  ])('%s', (typed, id) => {
    expect(sizeIn(typed)?.id).toBe(id);
  });

  test.each([
    '480x640',
    '35 x 45 mm',
    'page 2',
    '2 pages',
    '5 minutes',
    '0 kb',
    '900 mb',
    'mb',
    '2 more',
  ])('%s has none', (typed) => {
    expect(sizeIn(typed)).toBeUndefined();
  });
});

/** What a person means, in the language of the page. Each leads to the page for 200 KB or 2 MB first. */
const sizes: Readonly<Record<Locale, readonly (readonly [string, string])[]>> = {
  en: [
    ['compress to 200 KB', 'compress-to-size/200kb'],
    ['make pdf smaller than 2 mb', 'compress-to-size/2mb'],
    ['photo under 200kb', 'resize-image/200kb'],
  ],
  ar: [
    ['ضغط إلى ٢٠٠ كيلوبايت', 'compress-to-size/200kb'],
    ['تصغير ملف pdf لأقل من ٢ ميجا', 'compress-to-size/2mb'],
    ['تصغير صورة إلى 200 كيلو بايت', 'resize-image/200kb'],
  ],
  es: [
    ['comprimir a 200 KB', 'compress-to-size/200kb'],
    ['hacer un pdf de menos de 2 mb', 'compress-to-size/2mb'],
    ['reducir foto a 200 kb', 'resize-image/200kb'],
  ],
  pt: [
    ['comprimir para 200 KB', 'compress-to-size/200kb'],
    ['deixar pdf com menos de 2 mb', 'compress-to-size/2mb'],
    ['reduzir imagem para 200kb', 'resize-image/200kb'],
  ],
  fr: [
    ['compresser à 200 Ko', 'compress-to-size/200kb'],
    ['réduire un pdf à moins de 2 Mo', 'compress-to-size/2mb'],
    ['image de 200 ko', 'resize-image/200kb'],
  ],
  de: [
    ['komprimieren auf 200 KB', 'compress-to-size/200kb'],
    ['pdf kleiner als 2 mb machen', 'compress-to-size/2mb'],
    ['Bild auf 200 KB verkleinern', 'resize-image/200kb'],
  ],
  it: [
    ['comprimere a 200 KB', 'compress-to-size/200kb'],
    ['ridurre pdf a meno di 2 mb', 'compress-to-size/2mb'],
    ['ridurre foto a 200 kb', 'resize-image/200kb'],
  ],
};

describe.each(siteLocales)('in %s', (locale) => {
  test.each(sizes[locale])('"%s" leads to %s', (query, first) => {
    expect(offered(locale, query)[0]).toBe(first);
  });

  test('a size without a page of its own goes to the tool with it', () => {
    expect(offered(locale, '350 kb').slice(0, 2)).toEqual([
      'compress-to-size#350kb',
      'resize-image#350kb',
    ]);
  });

  test('every tool is the first answer to its own name', () => {
    for (const { tool, variant, name } of searchEntries(locale))
      if (variant === undefined) expect(offered(locale, name)[0], name).toBe(tool);
  });

  test('a word that nobody has finds nothing', () => {
    expect(offered(locale, 'qqxzw')).toEqual([]);
    expect(offered(locale, '  ')).toEqual([]);
  });
});

test('whole sentences are understood, and a slip of the finger', () => {
  expect(offered('en', 'how do I merge two pdfs')[0]).toBe('merge');
  expect(offered('en', 'remove the password from my pdf')[0]).toBe('unlock');
  expect(offered('en', 'turn pdf into word')[0]).toBe('pdf-to-word');
  expect(offered('en', 'i want to sign a document')[0]).toBe('sign');
  expect(offered('en', 'i need to compress')[0]).toMatch(/^compress/);
  expect(offered('en', 'scan')[0]).toBe('ocr');
  expect(offered('en', 'mergge')[0]).toBe('merge');
  expect(offered('ar', 'ازالة كلمة المرور')[0]).toBe('unlock');
  expect(offered('ar', 'دمج الملفات')[0]).toBe('merge');
  expect(offered('de', 'zwei pdf zusammenfügen')[0]).toBe('merge');
  expect(offered('en', '480x640')[0]).toBe('resize-image/480x640');
  expect(offered('en', 'png to jpg')[0]).toBe('convert-image/png-to-jpg');
});

test('near is one letter, and no more', () => {
  for (const other of ['mergee', 'mere', 'mrege', 'marge', 'merge'])
    expect(isNear('merge', other), other).toBe(true);
  for (const other of ['mar', 'verse', 'egrem']) expect(isNear('merge', other), other).toBe(false);
});
