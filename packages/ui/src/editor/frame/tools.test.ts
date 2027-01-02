import { expect, it } from 'vitest';
import { editorTools } from '../contract.ts';
import { MORE_TOOLS, PHONE_TOOLS, phoneTool, toolOfKey, TOOLS } from './tools.ts';

it('has every tool, in the order of the bar', () => {
  expect(Object.keys(TOOLS)).toEqual([...editorTools]);
});

it('gives no letter to two tools', () => {
  const letters = Object.values(TOOLS).flatMap(({ key }) => key ?? []);
  expect(new Set(letters).size).toBe(letters.length);
  expect(letters.map(toolOfKey)).toEqual(['select', 'text', 'sign', 'highlight', 'draw', 'note']);
  expect(toolOfKey('q')).toBeUndefined();
});

it('leads to every tool on a phone', () => {
  // The pen is in the strip of "Mark", and to select is what a phone does without a tool.
  const reached = new Set<string>([
    ...['select', 'draw'],
    ...PHONE_TOOLS.map(({ tool }) => tool),
    ...MORE_TOOLS,
  ]);
  expect([...editorTools].filter((tool) => !reached.has(tool))).toEqual([]);
  expect(phoneTool('draw')).toBe('highlight');
  expect(phoneTool('stamp')).toBe('more');
  expect(phoneTool('select')).toBeUndefined();
});
