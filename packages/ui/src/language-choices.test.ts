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

test('two languages that draw the same words are offered once', () => {
  const labels: Record<string, string> = {
    'words-es': 'Página 1 de 9',
    'words-pt': 'Página 1 de 9',
    'words-en': 'Page 1 of 9',
  };
  const others = (own: 'en' | 'pt') =>
    inOwnLanguage(Object.keys(labels), own, (choice) => labels[choice]).others;
  expect(others('pt')).toEqual([]);
  expect(others('en')).toEqual(['words-es']);
});
