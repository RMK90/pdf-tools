import { expect, test } from 'vitest';
import {
  latin,
  namesIn,
  readOperators,
  stringBytes,
  withoutIdlePatterns,
  withoutLabels,
} from './content.ts';

const bytes = (text: string) => Uint8Array.from(text, (sign) => sign.charCodeAt(0));
const operators = (content: string) => {
  const found: string[] = [];
  readOperators(bytes(content), (operator, operands, start, end) => {
    found.push(`${operator}/${String(operands.length)}:${content.slice(start, end)}`);
  });
  return found;
};

test('finds the operators with what they work on', () => {
  expect(operators('q 1 0 0 1 5 -.5 cm\n% Q\n/F 12 Tf [(a (b) \\) q) -20 <41>]TJ T* Q')).toEqual([
    'q/0:q',
    'cm/6:1 0 0 1 5 -.5 cm',
    'Tf/2:/F 12 Tf',
    'TJ/5:[(a (b) \\) q) -20 <41>]TJ',
    'T*/0:T*',
    'Q/0:Q',
  ]);
});

test('a picture inside the content is one operator, whatever its data looks like', () => {
  const picture = 'BI /W 2 /H 2 ID \x01 EI \x02\x03 Q EI';
  expect(operators(`q ${picture} Q`)).toEqual(['q/0:q', `BI/4:${picture}`, 'Q/0:Q']);
});

test('content that breaks off does not run on for ever', () => {
  for (const content of ['(abc', '<41', '/', 'BI /W 2 ID abc', '[1 2', '\\'])
    expect(() => operators(content)).not.toThrow();
});

test('reads strings as the bytes they stand for', () => {
  const read = (text: string) => {
    const content = bytes(text);
    const kind = text.startsWith('<') ? 'hex' : 'string';
    return latin(Uint8Array.from(stringBytes(content, { kind, start: 0, end: text.length })));
  };
  expect(read('(a\\(b\\)\\101\\7x\\\nend)')).toBe('a(b)A\x07xend');
  expect(read('<41 4 2 5>')).toBe('ABP');
});

test('names with signs written as numbers are the same names', () => {
  expect(namesIn(bytes('/A#20B gs /Im1 Do'))).toEqual(new Set(['A B', 'Im1']));
});

test('takes out labels and nothing that only looks like one', () => {
  const clean = (content: string) => latin(withoutLabels(bytes(content))).replace(/\s+/g, ' ');
  expect(clean('/Span <</ActualText (a\\)b) /MCID 0>> BDC (/ActualText (x)) Tj EMC')).toBe(
    '/Span << /MCID 0>> BDC (/ActualText (x)) Tj EMC',
  );
  expect(clean('/Span <</Actual#54ext <FEFF0041>>> BDC')).toBe('/Span << >> BDC');
  expect(clean('/E gs')).toBe('/E gs');
});

test('a pattern that nothing is painted with is not chosen any more', () => {
  const clean = (content: string) => latin(withoutIdlePatterns(bytes(content)));
  expect(clean('/Pattern cs /P scn 1 w 0 0 9 9 re S')).toBe('/Pattern cs 0 g 1 w 0 0 9 9 re S');
  for (const used of [
    '/Pattern cs /P scn 0 0 9 9 re f',
    '/Pattern CS /P SCN 0 0 9 9 re S',
    'q /P scn q (a) Tj Q Q',
    '/P scn q 0 g Q f',
  ])
    expect(clean(used)).toBe(used);
  expect(clean('q /P scn Q f')).toBe('q 0 g Q f');
});
