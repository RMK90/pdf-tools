import { describe, expect, test } from 'vitest';
import { Steps } from '../../../../fixtures/steps.ts';
import { readTable, writeTable } from './table.ts';

const table = (text: string, size: 1 | 2 = 2) => {
  const found = readTable(new TextEncoder().encode(text), size);
  return found && Object.fromEntries(found);
};

describe('the table from numbers to letters', () => {
  test('is read in every form that the standard has', () => {
    expect(
      table(`2 beginbfchar <0001> <0644> <0002> <06440627> endbfchar
        2 beginbfrange <0010> <0012> <0627> <0020> <0021> [<0041> <D83DDE00>] endbfrange`),
    ).toEqual({ 1: 'ل', 2: 'لا', 16: 'ا', 17: 'ب', 18: '\u0629', 32: 'A', 33: '😀' });
  });

  test('the numbers of a simple font are one byte, however they are written', () => {
    expect(table('<0041> <0644> <42> <0645> endbfchar', 1)).toEqual({ 65: 'ل', 66: 'م' });
  });

  test('what is written can be read again', () => {
    const letters = new Map(Array.from({ length: 250 }, (_, at) => [at, at % 2 ? 'لا' : '😀']));
    expect(readTable(writeTable(letters, 1), 1)).toEqual(letters);
    expect(readTable(writeTable(letters, 2), 2)).toEqual(letters);
  });

  test('one that builds on another is left alone', () => {
    expect(table('/Other usecmap <0001> <0644> endbfchar')).toBeUndefined();
  });

  test('broken ones give what can be read, and end', () => {
    expect(table('<0001> <0644> <0002> endbfchar <0003>')).toEqual({ 1: 'ل' });
    expect(table('<0001> [<0644 endbfrange')).toEqual({});
    expect(table('')).toEqual({});
  });

  test('ranges without end, and a sign with a million letters, are given up', () => {
    const read = (text: string, most: number) =>
      new Steps(most).ofCalls(String, 'fromCharCode', () => table(text));
    // A step is a sign that gets its letters, or up to 8,192 bytes that are read. All signs would be 131 million.
    const wide = '<0000> <FFFFFFFF> <0000> endbfrange '.repeat(2000);
    expect(read(wide, 300_000)).toBeUndefined();
    expect(read(`<0001> <${'0644'.repeat(500_000)}> endbfchar`, 1000)).toBeUndefined();
  });
});
