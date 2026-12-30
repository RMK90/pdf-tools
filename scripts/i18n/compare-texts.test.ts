import { describe, expect, test } from 'vitest';
import { linesOf, textChanges, type Texts } from './compare-texts.ts';

const texts = (en: unknown, ar: unknown, es: unknown): Texts => ({
  merge: { en, ar, es },
});

describe('linesOf', () => {
  test('gives each text the way to it, and counts from one', () => {
    const page = { h1: 'Merge', faq: [{ question: 'Why?' }, { question: 'How?' }] };
    expect([...linesOf(page)]).toEqual([
      ['h1', 'Merge'],
      ['faq 1 question', 'Why?'],
      ['faq 2 question', 'How?'],
    ]);
  });

  test('shows a list of search words as one line', () => {
    expect([...linesOf({ keywords: ['join', 'combine'] })]).toEqual([
      ['keywords', 'join, combine'],
    ]);
  });

  test('leaves out what no visitor reads as text', () => {
    expect([...linesOf({ next: { tool: 'split' }, isLocal: true, h1: 'A' })]).toEqual([
      ['h1', 'A'],
    ]);
  });

  test('says of a function that it works the text out', () => {
    expect([...linesOf({ size: () => 'x' })]).toEqual([['size', '(worked out by the page)']]);
  });
});

describe('textChanges', () => {
  test('puts English beside Arabic, and the other languages after them', () => {
    const before = texts({ h1: 'Old', intro: 'Same' }, { h1: 'قديم' }, { h1: 'Viejo' });
    const after = texts({ h1: 'New', intro: 'Same' }, { h1: 'قديم' }, { h1: 'Nuevo' });
    const document = textChanges(before, after, { es: 'Español' });
    expect(document).toContain('| h1 | Old | New | قديم | (unchanged) |');
    expect(document).not.toContain('Same');
    expect(document.indexOf('## Español')).toBeGreaterThan(document.indexOf('| h1 | Old |'));
    expect(document).toContain('| h1 | Viejo | Nuevo |');
  });

  test('shows new and removed lines', () => {
    const document = textChanges(
      texts({ h1: 'Gone' }, {}, {}),
      texts({ intro: 'Added' }, {}, {}),
      {},
    );
    expect(document).toContain('| h1 | Gone | (removed) |  |  |');
    expect(document).toContain('| intro | (none) | Added |  |  |');
  });

  test('keeps a text with a bar, a line break or a tag inside its cell', () => {
    const document = textChanges(texts({ a: 'x' }, {}, {}), texts({ a: 'b|c\nd <e>' }, {}, {}), {});
    expect(document).toContain('| a | x | b\\|c<br>d &lt;e> |');
  });

  test('says so when nothing changed', () => {
    const same = texts({ h1: 'A' }, {}, {});
    expect(textChanges(same, same, { es: 'Español' })).toContain('No text changed.');
  });
});
