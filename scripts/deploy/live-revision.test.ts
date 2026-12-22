import { describe, expect, test } from 'vitest';
import { revisionIn } from './live-revision.ts';

const sha = 'e624dc377a556c1dc7d1bf282f373c4f273fa3dd';

describe('revisionIn', () => {
  test('finds the commit of the source link', () => {
    const html = `<a href="https://github.com/RMK90/pdf-tools/tree/${sha}">Source</a>`;
    expect(revisionIn(html, 'https://github.com/RMK90/pdf-tools')).toBe(sha);
  });

  test('ignores links to other repositories and ids that are not a full commit', () => {
    const other = `<a href="https://github.com/someone/else/tree/${sha}">x</a>`;
    expect(() => revisionIn(other, 'https://github.com/RMK90/pdf-tools')).toThrow();
    const short = `<a href="https://github.com/RMK90/pdf-tools/tree/e624dc3">x</a>`;
    expect(() => revisionIn(short, 'https://github.com/RMK90/pdf-tools')).toThrow();
  });

  test('refuses a page that names two commits', () => {
    const two = `<a href="https://github.com/RMK90/pdf-tools/tree/${sha}"></a><a href="https://github.com/RMK90/pdf-tools/tree/${'a'.repeat(40)}"></a>`;
    expect(() => revisionIn(two, 'https://github.com/RMK90/pdf-tools')).toThrow();
  });
});
