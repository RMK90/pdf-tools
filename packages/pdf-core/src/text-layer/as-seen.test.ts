import { expect, test } from 'vitest';
import { asSeen } from './as-seen.ts';

/** Written with escapes where the order of Arabic letters on the screen would mislead. */
const seen = (line: string, direction: 'ltr' | 'rtl' = 'rtl') => asSeen(line.split(' '), direction);

test('the letters of an Arabic word stand from the left as they are seen', () => {
  // Alef, lam, beh becomes beh, lam, alef.
  expect(seen('\u0627\u0644\u0628')).toEqual(['\u0628\u0644\u0627']);
});

test('numbers and Latin words stay as they are', () => {
  expect(seen('يوم 15/01/2014 وزارها 3,482 Koha ٦٩')).toMatchObject({
    1: '15/01/2014',
    3: '3,482',
    4: 'Koha',
    5: '٦٩',
  });
});

test('what belongs to a line in Arabic stands on the left of a number', () => {
  expect(seen('عام 2014. ثم 12.5%')).toMatchObject({ 1: '.2014', 3: '%12.5' });
  // In a line of English the same dot stands on the right, and the letters turn round alone.
  expect(seen('in 2014. \u0627\u0628.', 'ltr')).toEqual(['in', '2014.', '\u0628\u0627.']);
});

test('a phone number after Arabic runs back group by group, as browsers show it', () => {
  expect(seen('بالرقم 555-0142')[1]).toBe('0142-555');
  expect(seen('Call 555-0142', 'ltr')[1]).toBe('555-0142');
});

test('brackets stand as they are seen', () => {
  expect(seen('(\u0627\u0628) (2014)')).toEqual(['(\u0628\u0627)', '(2014)']);
  expect(seen('«\u0627\u0628»')).toEqual(['«\u0628\u0627»']);
  // Both brackets go with the Latin text they are in.
  expect(seen('\u0627 Health (WHO) \u0628').slice(1, 3)).toEqual(['Health', '(WHO)']);
});

test('a mark stands before its letter, as turning the word round gives it', () => {
  expect(seen('\u0628\u064E\u0627')).toEqual(['\u0627\u064E\u0628']);
});

test('a word with both kinds of letters is turned piece by piece', () => {
  expect(seen('\u0648Koha')).toEqual(['Koha\u0648']);
  expect(seen('\u062C75/10')).toEqual(['75/10\u062C']);
});
