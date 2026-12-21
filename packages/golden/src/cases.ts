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

/** Each has a file in packages/golden/golden, which Node and every browser must match. */
export const goldenCases: readonly GoldenCase[] = [
  ...fixtures
    .filter(({ error }) => error === undefined)
    .map(({ name }) => ({ name, operation: 'save' as const, inputs: inputs([name]) })),
  ...[
    ['plain', 'structure', 'forms'],
    ['geometry', 'images', 'scanned'],
    ['text-arabic', 'text-mixed'],
  ].map((names) => ({
    name: `merge-${names.join('-')}`,
    operation: 'merge' as const,
    inputs: inputs(names),
  })),
];
