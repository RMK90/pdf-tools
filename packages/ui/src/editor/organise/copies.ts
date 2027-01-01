import type { FormField } from '@pdf-tools/pdf-core';
import { keyOnCopy } from '../../form-state.ts';
import { newKey } from '../../placement.ts';
import { leaveLine } from '../line-state.ts';
import { fileKey } from '../marks/marked.ts';
import type { PartName, PartStates } from '../parts.ts';
import { changePart, type EditorState } from '../steps.ts';

/** By the number of a page, the number of its copy. */
type Copies = ReadonlyMap<number, number>;
type Fields = readonly Pick<FormField, 'key' | 'page'>[];

/** What each part has on these pages, once more on their copies. Every part has to say. */
const copyIn: {
  readonly [Name in PartName]: (
    state: PartStates[Name],
    copies: Copies,
    fields: Fields,
  ) => PartStates[Name];
} = {
  line: (state, copies) => ({ ...state, changes: more(state.changes, copies, (one) => one) }),
  text: (state, copies) => ({ ...state, items: more(state.items, copies, withNewKey) }),
  sign: (state, copies) => ({ ...state, placed: more(state.placed, copies, withNewKey) }),
  draw: (state, copies) => ({ ...state, items: more(state.items, copies, withNewKey) }),
  mark: (state, copies) => {
    /** Marks of one selection belong together on the copies as well, and not with the first ones. */
    const together = new Map<number, number>();
    const groupOf = (before: number) => {
      const group = together.get(before) ?? newKey();
      together.set(before, group);
      return group;
    };
    return {
      ...state,
      added: more(state.added, copies, (one) => ({
        ...withNewKey(one),
        together: groupOf(one.together),
      })),
      changed: more(state.changed, copies, (one) => ({
        ...one,
        key: fileKey(one.page, one.mark.id),
      })),
    };
  },
  form: (state, copies, fields) => {
    const answers = fields.flatMap(({ key, page }) => {
      const [copy, value] = [copies.get(page), state.values[key]];
      return copy === undefined || value === undefined
        ? []
        : [[keyOnCopy(copy, key), value] as const];
    });
    return answers.length === 0
      ? state
      : { ...state, values: { ...state.values, ...Object.fromEntries(answers) } };
  },
  crop: (state, copies) => ({
    ...state,
    crops: new Map([
      ...state.crops,
      ...[...copies].flatMap(([page, copy]) => {
        const crop = state.crops.get(page);
        return crop === undefined ? [] : [[copy, crop] as const];
      }),
    ]),
  }),
};

/**
 * Puts what lies on pages on their copies too. It is no step of any part: undo takes the copies away with all that is on
 * them, and redo brings both back. So the step of the pages is the only one (docs/tools/edit-pdf-pages.md).
 */
export function copyOnto(before: EditorState, copies: Copies, fields: Fields = []): EditorState {
  // A line that is still typed in counts as it stands.
  const state = changePart(before, 'line', leaveLine);
  const copied = <Name extends PartName>(name: Name): Pick<PartStates, Name> =>
    ({ [name]: copyIn[name](state.parts[name], copies, fields) }) as Pick<PartStates, Name>;
  const names = Object.keys(copyIn) as PartName[];
  return {
    ...state,
    parts: Object.assign({}, state.parts, ...names.map(copied)) as PartStates,
  };
}

const withNewKey = <One extends { readonly key: number }>(one: One): One => ({
  ...one,
  key: newKey(),
});

function more<One extends { readonly page: number }>(
  all: readonly One[],
  copies: Copies,
  by: (one: One) => One,
): readonly One[] {
  const made = all.flatMap((one) => {
    const page = copies.get(one.page);
    return page === undefined ? [] : [by({ ...one, page })];
  });
  return made.length === 0 ? all : [...all, ...made];
}
