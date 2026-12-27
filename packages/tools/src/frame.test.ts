import { expect, test } from 'vitest';
import { z } from 'zod';
import { frameTools } from './frame.ts';
import { content, tool } from './test-fixtures.ts';

test('gives the frame plain data: no schema, and only the texts it shows', () => {
  const [entry] = frameTools([tool({ options: z.strictObject({}) })], { merge: content() }, ['en']);
  expect(JSON.parse(JSON.stringify(entry))).toEqual(entry);
  expect(entry).toEqual({
    id: 'merge',
    slugs: { en: 'merge-pdf', ar: 'دمج-الملفات' },
    accepts: ['application/pdf'],
    multiFile: true,
    next: [],
    limits: { maxBytes: 1 },
    run: { kind: 'browser', operation: 'merge', minFiles: 2 },
    fields: [],
    variants: {},
    text: {
      en: {
        h1: 'H',
        name: 'Thing',
        description: 'D',
        labels: { start: 'S', working: 'W', done: 'D', options: {} },
      },
    },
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
  const [entry] = frameTools([split], { merge: content() }, ['en']);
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
  const [entry] = frameTools([stamp], { merge: content() }, ['en']);
  expect(entry?.fields.map(({ name, isExtra }) => [name, isExtra])).toEqual([
    ['text', undefined],
    ['margin', true],
  ]);
});

test('leaves out tools that run on a server', () => {
  expect(frameTools([tool({ tier: 2 })], { merge: content() }, ['en'])).toEqual([]);
});

test('carries the options that each exact-need page sets', () => {
  const sized = tool({
    options: z.strictObject({ target: z.int().min(1).max(9).default(1) }),
    variants: [{ id: 'small', slugs: { en: 'small', ar: 'صغير' }, options: { target: 2 } }],
  });
  const [entry] = frameTools([sized], { merge: content('small') }, ['en']);
  expect(entry?.variants).toEqual({ small: { target: 2 } });
});
