import { describe, expect, it } from 'vitest';
import { showText } from './write.ts';

const own = { name: 'F1', size: 10, step: 1 as const };
const letter = (code: number, at: number, advance = 5) => ({ code, at, advance, font: own });

describe('an instruction that shows letters where they should stand', () => {
  it('writes letters that follow each other as one string', () => {
    expect(showText([letter(65, 0), letter(66, 5)], own, 1, 10)).toBe('[<4142>]TJ');
  });
  it('moves by the number between strings, and ends where the old one ended', () => {
    // Two units to the right are 200 thousandths of the size, counted backwards.
    expect(showText([letter(65, 0), letter(66, 7)], own, 1, 10)).toBe('[<41>-200<42>200]TJ');
    expect(showText([letter(65, 0)], own, 1, 10)).toBe('[<41>-500]TJ');
    expect(showText([], own, 1, 10)).toBe('[-1000]TJ');
  });
  it('changes to another font and back', () => {
    const other = { name: 'Ours', size: 8, step: 2 as const };
    const glyphs = [letter(65, 0), { code: 3, at: 5, advance: 4, font: other }, letter(66, 9)];
    expect(showText(glyphs, own, 1, 14)).toBe('[<41>]TJ /Ours 8 Tf [<0003>]TJ /F1 10 Tf [<42>]TJ');
  });
  it('goes back to the very size of the font, which the rest of the page is written in', () => {
    const [exact, other] = [
      { name: 'F1', size: 10.90909, step: 1 as const },
      { name: 'Ours', size: 8, step: 2 as const },
    ];
    const glyphs = [{ code: 3, at: 0, advance: 4, font: other }];
    expect(showText(glyphs, exact, 1, 4)).toBe('/Ours 8 Tf [<0003>]TJ /F1 10.90909 Tf');
  });
  it('counts in the width of stretched text', () => {
    expect(showText([letter(65, 0), letter(66, 7)], own, 0.5, 12)).toBe('[<41>-400<42>]TJ');
  });
  it('does not let what it rounds add up along a long instruction', () => {
    // A row of a table is often one instruction, and its last cell stays where it was to the pixel.
    const at = (nth: number) => nth * 9.12345678;
    const letters = Array.from({ length: 60 }, (_, nth) => letter(65, at(nth)));
    const said = showText(letters, own, 1, at(60));
    let [pen, nth] = [0, 0];
    for (const [, code, number] of said.matchAll(/<(41)>|(-?[\d.]+)/g)) {
      if (code === undefined) pen -= Number(number) / 100;
      else {
        expect(Math.abs(pen - at(nth++))).toBeLessThan(0.00002);
        pen += 5;
      }
    }
    expect(nth).toBe(60);
  });
});
