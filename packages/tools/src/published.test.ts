import { expect, test } from 'vitest';
import { buildPages } from './pages.ts';
import { publishedTools } from './published.ts';
import { tools } from './registry.ts';

test('redact is on no page of the public site, and no other tool leads to it (D-114)', () => {
  const shown = publishedTools(tools, 'production');
  expect(shown.map(({ id }) => id)).not.toContain('redact');
  expect(shown.flatMap(({ related }) => related)).not.toContain('redact');
  const paths = buildPages(shown, ['en', 'ar']).map(({ path }) => path);
  expect(paths.filter((path) => /redact|حذف-نص/.test(path))).toEqual([]);
  expect(shown).toHaveLength(tools.length - 1);
});

test('without it every tool still leads on to three others, and can be reached', () => {
  const shown = publishedTools(tools, 'production');
  expect(shown.filter(({ related }) => related.length < 3).map(({ id }) => id)).toEqual([]);
  const reached = new Set(shown.flatMap(({ related }) => related));
  expect(shown.filter(({ id }) => !reached.has(id)).map(({ id }) => id)).toEqual([]);
});

test.each(['development', 'staging'] as const)('%s has every tool', (siteEnv) => {
  expect(publishedTools(tools, siteEnv)).toBe(tools);
});
