import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { canChangeSpeed, speedPaths } from './speed.ts';

test.each([
  ['the engine', ['packages/pdf-core/src/thumbnails.ts']],
  ['the work of a tool', ['docs/sessions/S1.md', 'apps/tool-frame/src/operations.ts']],
  ['the grid of pages', ['packages/ui/src/page-grid.tsx']],
  ['the viewer', ['packages/ui/src/viewer.tsx']],
  ['a benchmark', ['scripts/bench/ui.ts']],
  ['the version of a package', ['pnpm-lock.yaml']],
  ['nothing, which says that the list is wrong', []],
])('measured: %s', (_name, files) => {
  expect(canChangeSpeed(files)).toBe(true);
});

test.each([
  ['texts', ['packages/i18n/src/content/merge.ts']],
  ['a page of the site', ['apps/web/src/components/ToolPage.astro']],
  ['tests', ['e2e/merge.spec.ts', 'live/http.spec.ts']],
])('not measured: %s', (_name, files) => {
  expect(canChangeSpeed(files)).toBe(false);
});

test('every place on the list exists', () => {
  expect(speedPaths.filter((place) => !existsSync(place))).toEqual([]);
});
