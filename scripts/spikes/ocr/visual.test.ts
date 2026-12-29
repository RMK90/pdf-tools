import { describe, expect, it } from 'vitest';
import { inRows, readingOrder } from './visual.ts';

/** As the eye meets the signs from the left: what the recogniser of PaddleOCR gives. */
const seen = (text: string) => Array.from(text).reverse().join('');

describe('readingOrder', () => {
  it('turns Arabic letters round, but not numbers, dates and Latin words', () => {
    expect(readingOrder(`${seen('الماضي')} 2014 ${seen('في عام')}`)).toBe('في عام 2014 الماضي');
    expect(readingOrder(`15/06/2026 ${seen('يوم')}`)).toBe('يوم 15/06/2026');
    expect(readingOrder(`${seen('للمقيمين')} Green Card ${seen('بطاقة')}`)).toBe(
      'بطاقة Green Card للمقيمين',
    );
  });
  it('keeps the digits of Arabic script in order too', () => {
    expect(readingOrder(`${seen('من')} ٪٧٥ ${seen('تحقيق')}`)).toBe('تحقيق ٧٥٪ من');
  });
  it('puts a vowel mark behind its letter', () => {
    expect(readingOrder(seen('جنسياً'))).toBe('جنسياً');
  });
  it('leaves a line without Arabic alone', () => {
    expect(readingOrder('Sec. 101. Definitions')).toBe('Sec. 101. Definitions');
  });
});

describe('inRows', () => {
  const at = (x: number, y: number, text: string) => ({
    box: [x, y, x + 40, y + 10] as const,
    text,
  });
  it('reads boxes of one height as one row, in the direction of the page', () => {
    const boxes = [at(100, 21, 'b'), at(0, 0, 'title'), at(0, 20, 'a')];
    expect(inRows(boxes, 'ltr')).toBe('title\na b');
    expect(inRows(boxes, 'rtl')).toBe('title\nb a');
  });
});
