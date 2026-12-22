import { expect, test } from 'vitest';
import { targetBytes } from './compress-plan.ts';

test('a target counts kilobytes and megabytes in thousands, as the interface shows sizes', () => {
  expect(targetBytes({ target: 200, unit: 'kb' })).toBe(200_000);
  expect(targetBytes({ target: 2, unit: 'mb' })).toBe(2_000_000);
});

test('a target without a known unit is refused', () => {
  expect(() => targetBytes({ target: 2, unit: 'gb' })).toThrow();
  expect(() => targetBytes({ target: '2', unit: 'mb' })).toThrow();
});
