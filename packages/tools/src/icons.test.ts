import { expect, test } from 'vitest';
import { iconOf, toolIcons } from './icons.ts';
import { tools } from './registry.ts';

const icons = Object.entries(toolIcons);

test('every tool has an icon, and no icon is without its tool', () => {
  expect(Object.keys(toolIcons).sort()).toEqual(tools.map(({ id }) => id).sort());
  expect(() => iconOf('no-such-tool')).toThrow(/no-such-tool/);
});

test('no two icons have the same path', () => {
  const paths = icons.flatMap(([, { path, solid }]) => [path, ...(solid ? [solid] : [])]);
  expect(new Set(paths.map((path) => path.replace(/[\s,]/g, ''))).size).toBe(paths.length);
});

test('an icon that points along the text turns round, and one with letters or numbers never', () => {
  const turning = icons.filter(([, { turns }]) => turns === true).map(([id]) => id);
  expect(turning).toEqual(['merge', 'reorder', 'images-to-pdf', 'pdf-to-images', 'sign']);
  const written = [
    'compress-to-size',
    'pdf-to-text',
    'pdf-to-word',
    'ocr',
    'repair-arabic',
    'add-text',
    'page-numbers',
    'bates',
  ];
  for (const id of written) expect(iconOf(id).turns, id).toBeUndefined();
});
