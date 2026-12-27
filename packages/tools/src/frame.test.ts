import { expect, test } from 'vitest';
import { z } from 'zod';
import { frameTexts, frameTools } from './frame.ts';
import { content, tool } from './test-fixtures.ts';

test('gives the frame plain data: no schema and no texts', () => {
  const [entry] = frameTools([tool({ options: z.strictObject({}) })]);
  expect(JSON.parse(JSON.stringify(entry))).toEqual(entry);
  expect(entry).toEqual({
    id: 'merge',
    accepts: ['application/pdf'],
    multiFile: true,
    next: [],
    limits: { maxBytes: 1 },
    run: { kind: 'browser', operation: 'merge', minFiles: 2 },
    fields: [],
    variants: {},
  });
});

test('an option shown only for a choice carries its condition', () => {
  const split = tool({
    options: z.strictObject({
      mode: z.enum(['ranges', 'every']).default('ranges'),
      every: z.int().min(1).max(9).default(2),
    }),
    shownWhen: { every: { option: 'mode', is: 'every' } },
  });
  const [entry] = frameTools([split]);
  expect(entry?.fields.map(({ name, shownWhen }) => [name, shownWhen])).toEqual([
    ['mode', undefined],
    ['every', { option: 'mode', is: 'every' }],
  ]);
});

test('an option that is folded away is marked', () => {
  const stamp = tool({
    options: z.strictObject({
      text: z.string().max(9).default(''),
      margin: z.int().min(1).max(9).default(2),
    }),
    moreOptions: ['margin'],
  });
  const [entry] = frameTools([stamp]);
  expect(entry?.fields.map(({ name, isExtra }) => [name, isExtra])).toEqual([
    ['text', undefined],
    ['margin', true],
  ]);
});

test('leaves out tools that run on a server', () => {
  expect(frameTools([tool({ tier: 2 })])).toEqual([]);
});

test('carries the options that each exact-need page sets', () => {
  const sized = tool({
    options: z.strictObject({ target: z.int().min(1).max(9).default(1) }),
    variants: [{ id: 'small', slugs: { en: 'small', ar: 'صغير' }, options: { target: 2 } }],
  });
  const [entry] = frameTools([sized]);
  expect(entry?.variants).toEqual({ small: { target: 2 } });
});

test('gives the texts of one language only', () => {
  const texts = frameTexts([tool(), tool({ id: 'far', tier: 2 })], { merge: content() }, 'ar');
  expect(texts).toEqual({
    merge: {
      h1: 'H',
      name: 'شيء',
      description: 'D',
      labels: { start: 'S', working: 'W', done: 'D', options: {} },
    },
  });
});
