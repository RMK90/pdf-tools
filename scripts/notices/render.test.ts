import { expect, test } from 'vitest';
import { renderNotices } from './render.ts';

const notices = renderNotices({
  creditLines: ['Credit one.', 'Credit two.'],
  components: [
    { binary: 'MuPDF', name: 'Font code', licence: 'FTL', texts: ['Font terms'] },
    { binary: 'Tesseract', name: 'Two parts', licence: 'MIT', texts: ['Part one', 'Part two'] },
  ],
  packages: [
    { name: 'b', version: '1.0.0', licence: 'MIT', texts: ['MIT, copyright B'] },
    { name: 'a', version: '2.0.0', licence: 'MIT', texts: ['Shared text\r\n'] },
    { name: 'c', version: '3.0.0', licence: 'MIT', texts: ['Shared text\n'] },
    { name: 'd', version: '4.0.0', licence: 'ISC', texts: [] },
  ],
});

test('credit lines come first, unchanged', () => {
  expect(notices.indexOf('Credit one.')).toBeGreaterThan(0);
  expect(notices.indexOf('Credit two.')).toBeLessThan(notices.indexOf('Font code'));
});

test('every component is named with its licence and all of its texts', () => {
  expect(notices).toMatch(/Font code \(FTL\)[\s\S]*Font terms/);
  expect(notices).toMatch(/Two parts \(MIT\)[\s\S]*Part one[\s\S]*Part two/);
});

test('each part stands under its own binary', () => {
  const [first = '', second = ''] = notices.split('PART 2');
  expect(first).toContain('Font code');
  expect(second).toMatch(/Tesseract[\s\S]*Two parts[\s\S]*PART 3: Packages/);
});

test('packages with the same text share one copy', () => {
  expect(notices.match(/Shared text/g)).toHaveLength(1);
  expect(notices).toMatch(/a 2\.0\.0 \(MIT\)\nc 3\.0\.0 \(MIT\)\n\nShared text/);
});

test('a package without a licence file is still named', () => {
  expect(notices).toMatch(/d 4\.0\.0 \(ISC\)\n\nThe package contains no licence file/);
});

test('the order of the input does not matter', () => {
  expect(notices.indexOf('a 2.0.0')).toBeLessThan(notices.indexOf('b 1.0.0'));
});
