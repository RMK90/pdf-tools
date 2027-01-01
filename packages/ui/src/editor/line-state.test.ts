import type { LineTry } from '@pdf-tools/pdf-core';
import { describe, expect, it } from 'vitest';
import {
  answerLine,
  dropLine,
  emptyLines,
  hasChangedLines,
  isUnfinished,
  leaveLine,
  linesInput,
  openLine,
  textOfLine,
  typeInLine,
  undoLines,
  type LineState,
} from './line-state.ts';

const street = { page: 0, line: 4, text: '27 Mill Road' };
const date = { page: 1, line: 2, text: '12 March' };
const at = ({ page, line }: typeof street) => ({ page, line });
const fits: LineTry = { outcome: 'fits' };
const missing: LineTry = { outcome: 'missing', letters: ['ż'] };

const typed = (state: LineState, line: typeof street, text: string, answer: LineTry = fits) =>
  answerLine(typeInLine(openLine(state, line), text), { ...line, text }, answer);
const changed = (state: LineState, line: typeof street, text: string) =>
  leaveLine(typed(state, line, text));

describe('a line with other words', () => {
  it('is one step, however many letters were typed', () => {
    let state = openLine(emptyLines, street);
    for (const text of ['27 Mill Roa', '27 Mill Ro', '27 Mill Row'])
      state = answerLine(typeInLine(state, text), { ...street, text }, fits);
    expect(state.past).toHaveLength(0);
    state = leaveLine(state);
    expect(state.past).toHaveLength(1);
    expect(linesInput(state)).toEqual({ lines: [{ page: 0, line: 4, text: '27 Mill Row' }] });
    expect(textOfLine(state, street)).toBe('27 Mill Row');
  });
  it('is no step if it says what it said', () => {
    expect(leaveLine(openLine(emptyLines, street))).toEqual(emptyLines);
    const back = changed(changed(emptyLines, street, '27 Mill Row'), street, street.text);
    expect(back.changes).toEqual([]);
    expect(back.past).toHaveLength(2);
    expect(hasChangedLines(back)).toBe(false);
  });
  it('opens with its present words', () => {
    const state = openLine(changed(emptyLines, street, '27 Mill Row'), street);
    expect(state.open).toMatchObject({ text: '27 Mill Row', before: '27 Mill Road' });
  });
  it('can be empty, and then it goes', () => {
    expect(linesInput(changed(emptyLines, street, ''))).toEqual({
      lines: [{ page: 0, line: 4, text: '' }],
    });
  });
});

describe('a text that does not fit', () => {
  const state = leaveLine(typed(emptyLines, street, '27 Mżll Road', missing));
  it('stays open, and nothing can be saved until something happens to it', () => {
    expect(state.open).toMatchObject({ text: '27 Mżll Road', isLeft: true });
    expect(isUnfinished(state)).toBe(true);
    expect(hasChangedLines(state)).toBe(false);
  });
  it('closes once it fits', () => {
    const after = changed(state, street, '27 Mall Road');
    expect(isUnfinished(after)).toBe(false);
    expect(after.changes).toHaveLength(1);
  });
  it('can be given up', () => {
    expect(dropLine(state)).toEqual(emptyLines);
  });
});

describe('the answer of the engine', () => {
  it('closes a line that was left before it came', () => {
    const left = leaveLine(typeInLine(openLine(emptyLines, street), '27 Mill Row'));
    expect(left.open?.isLeft).toBe(true);
    expect(linesInput(left)).toEqual({ lines: [{ ...at(street), text: '27 Mill Row' }] });
    const after = answerLine(left, { ...street, text: '27 Mill Row' }, fits);
    expect(after.open).toBeUndefined();
    expect(after.changes).toHaveLength(1);
  });
  it('says nothing of a text that was typed later', () => {
    const later = typeInLine(openLine(emptyLines, street), '27 Mill Row');
    expect(answerLine(later, { ...street, text: '27 Mill R' }, missing)).toBe(later);
  });
});

