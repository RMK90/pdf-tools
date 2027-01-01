import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { mixedLines } from '../../../../fixtures/mixed-lines.ts';
import { seenLines } from '../../../../fixtures/seen-lines.ts';
import { levelsOf } from './bidi.ts';
import { fontFiles } from './font-files.ts';
import { loadFonts } from './fonts.ts';
import { shapeText } from './shape.ts';

const fonts = loadFonts(() => ({
  arabic: readFileSync(fontFiles.arabic),
  latin: readFileSync(fontFiles.latin),
}));
const style = { size: 20, direction: 'rtl', align: 'start' } as const;

/** From the left to the right, as Chromium, Firefox and WebKit show them ("e2e/mixed-lines.spec.ts"). */
describe('the order of a line', () => {
  test.each([
    // After an Arabic letter a dash parts a number, and it is read from the right, as the letters are.
    ['قبل 2026-17 بعد', 'دعب 17-2026 لبق'],
    ['2026-17 بعد', 'دعب 2026-17'],
    ['قبل 12/05/2026 بعد', 'دعب 12/05/2026 لبق'],
    ['قبل +962 6 123 بعد', 'دعب 123 6 962+ لبق'],
    ['قبل 10% بعد', 'دعب %10 لبق'],
    ['10% بعد', 'دعب 10%'],
    ['قبل A-4 بعد', 'دعب A-4 لبق'],
    ['قبل 10–12 بعد', 'دعب 12–10 لبق'],
    ['الملف Chrome (12)', 'Chrome (12) فلملا'],
  ])('%s', (text, seen) => {
    expect(seenLines(shapeText(fonts, text, style))).toEqual([seen]);
  });

  test('a number that begins a line goes with the words of the line before', () => {
    const text = 'هذا سطر أول طويل 2026-17 بعد';
    const maxWidth = shapeText(fonts, 'هذا سطر أول طويل', style).width + 1;
    expect(seenLines(shapeText(fonts, text, { ...style, maxWidth }))).toEqual([
      'ليوط لوأ رطس اذه',
      'دعب 17-2026',
    ]);
  });

  test('every letter of every sample stands in its line', () => {
    for (const { lines, direction } of mixedLines)
      for (const line of lines) {
        const [seen = ''] = seenLines(shapeText(fonts, line, { ...style, direction }));
        expect(Array.from(seen).sort()).toEqual(Array.from(line).sort());
      }
  });
});

test.each([
  ['ا1-2', 'rtl', [1, 2, 1, 2]],
  ['1-2', 'rtl', [2, 2, 2]],
  ['a(ا)b', 'ltr', [0, 0, 1, 0, 0]],
  // What is isolated says nothing to what is beside it. The signs for it stay in the count.
  ['ا\u2066a\u20691', 'rtl', [1, 1, 2, 1, 2]],
  ['ا\u202aa\u202c', 'rtl', [1, undefined, 2, undefined]],
] as const)('the levels of %j in %s', (text, direction, levels) => {
  expect(levelsOf(Array.from(text), direction)).toEqual(levels);
});
