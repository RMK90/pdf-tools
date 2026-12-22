import type { MergeOptions } from '@pdf-tools/pdf-core';
import { fixture, fixtures } from '../../../fixtures/index.ts';
import type { Operation, SuiteInput } from './suite.ts';

export interface GoldenCase {
  readonly name: string;
  readonly operation: Operation;
  readonly inputs: () => SuiteInput[];
}

const inputs = (names: readonly string[]) => () =>
  names.map((name) => {
    const { make, password } = fixture(name);
    return { bytes: make(), password };
  });

const merge = (names: readonly string[], options?: MergeOptions): GoldenCase => ({
  name: ['merge', ...(options ? [options.outline] : []), ...names].join('-'),
  operation: { type: 'merge', ...(options ? { options } : {}) },
  inputs: inputs(names),
});

/** Each has a file in packages/golden/golden, which Node and every browser must match. */
export const goldenCases: readonly GoldenCase[] = [
  ...fixtures
    .filter(({ error }) => error === undefined)
    .map(({ name }) => ({ name, operation: { type: 'save' } as const, inputs: inputs([name]) })),
  ...[
    ['plain', 'structure', 'forms'],
    ['geometry', 'images', 'scanned'],
    ['text-arabic', 'text-mixed'],
    // Both use the same names for fields, destinations and fonts.
    ['collision-first', 'collision-second'],
    ['forms', 'forms'],
    ['encrypted-aes-256', 'structure'],
    // Opens without a password, so it is used as it is, whatever its limits.
    ['encrypted-owner-only', 'plain'],
  ].map((names) => merge(names)),
  merge(['structure', 'plain'], { outline: 'nest', titles: ['Structure', 'ملف بلا إشارات'] }),
  merge(['structure', 'plain'], { outline: 'none' }),
];
