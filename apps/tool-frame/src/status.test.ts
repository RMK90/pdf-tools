import type { ToolState } from '@pdf-tools/ui';
import { expect, test } from 'vitest';
import { statusOf } from './status.ts';

const state = (job: ToolState['job']): ToolState => ({
  files: [],
  job,
  pages: undefined,
  form: undefined,
  properties: undefined,
  notice: undefined,
});

test('the page around the tool hears of errors, but not of what was typed', () => {
  expect(statusOf(state({ type: 'failed', code: 'corrupt' }))).toEqual({
    type: 'status',
    status: 'error',
    code: 'corrupt',
  });
  expect(statusOf(state({ type: 'failed', code: 'unsupported-text' }))).toEqual({
    type: 'status',
    status: 'idle',
  });
});
