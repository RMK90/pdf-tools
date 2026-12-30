import { describe, expect, test } from 'vitest';
import { layoutReader, type Shape, type StyledLetter } from '../src/index.ts';
import { line, page, type Box } from './pages.ts';

const shape = (box: Box, more: Partial<Shape> = {}): Shape => ({
  ...{ box, colour: '1f4e79', isLine: false, isRectangle: true, picturesBefore: 0 },
  ...more,
});
/** Something round or slanted, filled. */
const round = (box: Box, more: Partial<Shape> = {}) => shape(box, { isRectangle: false, ...more });
const stroke = (box: Box, more: Partial<Shape> = {}) => shape(box, { isLine: true, ...more });
const across = (from: number, y: number, to: number) => stroke([from, y - 0.5, to, y + 0.5]);
const upright = (x: number, from: number, to: number) => stroke([x - 0.5, from, x + 0.5, to]);

function drawn(shapes: readonly Shape[], letters: StyledLetter[] = [], pictures: Box[] = []) {
  const { drawings, taken } = layoutReader.drawingsOn({
    ...page(letters, { pictures: pictures.map((box) => ({ picture: 0, box })) }),
    shapes,
  });
  return { boxes: drawings.map(({ box }) => box), drawings, taken: [...taken] };
}

describe('becomes a picture', () => {
  test('a mark, whether it is round or a square without a letter', () => {
    expect(drawn([round([50, 40, 90, 80])]).boxes).toEqual([[50, 40, 90, 80]]);
    expect(drawn([shape([50, 40, 70, 60])]).boxes).toEqual([[50, 40, 70, 60]]);
  });

  test('parts that stand near to each other are one', () => {
    const parts = [round([50, 40, 60, 60]), round([62, 40, 90, 60]), shape([50, 61, 90, 80])];
    expect(drawn(parts)).toMatchObject({ boxes: [[50, 40, 90, 80]], taken: [0, 1, 2] });
    expect(drawn([...parts, round([200, 40, 220, 60])]).boxes).toHaveLength(2);
  });

  test('a line that slants, and one that is drawn round', () => {
    expect(drawn([stroke([50, 40, 90, 80], { isRectangle: false })]).boxes).toHaveLength(1);
  });

  test('a box to tick, by itself', () => {
    const boxes = [100, 130].map((top) => stroke([50, top, 59, top + 9]));
    const text = [100, 130].flatMap((top) => line('aaaa bbbb', top, 65));
    expect(drawn(boxes, text)).toMatchObject({
      boxes: [
        [50, 100, 59, 109],
        [50, 130, 59, 139],
      ],
      taken: [0, 1],
    });
  });

  test('a chart, with its lines and the few words in it', () => {
    const lines = [100, 140, 180].map((y) => across(50, y, 250));
    const curve = stroke([55, 105, 245, 175], { isRectangle: false });
    const words = line('mm', 150, 100, false, { size: 6 });
    expect(drawn([...lines, upright(50, 100, 180), curve], words)).toMatchObject({
      boxes: [[49.5, 99.5, 250, 180.5]],
      taken: [0, 1, 2, 3, 4],
    });
  });

  test('bars of a chart that stand apart, on their line', () => {
    const bars = [0, 1, 2, 3].map((at) => shape([60 + at * 40, 120 - at * 10, 80 + at * 40, 180]));
    expect(drawn([across(50, 180, 220), ...bars]).boxes).toEqual([[50, 90, 220, 180.5]]);
  });

  test('a panel behind a few words, the paper of a page, and a panel with a photo', () => {
    const band = shape([0, 0, 500, 110]);
    expect(drawn([band], line('aaaa', 40, 50))).toMatchObject({ boxes: [[0, 0, 500, 110]] });
    const full = [100, 114, 128, 142, 156, 170, 184].flatMap((top) =>
      line('aaaa bbbb cccc dddd eeee ffff gggg hhhh', top, 50),
    );
    const panel = shape([45, 95, 450, 200]);
    expect(drawn([panel], full).boxes).toEqual([]);
    expect(drawn([panel], full, [[300, 120, 440, 190]]).boxes).toHaveLength(1);
    expect(drawn([shape([0, 0, 500, 800])], full).boxes).toHaveLength(1);
  });

  test('so many that a page would be full of them: near ones are one', () => {
    const marks = Array.from({ length: 200 }, (_, at) => {
      const [left, top] = [20 + (at % 20) * 20, 20 + Math.floor(at / 20) * 20];
      return round([left, top, left + 10, top + 10]);
    });
    expect(drawn(marks).boxes.length).toBeLessThanOrEqual(60);
  });
});

