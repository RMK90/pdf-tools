import { expect, test } from 'vitest';
import { findComponentViolations, parseComponents, parseCreditLines } from './components.ts';

const register = `# Register

## Credit lines

These must be shown:

> First line © 2026.

> Second line.

## Contents of the MuPDF binary

Text before the table.

| Part | Licence | Notices | Evidence |
| --- | --- | --- | --- |
| MuPDF | \`AGPL-3.0-or-later\` | \`LICENSE\` | Headers |
| Cipher | \`LicenseRef-Cipher\` | \`docs/notices/a.txt\`, \`docs/notices/b.txt\` | Header |

## Next section

| Part | Licence | Notices | Evidence |
| --- | --- | --- | --- |
| Not shipped | \`MIT\` | \`c.txt\` | |
`;

const policy = {
  allowed: ['AGPL-3.0-or-later'],
  allowedExceptions: [],
  overrides: [],
  components: [
    {
      component: 'Cipher',
      licence: 'LicenseRef-Cipher',
      evidence: 'docs/notices/a.txt',
      justification: 'Permissive text in the file header.',
    },
  ],
};

test('reads the components of the binary, and only those', () => {
  expect(parseComponents(register)).toEqual([
    { name: 'MuPDF', licence: 'AGPL-3.0-or-later', notices: ['LICENSE'] },
    {
      name: 'Cipher',
      licence: 'LicenseRef-Cipher',
      notices: ['docs/notices/a.txt', 'docs/notices/b.txt'],
    },
  ]);
});

test('refuses a component without a notice file', () => {
  const broken = register.replace('| `LICENSE` |', '| none |');
  expect(() => parseComponents(broken)).toThrow(/MuPDF/);
});

test('refuses a register without the table', () => {
  expect(() => parseComponents('# Register')).toThrow(/Contents of the MuPDF binary/);
});

test('reads the credit lines', () => {
  expect(parseCreditLines(register)).toEqual(['First line © 2026.', 'Second line.']);
});

test('a component needs an allowed licence or its own override', () => {
  const components = parseComponents(register);
  expect(findComponentViolations(components, policy)).toEqual([]);
  expect(findComponentViolations(components, { ...policy, components: [] })).toEqual([
    components[1],
  ]);
});

test('an override covers only its exact component and licence', () => {
  const other = [{ name: 'Other', licence: 'LicenseRef-Cipher', notices: ['a'] }];
  const changed = [{ name: 'Cipher', licence: 'SSPL-1.0', notices: ['a'] }];
  expect(findComponentViolations(other, policy)).toEqual(other);
  expect(findComponentViolations(changed, policy)).toEqual(changed);
});
