import { expect, test } from 'vitest';
import { headingPieces } from './unbroken.ts';

test('a German compound with "PDF-" is a piece of its own, and the text stays the same', () => {
  const text = 'Kostenlose PDF-Tools ohne Hochladen, eine PDF-Datei';
  expect(headingPieces(text)).toEqual([
    { text: 'Kostenlose ', isWhole: false },
    { text: 'PDF-Tools', isWhole: true },
    { text: ' ohne Hochladen, eine ', isWhole: false },
    { text: 'PDF-Datei', isWhole: true },
  ]);
});

test('other headings are one piece', () => {
  expect(headingPieces('Free and private PDF tools')).toEqual([
    { text: 'Free and private PDF tools', isWhole: false },
  ]);
});
