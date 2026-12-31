import { describe, expect, it } from 'vitest';
import { alignmentOf, fit } from './fit.ts';

const line = (from: number, to: number) => ({ from, to });

describe('how a line stands among its neighbours', () => {
  const near = [line(50, 300), line(50, 300)];
  it('ends where they end, or not', () => {
    expect(alignmentOf(line(50, 300), near, 10)).toEqual({ kind: 'both', end: 300 });
    expect(alignmentOf(line(50, 210), near, 10)).toEqual({ kind: 'start', end: 300 });
    expect(alignmentOf(line(50, 280), [line(50, 300), line(50, 270)], 10).kind).toBe('start');
  });
  it('stands at the end, in the middle, or alone', () => {
    expect(alignmentOf(line(80, 300), [line(60, 300), line(120, 300)], 10).kind).toBe('end');
    expect(alignmentOf(line(100, 200), [line(120, 180), line(50, 250)], 10).kind).toBe('middle');
    expect(alignmentOf(line(100, 200), [], 10)).toEqual({ kind: 'start', end: 200 });
  });
});

describe('where the words of a line go', () => {
  // Four words of forty, with ten between them.
  const words = [line(0, 40), line(50, 90), line(100, 140), line(150, 190)];
  const change = (by: number, kind: 'both' | 'start' | 'end' | 'middle', end = 190) =>
    fit({ words, at: 1, by, alignment: { kind, end }, size: 12 });
  it('moves what follows where there is room', () => {
    expect(change(8, 'start', 220)).toEqual({ kind: 'moved', shifts: [0, 0, 8, 8] });
    expect(change(-8, 'start')).toEqual({ kind: 'moved', shifts: [0, 0, -8, -8] });
    expect(change(8, 'end')).toEqual({ kind: 'moved', shifts: [-8, -8, 0, 0] });
    expect(change(8, 'middle')).toEqual({ kind: 'moved', shifts: [-4, -4, 4, 4] });
  });
  it('takes the room from the spaces where both ends stay', () => {
    expect(change(6, 'both')).toEqual({ kind: 'spread', shifts: [0, -2, 2, 0] });
    expect(change(6, 'start', 190)).toEqual({ kind: 'spread', shifts: [0, -2, 2, 0] });
  });
  it('says so when the word does not fit', () => {
    expect(change(20, 'both')).toBeUndefined();
    expect(change(-60, 'both')).toBeUndefined();
    const only = { words: [line(0, 40)], at: 0, size: 12 };
    expect(fit({ ...only, by: 5, alignment: { kind: 'start', end: 40 } })).toBeUndefined();
  });
});
