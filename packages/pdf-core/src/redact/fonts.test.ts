import { expect, test } from 'vitest';
import { shorterMap } from './fonts.ts';

const cut = (map: string, codes: readonly number[], bytes: 1 | 2 = 2) =>
  [...shorterMap(Buffer.from(map), new Set(codes), bytes).matchAll(/^<(\w+)> <(\w+)>$/gm)].map(
    ([, code, letter]) => `${code ?? ''}=${letter ?? ''}`,
  );

test('keeps the letters that are still shown, however the table lists them', () => {
  expect(cut('2 beginbfchar <0001> <0041> <0002> <00420043> endbfchar', [2])).toEqual([
    '0002=00420043',
  ]);
  expect(cut('1 beginbfrange <0010> <0020> <0061> endbfrange', [0x12, 0x30])).toEqual([
    '0012=0063',
  ]);
  const list = '2 beginbfrange <01> <02> [<0041> <0042>] <03> <04> <0043> endbfrange';
  expect(cut(list, [2, 4], 1)).toEqual(['02=0042', '04=0044']);
});

test('a longer table is written in parts of a hundred', () => {
  const map = '1 beginbfrange <0000> <00FF> <0400> endbfrange';
  const codes = Array.from({ length: 150 }, (_, at) => at);
  const written = shorterMap(Buffer.from(map), new Set(codes), 2);
  expect(written.match(/\d+ beginbfchar/g)).toEqual(['100 beginbfchar', '50 beginbfchar']);
});
