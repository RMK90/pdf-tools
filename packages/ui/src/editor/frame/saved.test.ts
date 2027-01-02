import { describe, expect, it } from 'vitest';
import type { PagesState } from '../../pages.ts';
import { leaveLine, openLine, typeInLine } from '../line-state.ts';
import { editorParts } from '../parts.ts';
import { beginWith, changePart, step, type EditorState } from '../steps.ts';
import { isSaved, isUnsaved, savedNow } from './saved.ts';

const pages: PagesState = { items: [], shapes: [], chosen: new Set() } as never;
const line = { page: 0, line: 3, text: '12 March' };
const typed = (state: EditorState, text: string) =>
  changePart(
    changePart(state, 'line', (part) => openLine(part, line)),
    'line',
    (part) => {
      const now = typeInLine(part, text);
      return now.open === undefined
        ? now
        : { ...now, open: { ...now.open, answer: { outcome: 'fits' as const } } };
    },
  );
const left = (state: EditorState) => changePart(state, 'line', leaveLine);

describe('what was saved', () => {
  it('stays so when the line closes that was saved while it was open', () => {
    const open = typed(beginWith(editorParts), '16 March');
    const saved = savedNow(open, pages);
    const after = left(open);
    expect(after.past).toHaveLength(1);
    expect(isSaved(saved, after, pages)).toBe(true);
    expect(isUnsaved(after, pages, saved)).toBe(false);
  });
  it('is no longer so after another letter, another line, or an undo', () => {
    const open = typed(beginWith(editorParts), '16 March');
    const saved = savedNow(open, pages);
    expect(isSaved(saved, left(typed(open, '17 March')), pages)).toBe(false);
    const undone = step(left(open), editorParts, { type: 'undo' });
    expect(isSaved(saved, undone, pages)).toBe(false);
  });
});
