import { describe, expect, test } from 'vitest';
import { formatBytes } from './format.ts';
import { checkIntake, moveItem } from './intake.ts';

const file = (name: string, type: string, size = 10) => ({ name, type, size });
const rules = { accepts: ['application/pdf'], usedBytes: 0, maxBytes: 100 } as const;
const names = (files: readonly { name: string }[]) => files.map(({ name }) => name);

describe('checkIntake', () => {
  test('goes by the type, and by the extension where the system gives no useful type', () => {
    const { accepted, wrongType } = checkIntake(
      [
        file('a.pdf', 'application/pdf'),
        file('b.PDF', ''),
        file('c.pdf', 'application/octet-stream'),
        file('d.png', 'image/png'),
        file('e.docx', ''),
      ],
      rules,
    );
    expect(names(accepted)).toEqual(['a.pdf', 'b.PDF', 'c.pdf']);
    expect(wrongType).toBe(2);
  });

  test('understands a group of types', () => {
    const images = { ...rules, accepts: ['image/*'] } as const;
    const chosen = [file('a.webp', 'image/webp'), file('b.pdf', 'application/pdf')];
    expect(names(checkIntake(chosen, images).accepted)).toEqual(['a.webp']);
    // Windows does not know the photographs of some phones.
    expect(names(checkIntake([file('b.HEIC', '')], images).accepted)).toEqual(['b.HEIC']);
  });

  test('refuses everything when the total is above the limit', () => {
    const chosen = [file('a.pdf', 'application/pdf', 60), file('b.pdf', 'application/pdf', 30)];
    expect(checkIntake(chosen, rules)).toMatchObject({ isTooLarge: false });
    expect(checkIntake(chosen, { ...rules, usedBytes: 11 })).toEqual({
      accepted: [],
      wrongType: 0,
      isTooLarge: true,
    });
  });

  test('files of the wrong type do not count towards the limit', () => {
    const chosen = [file('a.pdf', 'application/pdf'), file('b.png', 'image/png', 1000)];
    expect(checkIntake(chosen, rules)).toMatchObject({ wrongType: 1, isTooLarge: false });
  });
});

test('moveItem puts an item at its new position', () => {
  expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
  expect(moveItem(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
});

describe('formatBytes', () => {
  test.each([
    [0, '0 bytes'],
    [1, '1 byte'],
    [999, '999 bytes'],
    [1000, '1 KB'],
    [61_000, '61 KB'],
    [1_250_000, '1.3 MB'],
    [500_000_000, '500 MB'],
  ])('%i bytes', (bytes, expected) => {
    expect(formatBytes('en', bytes)).toBe(expected);
  });

  test('uses the words of the language with Western digits', () => {
    expect(formatBytes('ar', 1_250_000)).toMatch(/1\.3/);
    expect(formatBytes('ar', 1_250_000)).not.toMatch(/MB/);
  });
});
