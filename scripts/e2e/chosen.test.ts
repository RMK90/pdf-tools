import { expect, test } from 'vitest';
import { chosenAs, isChosen, readChosen } from './chosen.ts';

test('what one side writes the other side reads', () => {
  for (const chosen of ['all', [], ['merge.spec.ts'], ['a.spec.ts', 'b.spec.ts']] as const)
    expect(readChosen(chosenAs(chosen))).toEqual(chosen);
});

test.each([undefined, '', 'all'])('a value that says nothing means everything: %s', (value) => {
  expect(isChosen(readChosen(value), 'merge.spec.ts', 'anything')).toBe(true);
});

test('a chosen file runs whole, and of the others what no run leaves out', () => {
  const chosen = readChosen('merge.spec.ts');
  expect(isChosen(chosen, 'merge.spec.ts', 'shows a hint')).toBe(true);
  expect(isChosen(chosen, 'split.spec.ts', 'shows a hint')).toBe(false);
  expect(isChosen(chosen, 'split.spec.ts', 'sends nothing @cross')).toBe(true);
  expect(isChosen(readChosen('none'), 'split.spec.ts', 'shows a hint')).toBe(false);
});
