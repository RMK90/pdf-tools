import { describe, expect, it } from 'vitest';
import { layoutOf, piecesOf, type Piece } from './layout.ts';

/** A line whose letters are 10 wide, with spaces of 5. */
const words = (text: string) => {
  let left = 0;
  return text.split(' ').map((word) => {
    const letters = Array.from(word, (letter) => {
      const own = { letter, left, right: left + 10 };
      left += 10;
      return own;
    });
    left += 5;
    return letters;
  });
};
const show = (pieces: readonly Piece[]) =>
  pieces
    .map((piece) =>
      piece.kind === 'kept' ? piece.from.letter : piece.kind === 'gap' ? ' ' : `<${piece.letter}>`,
    )
    .join('');

describe('what of a line stays', () => {
  it.each([
    ['one figure', '12 March 2026', '14 March 2026', '1<4> March 2026'],
    ['a word', 'Dear Mr Harper', 'Dear Ms Harper', 'Dear M<s> Harper'],
    ['a longer word', 'the old house', 'the older house', 'the old<e><r> house'],
    ['a new word between others', 'the house', 'the old house', 'the <o><l><d> house'],
    ['a word less', 'the old house', 'the house', 'the house'],
    ['a new word at the end', 'the house', 'the house fell', 'the house <f><e><l><l>'],
    ['nothing', 'abc', 'xyz', '<x><y><z>'],
    ['all', 'the house', 'the house', 'the house'],
  ])('%s', (_, from, to, expected) => {
    expect(show(piecesOf(words(from), to))).toBe(expected);
  });
});

const widthOf = () => 10;
const placed = (
  from: string,
  to: string,
  alignment: Parameters<typeof layoutOf>[0]['alignment'],
  room = { left: 1000, right: 1000 },
) => layoutOf({ words: words(from), to, widthOf, space: 5, alignment, room });

describe('where the letters of a changed line go', () => {
  it('leaves the start where it is and moves what follows', () => {
    const made = placed('ab cd', 'abb cd', { kind: 'start' });
    expect(made.fits && made.placed.map(({ left }) => left)).toEqual([0, 10, 20, 35, 45]);
  });
  it('moves what follows letters that are wider in another font, and keeps how close they stand', () => {
    const made = layoutOf({
      ...{ words: words('ab cd'), to: 'ab cx', widthOf: () => 12, widthOfKept: () => 12 },
      ...{ space: 5, alignment: { kind: 'start' }, room: { left: 1000, right: 1000 } },
    });
    expect(made.fits && made.placed.map(({ left }) => left)).toEqual([0, 12, 29, 41]);
  });
  it('leaves the end of a figure where it is', () => {
    const made = placed('85.50', '1185.50', { kind: 'end' });
    expect(made.fits && made.placed[0]?.left).toBe(-20);
    expect(made.fits && made.placed.at(-1)?.left).toBe(40);
  });
  it('grows a title to both sides', () => {
    const made = placed('ab', 'abcd', { kind: 'middle' });
    expect(made.fits && [made.left, made.right]).toEqual([-10, 30]);
  });
  it('keeps both edges, and gives or takes the difference between the words', () => {
    const made = placed('ab cd ef gh ij', 'ab cd ef gh i', { kind: 'both' });
    expect(made.fits && [made.left, made.right]).toEqual([0, 120]);
    expect(made.fits && made.placed[2]?.left).toBeCloseTo(27.5);
  });
  it('makes the spaces narrower at the end of the room, and then says that it does not fit', () => {
    const room = { left: 0, right: 2 };
    expect(placed('ab cd ef', 'ab cd ef', { kind: 'start' }, room).fits).toBe(true);
    const tight = placed('ab cd e', 'ab cd ef', { kind: 'start' }, { left: 0, right: 7 });
    expect(tight.fits && tight.right).toBeCloseTo(67);
    const over = placed('ab cd e', 'ab cd efg', { kind: 'start' }, { left: 0, right: 7 });
    expect(over.fits).toBe(false);
    // Of "ab cd efg", so much has room.
    expect(!over.fits && over.fitting).toBe(8);
  });
  it('lets a line that is longer than its column be shortened', () => {
    expect(placed('abcd', 'abc', { kind: 'start', limit: 20 }).fits).toBe(true);
  });
  it('fits an empty line', () => {
    expect(placed('ab cd', '', { kind: 'both' }).fits).toBe(true);
  });
});

it('says where the places of the old line are in the new one', () => {
  const made = placed('ab cd ef', 'ab cxxd ef', { kind: 'start' });
  if (!made.fits) throw new Error('It does not fit');
  // Before the change, inside of it, and behind it.
  expect([0, 20, 25, 45, 50, 70].map((place) => made.newPlace(place))).toEqual([
    0, 20, 25, 65, 70, 90,
  ]);
});
