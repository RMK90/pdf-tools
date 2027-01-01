import { expect, test } from 'vitest';
import { addDrawing, drawnInput, emptyDrawn } from './draw/drawn.ts';
import { beginFinish, countOf, finishInput, keepsNotes } from './finish-state.ts';
import { addOnWords, emptyMarks } from './marks/marked.ts';
import { editorParts } from './parts.ts';
import { beginWith } from './steps.ts';

const { parts } = beginWith(editorParts);
const box = { x: 10, y: 10, width: 50, height: 20 };
const drawn = {
  ...parts,
  draw: addDrawing(
    emptyDrawn,
    0,
    { width: 595, height: 842, by: 0 },
    {
      ...{ kind: 'box', colour: 'black', line: 'medium', box },
    },
  ),
};

test('nothing is chosen at first, so that the save is as it was', () => {
  expect(countOf(beginFinish)).toBe(0);
  expect(finishInput(beginFinish, parts)).toBeUndefined();
  // A password alone is no part of this. It comes from its field, once.
  expect(finishInput({ ...beginFinish, isLocked: true }, parts)).toBeUndefined();
  expect(countOf({ ...beginFinish, isLocked: true, size: 'email', hidden: true })).toBe(3);
});

test('what somebody has drawn stays by itself when hidden data goes, and a file without it loses its comments', () => {
  expect(drawnInput(drawn.draw).annotations).toHaveLength(1);
  const hidden = { ...beginFinish, hidden: true };
  expect(finishInput(hidden, parts)?.keep).toEqual([]);
  expect(finishInput(hidden, drawn)?.keep).toEqual(['comments']);
  expect(keepsNotes({ ...hidden, keepsNotes: false }, drawn)).toBe(false);
  expect(finishInput({ ...hidden, keepsNotes: true }, parts)?.keep).toEqual(['comments']);
});

test('marks along words stay by themselves too, and so does a changed mark of the file', () => {
  const hidden = { ...beginFinish, hidden: true };
  const words = { page: 0, areas: [], words: 'School trip' };
  const mark = addOnWords(emptyMarks, { kind: 'highlight', colour: 'yellow' }, [words]);
  expect(keepsNotes(hidden, { ...parts, mark })).toBe(true);
  const inFile = { key: -1, page: 0, mark: {} } as unknown as (typeof mark.changed)[number];
  const withChanged = (one: typeof inFile) => ({
    ...parts,
    mark: { ...emptyMarks, changed: [one] },
  });
  expect(keepsNotes(hidden, withChanged({ ...inFile, text: 'Called' }))).toBe(true);
  // Nobody misses what they removed.
  expect(keepsNotes(hidden, withChanged({ ...inFile, isRemoved: true }))).toBe(false);
});

test('what could not be left out is kept in the next try, for as long as hidden data goes', () => {
  const kept = { ...beginFinish, kept: ['hidden-text'] } as const;
  expect(finishInput({ ...kept, hidden: true }, parts)?.keep).toEqual(['hidden-text']);
  expect(finishInput({ ...kept, size: 'smaller' }, parts)?.keep).toEqual([]);
});
