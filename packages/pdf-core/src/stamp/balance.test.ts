import { expect, test } from 'vitest';
import { drawingStates } from './balance.ts';

const states = (content: string) => drawingStates(new TextEncoder().encode(content));

test.each([
  ['', 0, 0],
  ['q 1 0 0 1 0 0 cm Q', 0, 0],
  // Left open: whatever is drawn next would be drawn with this state.
  ['q 0.5 0 0 0.5 0 0 cm q', 0, 2],
  // Closed without being opened.
  ['Q Q q', 2, 1],
  // Only operators count.
  ['BT (q q \\) Q) Tj <7171> Tj /q gs ET', 0, 0],
  ['BT ((nested q) q) Tj ET q', 0, 1],
  ['% q q q\nq', 0, 1],
  ['/P << /q (Q) /MCID 0 >> BDC EMC', 0, 0],
  ['[(q) -20 (Q)] TJ', 0, 0],
  ['BI /W 1 /H 1 /BPC 8 /CS /G ID q Q EI q', 0, 1],
  ['BI /W 2 /H 1 /BPC 8 /CS /G ID xEIq EI Q', 1, 0],
  ['qq Qq q1', 0, 0],
])('%s', (content, surplus, open) => {
  const found = states(content);
  expect({ surplus: found.surplus.length, open: found.open }).toEqual({ surplus, open });
});

test('says where the state is restored without having been saved', () => {
  expect(states('q Q Q 0 g Q').surplus).toEqual([4, 10]);
});