describe('stays what it is', () => {
  test('a line, a bar, a dot of a list, and the shade of a text', () => {
    const text = line('aaaa', 104, 52);
    const shapes = [
      across(50, 90, 400),
      shape([50, 60, 400, 66]),
      round([40, 107, 44, 111]),
      shape([50, 100, 400, 118]),
    ];
    expect(drawn(shapes, text)).toMatchObject({ boxes: [], taken: [] });
  });

  test('the empty cells of a table, shaded or between lines', () => {
    const shades = [
      shape([50, 100, 200, 118]),
      shape([202, 100, 300, 118]),
      shape([50, 120, 200, 138]),
    ];
    expect(drawn(shades, line('aaaa', 104, 52)).boxes).toEqual([]);
    const lines = [100, 120].map((y) => across(50, y, 300));
    expect(drawn([...lines, shape([50, 100, 150, 120])]).boxes).toEqual([]);
  });

  test('empty cells whose colours say something, from one with a text on', () => {
    const colours = ['ff0000', '00ff00', 'ffff00', '888888'];
    const cells = colours.map((colour, at) =>
      shape([210, 100 + at * 20, 230, 119 + at * 20], { colour }),
    );
    const named = shape([50, 100, 200, 119]);
    expect(drawn([named, ...cells], line('aaaa', 104, 52)).boxes).toEqual([]);
    // Without a table beside them they are a drawing.
    expect(drawn(cells).boxes).not.toEqual([]);
  });

  test('white on white, and what a picture covers', () => {
    expect(drawn([round([50, 40, 90, 80], { colour: 'ffffff' })]).boxes).toEqual([]);
    expect(drawn([round([50, 40, 90, 80])], [], [[40, 30, 100, 90]]).boxes).toEqual([]);
    // A picture that was there before lies under it.
    const above = round([50, 40, 90, 80], { picturesBefore: 1 });
    expect(drawn([above], [], [[40, 30, 100, 90]]).boxes).toHaveLength(1);
  });

  test('the long line that a mark touches', () => {
    const shapes = [round([50, 40, 80, 70]), across(50, 71, 450)];
    expect(drawn(shapes)).toMatchObject({ boxes: [[50, 40, 80, 70]], taken: [0] });
  });

  test('the lines of a table in a round frame, or beside a mark', () => {
    const lines = [100, 130, 160, 190].flatMap((y) => [across(50, y, 350)]);
    const sides = [50, 200, 350].map((x) => upright(x, 100, 190));
    const frame = stroke([45, 95, 355, 195], { isRectangle: false });
    const table = [...lines, ...sides];
    expect(drawn([frame, ...table], line('aaaa', 110, 60)).taken).toEqual([0]);
    expect(drawn([round([60, 105, 80, 125]), ...table]).taken).toEqual([0]);
  });
});

test('says what lies on a shade that Word paints', () => {
  const shade = shape([40, 90, 400, 130]);
  const text = line('aaaa', 100, 100);
  expect(drawn([shade, round([50, 100, 70, 120])], text).drawings).toEqual([
    { box: [50, 100, 70, 120], isOnShade: true, picturesBefore: 0 },
  ]);
  expect(drawn([round([50, 100, 70, 120])], text).drawings[0]?.isOnShade).toBe(false);
  // With letters on it, it has to stay behind them.
  expect(drawn([shade, round([90, 95, 150, 125])], text).drawings[0]?.isOnShade).toBe(false);
});

test('a drawing lies on the pictures that its shapes cover, and under those drawn on it later', () => {
  const [shadow, photo]: Box[] = [
    [55, 105, 95, 145],
    [120, 100, 160, 140],
  ];
  const first = round([50, 100, 170, 200]);
  const pill = round([53, 103, 97, 147], { picturesBefore: 1 });
  const before = (shapes: Shape[]) =>
    drawn(shapes, [], [shadow ?? [0, 0, 0, 0], photo ?? [0, 0, 0, 0]]).drawings.map(
      ({ picturesBefore }) => picturesBefore,
    );
  expect(before([first, pill])).toEqual([1]);
  expect(before([first])).toEqual([0]);
});
