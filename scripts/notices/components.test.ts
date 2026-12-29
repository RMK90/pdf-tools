import { expect, test } from 'vitest';
import {
  findComponentViolations,
  parseComponents,
  parseCreditLines,
  type Component,
} from './components.ts';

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

## Contents of the Tesseract binary

| Part | Licence | Notices | Evidence |
| --- | --- | --- | --- |
| Reader | \`MIT\`, chosen over another | \`docs/notices/c.txt\` | Header |

## Next section

| Part | Licence | Notices | Evidence |
| --- | --- | --- | --- |
| Not shipped | \`MIT\` | \`c.txt\` | |
`;

const policy = {
  allowed: ['AGPL-3.0-or-later', 'MIT'],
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

test('reads the components of both binaries, and only those', () => {
  expect(parseComponents(register)).toEqual([
    { binary: 'MuPDF', name: 'MuPDF', licence: 'AGPL-3.0-or-later', notices: ['LICENSE'] },
    {
      binary: 'MuPDF',
      name: 'Cipher',
      licence: 'LicenseRef-Cipher',
      notices: ['docs/notices/a.txt', 'docs/notices/b.txt'],
    },
    { binary: 'Tesseract', name: 'Reader', licence: 'MIT', notices: ['docs/notices/c.txt'] },
  ]);
});

test('refuses a component without a notice file', () => {
  const broken = register.replace('| `LICENSE` |', '| none |');
  expect(() => parseComponents(broken)).toThrow(/MuPDF/);
});

test('refuses a register without one of the tables', () => {
  expect(() => parseComponents('# Register')).toThrow(/Contents of the MuPDF binary/);
  const [one = ''] = register.split('## Contents of the Tesseract');
  expect(() => parseComponents(one)).toThrow(/Contents of the Tesseract binary/);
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
  const other: Component[] = [
    { binary: 'MuPDF', name: 'Other', licence: 'LicenseRef-Cipher', notices: ['a'] },
  ];
  const changed: Component[] = [
    { binary: 'MuPDF', name: 'Cipher', licence: 'SSPL-1.0', notices: ['a'] },
  ];
  expect(findComponentViolations(other, policy)).toEqual(other);
  expect(findComponentViolations(changed, policy)).toEqual(changed);
});
