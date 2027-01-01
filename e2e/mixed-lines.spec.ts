import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { mixedLines } from '../fixtures/mixed-lines.ts';
import { seenLines } from '../fixtures/seen-lines.ts';
import { fontFiles } from '../packages/pdf-core/src/text/font-files.ts';
import { loadFonts } from '../packages/pdf-core/src/text/fonts.ts';
import { shapeText } from '../packages/pdf-core/src/text/shape.ts';

/** What people see while they type comes from the browser, and what stands in the file from us. */
test('numbers and signs stand in a file as the browser shows them @cross', async ({ page }) => {
  const fonts = loadFonts(() => ({
    arabic: readFileSync(fontFiles.arabic),
    latin: readFileSync(fontFiles.latin),
  }));
  const style = { size: 20, align: 'start' } as const;
  const ours = mixedLines.map(({ lines, direction }) => {
    const widths = lines.map((line) => shapeText(fonts, line, { ...style, direction }).width);
    const maxWidth = Math.max(...widths) + 0.5;
    const shaped = shapeText(fonts, lines.join(' '), { ...style, direction, maxWidth });
    expect(shaped.lines).toEqual(lines);
    return seenLines(shaped);
  });

  await page.setContent('<!doctype html><p style="margin: 0; font: 20px sans-serif"></p>');
  const theirs = await page.evaluate((all) => {
    const box = document.querySelector('p');
    if (box === null) throw new Error('No place to write');
    return all.map(({ lines, direction }) => {
      box.dir = direction;
      /** A box around each letter changes nothing of the order, and says where the letter is seen. */
      const write = (text: string, width: string) => {
        box.style.width = width;
        const letters = Array.from(text, (letter) => {
          const own = document.createElement('span');
          own.textContent = letter;
          return own;
        });
        box.replaceChildren(...letters);
        return letters;
      };
      const widths = lines.map((line) => {
        write(line, 'max-content');
        return box.getBoundingClientRect().width;
      });
      const letters = write(lines.join(' '), `${String(Math.max(...widths) + 1)}px`);
      const height = box.getBoundingClientRect().height / lines.length;
      const top = box.getBoundingClientRect().top;
      return lines.map((_, row) =>
        letters
          .map((own) => ({ letter: own.textContent, place: own.getBoundingClientRect() }))
          // The blank where a line ends has no width.
          .filter(({ place }) => place.width > 0)
          .filter(({ place }) => Math.floor((place.top + place.height / 2 - top) / height) === row)
          .sort((a, b) => a.place.left - b.place.left)
          .map(({ letter }) => letter)
          .join('')
          .trim(),
      );
    });
  }, mixedLines);
  expect(ours).toEqual(theirs);
});
