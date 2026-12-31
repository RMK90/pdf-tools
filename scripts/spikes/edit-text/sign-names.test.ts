import { describe, expect, it } from 'vitest';
import {
  letterInList,
  letterOfMacNumber,
  letterOfSignName,
  STANDARD_NAMES,
  standardName,
} from './sign-names.ts';

describe('names of signs', () => {
  it('knows letters with accents, joined ones and Arabic ones', () => {
    expect(['eacute', 'Ntilde', 'germandbls', 'f_i', 'a', 'uni00FC'].map(letterOfSignName)).toEqual([
      'é',
      'Ñ',
      'ß',
      'fi',
      'a',
      'ü',
    ]);
    expect(letterOfSignName('uniFEE1')).toBe('م');
  });
  it('takes no number of a sign and no small capital for a letter', () => {
    expect(['g12', 'C0_1', 'a.sc', 'cid123'].map(letterOfSignName)).toEqual(
      Array.from({ length: 4 }, () => undefined),
    );
  });
  it('has the lists of the format', () => {
    expect(STANDARD_NAMES).toHaveLength(229);
    expect([STANDARD_NAMES[34], STANDARD_NAMES[66], STANDARD_NAMES[149], STANDARD_NAMES[228]]).toEqual(
      ['A', 'a', 'germandbls', 'zcaron'],
    );
    expect(letterInList('WinAnsiEncoding', 0xe9)).toBe('é');
    expect(letterInList('MacRomanEncoding', 0x8e)).toBe('é');
    expect(letterInList('StandardEncoding', 0xfb)).toBe('ß');
    expect([letterOfMacNumber(36), letterOfMacNumber(68), letterOfMacNumber(112)]).toEqual([
      'A',
      'a',
      'é',
    ]);
    expect([standardName(0x41), standardName(0xae)]).toEqual(['A', 'fi']);
  });
});
