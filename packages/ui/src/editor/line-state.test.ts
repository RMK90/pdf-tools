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
