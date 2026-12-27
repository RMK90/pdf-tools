import { expect, test } from 'vitest';
import { publishedTools } from './published.ts';
import { tools } from './registry.ts';

const held = (id: string) =>
  tools.map((tool) => (tool.id === id ? { ...tool, stagingOnly: true as const } : tool));

test('a tool for staging only is not on the public site, and no other tool leads to it', () => {
  const shown = publishedTools(held('redact'), 'production');
  expect(shown).toHaveLength(tools.length - 1);
  expect(shown.map(({ id }) => id)).not.toContain('redact');
  expect(shown.flatMap(({ related, next }) => [...related, ...next])).not.toContain('redact');
});

test.each(['development', 'staging'] as const)('%s has every tool', (siteEnv) => {
  const all = held('redact');
  expect(publishedTools(all, siteEnv)).toBe(all);
});

test('every tool of today is public, redact too (D-123)', () => {
  expect(publishedTools(tools, 'production').map(({ id }) => id)).toEqual(
    tools.map(({ id }) => id),
  );
});

test('the pages for ID photos are on staging alone until their texts are read', () => {
  const pagesOf = (siteEnv: 'staging' | 'production') =>
    publishedTools(tools, siteEnv).flatMap(({ variants = [] }) =>
      variants.filter(({ idPhoto }) => idPhoto !== undefined).map(({ id }) => id),
    );
  expect(pagesOf('staging')).toEqual(['id-photo', 'us-visa', 'dv-lottery', 'photo-signature']);
  expect(pagesOf('production')).toEqual([]);
  const crop = publishedTools(tools, 'production').find(({ id }) => id === 'crop-image');
  expect(crop).not.toHaveProperty('variantsAre');
});
