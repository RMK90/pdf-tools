import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import { colour, optionFields } from './fields.ts';

describe('optionFields', () => {
  test('describes choices, switches and numbers in the order of the schema', () => {
    const schema = z.strictObject({
      mode: z.enum(['a', 'b']).default('b'),
      exact: z.boolean().default(false),
      every: z.int().min(1).max(50).default(2),
    });
    expect(optionFields(schema)).toEqual([
      { type: 'choice', name: 'mode', choices: ['a', 'b'], default: 'b' },
      { type: 'toggle', name: 'exact', default: false },
      { type: 'number', name: 'every', min: 1, max: 50, isInteger: true, default: 2 },
    ]);
  });

  test('describes text with a limit, and colours', () => {
    const schema = z.strictObject({
      words: z.string().max(80).default(''),
      ink: colour.default('#ff0000'),
    });
    expect(optionFields(schema)).toEqual([
      { type: 'text', name: 'words', maxLength: 80, default: '' },
      { type: 'colour', name: 'ink', default: '#ff0000' },
    ]);
    // Text of any length could fill the memory of a phone.
    expect(() => optionFields(z.strictObject({ a: z.string().default('') }))).toThrow(/option/i);
  });

  test('a tool without options has no fields', () => {
    expect(optionFields(z.strictObject({}))).toEqual([]);
  });

  test.each([
    ['a kind of option without a control', z.strictObject({ a: z.array(z.string()).default([]) })],
    ['an option without a default', z.strictObject({ a: z.boolean() })],
    ['a schema that is not an object', z.string()],
  ])('rejects %s', (_name, schema) => {
    expect(() => optionFields(schema)).toThrow(/option/i);
  });
});
