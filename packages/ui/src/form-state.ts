import type { FormField, FormInfo, FormValues } from '@pdf-tools/pdf-core';
import type { WorkInput } from './model.ts';

/** The answers at one end of a step, and the page of the field that it changed. */
interface FormStep {
  readonly page: number;
  readonly values: FormValues;
}

/** What was entered into the fields of a form, as a part of the editor (docs/tools/edit-pdf.md). */
export interface FormState {
  /** By the key of the field, and only what differs from the file. */
  readonly values: FormValues;
  /** The answers become part of the page. No step: it is a choice for the save. */
  readonly isPermanent: boolean;
  readonly past: readonly FormStep[];
  readonly future: readonly FormStep[];
  /** Typing in one field is one step. */
  readonly group: string | undefined;
  /** The page that is shown, counted from 0. */
  readonly page: number;
}

/** A copy of a page has fields of its own, whose keys begin with the number of the copy. */
export const keyOnCopy = (page: number, key: string): string =>
  `copy ${String(page)}:${copiedFrom(key).key}`;

const ON_COPY = /^copy (\d+):(.*)$/s;
/** The copy that a field is on, and the key that it has on the page itself. */
export function copiedFrom(key: string): { readonly page?: number; readonly key: string } {
  const [, page, own] = ON_COPY.exec(key) ?? [];
  return own === undefined ? { key } : { page: Number(page), key: own };
}

export const emptyForm: FormState = {
  values: {},
  isPermanent: false,
  past: [],
  future: [],
  group: undefined,
  page: 0,
};

const MAX_STEPS = 100;

export function answer(state: FormState, field: FormField, value: FormValues[string]): FormState {
  const { [field.key]: before = field.value, ...others } = state.values;
  if (isSame(before, value)) return state;
  const values = isSame(field.value, value) ? others : { ...others, [field.key]: value };
  const group = field.type === 'text' ? `type ${field.key}` : undefined;
  if (group !== undefined && group === state.group) return { ...state, values, future: [] };
  const past = [...state.past, { page: field.page, values: state.values }].slice(-MAX_STEPS);
  return { ...state, values, past, future: [], group };
}

/** Whatever is typed next is another step. */
export const settleForm = (state: FormState): FormState =>
  state.group === undefined ? state : { ...state, group: undefined };

export function undoForm(state: FormState, way: 'undo' | 'redo'): FormState {
  const [from, to] = way === 'undo' ? (['past', 'future'] as const) : (['future', 'past'] as const);
  const step = state[from].at(-1);
  if (step === undefined) return state;
  const { page, values } = step;
  return {
    ...state,
    values,
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], { page, values: state.values }],
    group: undefined,
    page,
  };
}

export const isFormChanged = ({ values, isPermanent }: FormState): boolean =>
  isPermanent || Object.keys(values).length > 0;

export const formInput = ({
  values,
  isPermanent,
}: FormState): Pick<WorkInput, 'formValues' | 'flattens'> => ({
  formValues: values,
  ...(isPermanent ? { flattens: true } : {}),
});

/** A list with one choice has the same answer as one word, and so has none and an empty one. */
const isSame = (one: FormValues[string], other: FormValues[string]) =>
  JSON.stringify(answersIn(one)) === JSON.stringify(answersIn(other));
const answersIn = (value: FormValues[string]) => [value].flat().filter((part) => part !== '');

/**
 * What goes to the save, without the code words: one that was typed is an empty answer. So is one that the file has,
 * also when nothing else of the form was touched, since only a save with answers takes it out.
 */
export function withoutSecrets(form: FormInfo | undefined, input: WorkInput): WorkInput {
  const { formValues = {} } = input;
  const empty = (form?.fields ?? []).flatMap((field) =>
    field.type === 'text' && field.isSecret && (field.value !== '' || field.key in formValues)
      ? [[field.key, ''] as const]
      : [],
  );
  if (empty.length === 0) return input;
  return { ...input, formValues: { ...formValues, ...Object.fromEntries(empty) } };
}
