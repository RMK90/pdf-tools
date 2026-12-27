import { expect, test } from 'vitest';
import { inOwnLanguage } from './language-choices.ts';

const format = ['number', 'of', 'words-en', 'words-ar', 'words-es'];

test('the language of the page comes first and English next, with the others apart', () => {
  expect(inOwnLanguage(format, 'es')).toEqual({
    shown: ['number', 'of', 'words-es', 'words-en'],
    others: ['words-ar'],
  });
  expect(inOwnLanguage(['en', 'ar', 'es'], 'ar')).toEqual({ shown: ['ar', 'en'], others: ['es'] });
});

test('English stands there once, and two languages leave nothing over', () => {
  expect(inOwnLanguage(format, 'en').shown).toEqual(['number', 'of', 'words-en']);
  expect(inOwnLanguage(['en', 'ar'], 'ar').others).toEqual([]);
});
