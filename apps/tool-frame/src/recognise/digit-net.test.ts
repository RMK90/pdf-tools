import { describe, expect, test } from 'vitest';
import {
  convolved,
  LAYERS,
  pooled,
  seenIn,
  SIGNS,
  unpackedNet,
  weightsOf,
  type Layer,
} from './digit-net.ts';
import { ROWS } from './digit-strip.ts';
import { digitWeights } from './digit-weights.ts';

const dots = (...values: number[]) => Float32Array.from(values);

describe('convolved', () => {
  const layer = { from: 1, to: 1, high: 3, wide: 3, pad: 1, pool: [1, 1] } satisfies Layer;
  const sheet = { count: 1, rows: 2, columns: 3, dots: dots(1, 2, 3, 4, 5, 6) };
  test('each place is a sum over what stands around it, and paper beyond the edge', () => {
    const own = { weights: dots(0, 1, 0, 0, 10, 100, 0, 1000, 0), bias: dots(0.5) };
    const { rows, dots: out } = convolved(layer, own, sheet);
    expect(rows).toBe(2);
    expect([...out]).toEqual([4210.5, 5320.5, 6030.5, 541.5, 652.5, 63.5]);
  });
  test('without paper added, rows are lost', () => {
    const own = { weights: new Float32Array(6).fill(1), bias: dots(0) };
    const { rows, dots: out } = convolved({ ...layer, high: 2, pad: 0 }, own, sheet);
    expect(rows).toBe(1);
    expect([...out]).toEqual([12, 21, 16]);
  });
});

test('pooled keeps the largest, and nothing below zero', () => {
  const sheet = { count: 1, rows: 2, columns: 4, dots: dots(1, -2, -1, -3, 5, 0, -4, -1) };
  expect([...pooled(sheet, [2, 2]).dots]).toEqual([5, 0]);
});

describe('seenIn', () => {
  /** A net that sees the same sign everywhere, or nothing. */
  const always = (sign: string) =>
    LAYERS.map((layer, at) => {
      const bias = new Float32Array(layer.to);
      if (at === LAYERS.length - 1) bias[SIGNS.indexOf(sign)] = 5;
      return { weights: new Float32Array(weightsOf(layer)), bias };
    });
  const strip = { columns: 20, dots: new Float32Array(20 * ROWS) };
  test('a sign that fills several places is one', () => {
    expect(seenIn(always('٣'), strip)).toMatchObject([{ sign: '٣' }]);
  });
  test('an empty strip holds nothing', () => {
    expect(seenIn(always(''), strip)).toEqual([]);
  });
});

describe('٦ of old print, which the net takes for ٩', () => {
  /** A net that wavers between two signs everywhere. */
  const between = (shares: Readonly<Record<string, number>>) =>
    LAYERS.map((layer, at) => {
      const bias = new Float32Array(layer.to);
      if (at === LAYERS.length - 1)
        for (const [sign, share] of Object.entries(shares)) bias[SIGNS.indexOf(sign)] = share;
      return { weights: new Float32Array(weightsOf(layer)), bias };
    });
  /** A stem with a head at its left, closed or open. */
  const digit = (isClosed: boolean) => {
    const own = { columns: 20, dots: new Float32Array(20 * ROWS) };
    const ink = (x: number, y: number) => (own.dots[y * 20 + x] = 1);
    for (let y = 5; y < 23; y++) ink(12, y);
    for (let x = 6; x < 12; x++) for (const y of isClosed ? [5, 11] : [5]) ink(x, y);
    for (let y = 5; y < (isClosed ? 12 : 8); y++) ink(6, y);
    return own;
  };
  test('an open head tells it, where the net is unsure', () => {
    const net = between({ '٩': 12, '٦': 11 });
    expect(seenIn(net, digit(false))).toMatchObject([{ sign: '٦' }]);
    expect(seenIn(net, digit(true))).toMatchObject([{ sign: '٩' }]);
  });
  test('a net that is sure, or wavers to another sign, is believed', () => {
    expect(seenIn(between({ '٩': 12, '٦': 6 }), digit(false))).toMatchObject([{ sign: '٩' }]);
    expect(seenIn(between({ '٩': 12, '٠': 11 }), digit(false))).toMatchObject([{ sign: '٩' }]);
  });
});

test('the packed weights fit the layers', () => {
  const net = unpackedNet(digitWeights);
  expect(net.map(({ weights }) => weights.length)).toEqual(LAYERS.map(weightsOf));
  expect(net.map(({ bias }) => bias.length)).toEqual(LAYERS.map(({ to }) => to));
});
