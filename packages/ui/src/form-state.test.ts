import type { FormField } from '@pdf-tools/pdf-core';
import { expect, test } from 'vitest';
import { answer, emptyForm, formInput, isFormChanged, settleForm, undoForm } from './form-state.ts';

const facts = {
  ...{ page: 0, box: [0, 0, 100, 20] as const, name: 'a', label: 'a' },
  ...{ isRequired: false, isReadOnly: false },
} as const;
const text = (key: string, value = '', page = 0): FormField => ({
  ...facts,
  ...{ key, page, type: 'text', value, isMultiline: false, isSecret: false },
});
const tick = (key: string): FormField => ({
  ...facts,
  ...{ key, type: 'check', option: 'Yes', value: '' },
});
const days: FormField = {
  ...facts,
  ...{ key: 'days', type: 'choice', value: ['mo'], isMultiple: true },
  options: [
    { value: 'mo', label: 'Monday' },
    { value: 'we', label: 'Wednesday' },
  ],
};

test('typing in one field is one step, and each tick is one', () => {
  let state = answer(emptyForm, text('name'), 'M');
  state = answer(state, text('name'), 'Mo');
  state = answer(state, text('name'), 'Mona');
  expect(state.past).toHaveLength(1);
  state = answer(state, tick('agree'), 'Yes');
  state = answer(state, tick('agree'), '');
  expect(state.past).toHaveLength(3);
  state = undoForm(undoForm(state, 'undo'), 'undo');
  expect(state.values).toEqual({ name: 'Mona' });
  state = undoForm(state, 'undo');
  expect(state.values).toEqual({});
  expect(undoForm(state, 'undo')).toBe(state);
  state = undoForm(state, 'redo');
  expect(state.values).toEqual({ name: 'Mona' });
});

test('going back to a field later is a step of its own', () => {
  const typed = settleForm(answer(emptyForm, text('name'), 'Mona'));
  expect(settleForm(typed)).toBe(typed);
  const state = answer(typed, text('name'), 'Mona A');
  expect(state.past).toHaveLength(2);
  expect(undoForm(state, 'undo').values).toEqual({ name: 'Mona' });
});

test('an answer that the file has already is no change', () => {
  const own = text('name', 'Mona');
  const typed = answer(emptyForm, own, 'Mon');
  expect(isFormChanged(typed)).toBe(true);
  expect(isFormChanged(answer(typed, own, 'Mona'))).toBe(false);
  expect(answer(emptyForm, own, 'Mona')).toBe(emptyForm);
  expect(answer(emptyForm, days, ['mo'])).toBe(emptyForm);
  expect(answer(emptyForm, days, []).values).toEqual({ days: [] });
});

test('an answer can be made empty', () => {
  expect(answer(emptyForm, text('name', 'Mona'), '').values).toEqual({ name: '' });
});

test('undo goes to the page of the field, and leaves the choice at the save alone', () => {
  let state = answer({ ...emptyForm, page: 2 }, text('name', '', 2), 'Mona');
  state = { ...state, page: 0, isPermanent: true };
  state = undoForm(state, 'undo');
  expect([state.page, state.isPermanent]).toEqual([2, true]);
  expect(undoForm({ ...state, page: 0 }, 'redo').page).toBe(2);
});

test('a hundred steps are kept', () => {
  let state = emptyForm;
  for (let at = 0; at < 250; at++) state = answer(state, tick('agree'), at % 2 === 0 ? 'Yes' : '');
  expect(state.past).toHaveLength(100);
});

test('answers can be made permanent without a new one', () => {
  expect(isFormChanged(emptyForm)).toBe(false);
  expect(formInput(emptyForm)).toEqual({ formValues: {} });
  const state = { ...emptyForm, isPermanent: true };
  expect(isFormChanged(state)).toBe(true);
  expect(formInput(state)).toEqual({ formValues: {}, flattens: true });
});
