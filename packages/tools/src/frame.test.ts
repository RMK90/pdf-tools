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
    limits: { maxBytes: 1 },
    run: { kind: 'browser', operation: 'merge', minFiles: 2, outputName: 'merged.pdf' },
    fields: [],
    text: {
      en: {
        h1: 'H',
        description: 'D',
        labels: { start: 'S', working: 'W', done: 'D', options: {} },
      },
    },
  });
});

test('leaves out tools that run on a server', () => {
  expect(frameTools([tool({ tier: 2 })], { merge: content() }, ['en'])).toEqual([]);
});
