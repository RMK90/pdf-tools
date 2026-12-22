import { expect, test } from 'vitest';
import { canRedo, canUndo, historyOf, record, redo, undo } from './history.ts';

test('undo goes back step by step, and redo forward again', () => {
  let history = historyOf('a');
  history = record(history, 'b');
  history = record(history, 'c');
  history = undo(history);
  expect(history.present).toBe('b');
  history = undo(history);
  expect(history.present).toBe('a');
  expect(canUndo(history)).toBe(false);
  history = redo(history);
  expect(history.present).toBe('b');
  expect(canRedo(history)).toBe(true);
});

test('a new step after undo forgets what could have been redone', () => {
  const history = record(undo(record(historyOf(1), 2)), 3);
  expect(history.present).toBe(3);
  expect(canRedo(history)).toBe(false);
  expect(undo(history).present).toBe(1);
});

test('recording what is already there is no step', () => {
  const state = { pages: [1] };
  const history = record(historyOf(state), state);
  expect(canUndo(history)).toBe(false);
});

test('undo and redo with nothing to do change nothing', () => {
  const history = historyOf('a');
  expect(undo(history)).toBe(history);
  expect(redo(history)).toBe(history);
});

test('keeps a bounded number of steps', () => {
  let history = historyOf(0);
  for (let step = 1; step <= 500; step++) history = record(history, step);
  let undone = 0;
  while (canUndo(history)) {
    history = undo(history);
    undone++;
  }
  expect(undone).toBe(200);
});
