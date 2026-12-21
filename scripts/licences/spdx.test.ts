import { describe, expect, test } from 'vitest';
import { isLicenceAllowed } from './spdx.ts';

const policy = {
  allowed: ['MIT', 'Apache-2.0', 'BSD-3-Clause', 'GPL-2.0-or-later'],
  allowedExceptions: ['LLVM-exception'],
};

describe('isLicenceAllowed', () => {
  test.each([
    ['MIT', true],
    ['mit', true],
    ['SSPL-1.0', false],
    // OR needs one allowed branch
    ['MIT OR SSPL-1.0', true],
    ['SSPL-1.0 OR MIT', true],
    ['SSPL-1.0 OR BUSL-1.1', false],
    // AND needs every branch
    ['MIT AND Apache-2.0', true],
    ['MIT AND SSPL-1.0', false],
    // AND binds tighter than OR
    ['MIT OR SSPL-1.0 AND BUSL-1.1', true],
    ['SSPL-1.0 AND MIT OR BUSL-1.1', false],
    // parentheses
    ['(MIT OR SSPL-1.0) AND BUSL-1.1', false],
    ['(MIT OR SSPL-1.0) AND Apache-2.0', true],
    ['((MIT))', true],
    ['(MIT OR (SSPL-1.0 AND BUSL-1.1))', true],
    // WITH needs an allowed licence and an allowed exception
    ['Apache-2.0 WITH LLVM-exception', true],
    ['Apache-2.0 WITH Unknown-exception', false],
    ['SSPL-1.0 WITH LLVM-exception', false],
    ['Apache-2.0 WITH LLVM-exception AND MIT', true],
    // "+" means "or later"
    ['GPL-2.0+', true],
    ['GPL-2.0', false],
    ['GPL-2.0-only', false],
    ['MPL-1.1+', false],
  ])('%s -> %s', (expression, expected) => {
    expect(isLicenceAllowed(expression, policy)).toBe(expected);
  });

  test.each([
    '',
    'Unknown',
    'UNLICENSED',
    'SEE LICENSE IN LICENSE.md',
    'MIT OR',
    'AND MIT',
    '(MIT',
    'MIT)',
    'MIT Apache-2.0',
    'MIT WITH',
    'MIT/Apache-2.0',
  ])('unknown or malformed "%s" is not allowed', (expression) => {
    expect(isLicenceAllowed(expression, policy)).toBe(false);
  });
});
