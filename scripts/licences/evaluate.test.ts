import { describe, expect, test } from 'vitest';
import { findViolations, parsePolicy } from './evaluate.ts';

const base = { allowed: ['MIT'], allowedExceptions: [], overrides: [], components: [] };
const override = {
  package: 'odd',
  version: '1.0.0',
  licence: 'Odd-1.0',
  justification: 'Read upstream LICENSE: MIT text under another name.',
};

describe('findViolations', () => {
  test('allowed licences give no violations', () => {
    expect(findViolations({ MIT: [{ name: 'a', versions: ['1.0.0'] }] }, base)).toEqual([]);
  });

  test('reports package, version and licence for every bad version', () => {
    expect(
      findViolations(
        {
          MIT: [{ name: 'a', versions: ['1.0.0'] }],
          'SSPL-1.0': [{ name: 'b', versions: ['1.0.0', '2.0.0'] }],
          Unknown: [{ name: 'c', versions: ['3.0.0'] }],
        },
        base,
      ),
    ).toEqual([
      { name: 'b', version: '1.0.0', licence: 'SSPL-1.0' },
      { name: 'b', version: '2.0.0', licence: 'SSPL-1.0' },
      { name: 'c', version: '3.0.0', licence: 'Unknown' },
    ]);
  });

  test('an override covers only its exact package, version and licence', () => {
    const policy = { ...base, overrides: [override] };
    const report = (name: string, version: string, licence: string) =>
      findViolations({ [licence]: [{ name, versions: [version] }] }, policy);

    expect(report('odd', '1.0.0', 'Odd-1.0')).toEqual([]);
    expect(report('other', '1.0.0', 'Odd-1.0')).toHaveLength(1);
    expect(report('odd', '1.0.1', 'Odd-1.0')).toHaveLength(1);
    expect(report('odd', '1.0.0', 'SSPL-1.0')).toHaveLength(1);
  });
});

describe('parsePolicy', () => {
  test('accepts a valid policy', () => {
    expect(parsePolicy({ ...base, overrides: [override] }).overrides).toEqual([override]);
  });

  test.each([
    ['blank', { ...override, justification: '  ' }],
    ['missing', { package: 'odd', version: '1.0.0', licence: 'Odd-1.0' }],
  ])('rejects an override with a %s justification', (_name, bad) => {
    expect(() => parsePolicy({ ...base, overrides: [bad] })).toThrow(/justification/);
  });

  test('rejects a policy without an allow-list', () => {
    expect(() => parsePolicy({ allowedExceptions: [], overrides: [] })).toThrow(/allowed/);
  });
});