describe('a line that goes into another font', () => {
  const preview = { png: new Blob(), left: -2, width: 90, height: 18 };
  const fonts = [{ name: 'One', size: 1, stretch: 1 }];
  const ours = { letters: ['ż'], preview, fonts };
  const other: LineTry = { outcome: 'fits', ours };
  const text = '27 Mżll Road';
  const inOurs = { lines: [{ ...at(street), text, inOurs: fonts }] };

  it('says so in the change, once it was shown', () => {
    const state = typed(emptyLines, street, text, other);
    expect(state.open?.told).toBe(ours);
    expect(isUnfinished(state)).toBe(false);
    expect(linesInput(leaveLine(state))).toEqual(inOurs);
  });
  it('stays open when somebody was gone before it was shown, and closes with the next time', () => {
    const left = leaveLine(typeInLine(openLine(emptyLines, street), text));
    const shown = answerLine(left, { ...street, text }, other);
    expect(shown.open).toMatchObject({ told: ours, isLeft: false });
    expect(shown.changes).toEqual([]);
    expect(leaveLine(shown)).toMatchObject({ open: undefined, changes: inOurs.lines });
  });
  it('shows the last picture until the next text was looked at, and that closes by itself', () => {
    const later = typeInLine(typed(emptyLines, street, text, other), `${text}s`);
    expect(later.open?.told).toBe(ours);
    const after = answerLine(leaveLine(later), { ...street, text: `${text}s` }, other);
    expect(after.open).toBeUndefined();
  });
  it('is in the font of the file again once its letters are enough', () => {
    const state = typeInLine(typed(emptyLines, street, text, other), '27 Mall Road');
    const back = answerLine(state, { ...street, text: '27 Mall Road' }, fits);
    expect(back.open?.told).toBeUndefined();
    expect(linesInput(leaveLine(back))).toEqual({
      lines: [{ ...at(street), text: '27 Mall Road' }],
    });
  });
  it('is looked at again when it is opened again, which is no step', () => {
    const state = leaveLine(typed(emptyLines, street, text, other));
    const again = openLine(state, street);
    expect(again.open?.answer).toBeUndefined();
    const after = answerLine(leaveLine(again), { ...street, text }, other);
    expect(after).toMatchObject({ open: undefined, past: state.past, changes: state.changes });
  });
});

describe('an engine that started anew and shows another font', () => {
  const inFont = (name: string): LineTry => ({
    outcome: 'fits',
    ours: {
      letters: ['ż'],
      preview: { png: new Blob(), left: -2, width: 90, height: 18 },
      fonts: [{ name, size: 1, stretch: 1 }],
    },
  });
  const text = '27 Mżll Road';
  const kept = changed(emptyLines, street, text);
  const one = leaveLine(typed(emptyLines, street, text, inFont('One')));

  it('has the line stay open until that was shown as well', () => {
    const again = leaveLine(openLine(one, street));
    expect(again.open?.inOurs).toEqual(one.changes[0]?.inOurs);
    const shown = answerLine(again, { ...street, text }, inFont('Other'));
    expect(shown.open).toMatchObject({ isLeft: false, inOurs: [{ name: 'Other' }] });
    // The same words in another font are a change as well.
    expect(leaveLine(shown).changes).toMatchObject([{ text, inOurs: [{ name: 'Other' }] }]);
    expect(leaveLine(shown).past).toHaveLength(2);
  });
  it('leaves a line that was kept in its font', () => {
    expect(one.changes).toMatchObject([{ text, inOurs: [{ name: 'One' }] }]);
    expect(kept.changes[0]?.inOurs).toBeUndefined();
  });
});

it('saves a line that is still typed in, once its text fits', () => {
  const state = typed(emptyLines, street, '27 Mill Row');
  expect(state.open).toBeDefined();
  expect(hasChangedLines(state)).toBe(true);
  expect(linesInput(state)).toEqual({ lines: [{ page: 0, line: 4, text: '27 Mill Row' }] });
});

it('goes back and forth line by line, and to the page of each', () => {
  let state = changed(emptyLines, street, '27 Mill Row');
  state = changed({ ...state, page: 1 }, date, '19 March');
  state = undoLines({ ...state, page: 5 }, 'undo');
  expect(state).toMatchObject({ page: 1, changes: [{ text: '27 Mill Row' }] });
  state = undoLines(state, 'undo');
  expect(state).toMatchObject({ page: 0, changes: [] });
  state = undoLines(undoLines(state, 'redo'), 'redo');
  expect(state.changes.map(({ text }) => text)).toEqual(['27 Mill Row', '19 March']);
});
