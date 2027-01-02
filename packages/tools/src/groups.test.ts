import { expect, test } from 'vitest';
import { groupByTask, tasks } from './groups.ts';
import { hasNewHome, NEW_SITE_WAITS } from './new-site.ts';
import { publishedTools } from './published.ts';
import { tools } from './registry.ts';

test('every tool is in one group by task, and no group names a tool that is not there', () => {
  const ids = tasks.flatMap((task) => task.tools);
  expect(ids.toSorted()).toEqual(tools.map(({ id }) => id).toSorted());
  expect(tasks).toHaveLength(8);
});

test('where the new home page is, the tools have their groups by task, in that order', () => {
  const shown = publishedTools(tools, 'staging');
  const grouped = groupByTask(shown, ({ id }) => id);
  expect(
    grouped.map(({ group, tools: own }) => ({ group, tools: own.map(({ id }) => id) })),
  ).toEqual(tasks);
});

test.runIf(NEW_SITE_WAITS)('the public site keeps its groups and has no editor yet', () => {
  expect(hasNewHome('production')).toBe(false);
  const today = new Map(tools.map(({ id, group }) => [id, group]));
  const shown = publishedTools(tools, 'production');
  expect(shown.map(({ id, group }) => [id, group])).toEqual(
    shown.map(({ id }) => [id, today.get(id)]),
  );
  expect(shown.some(({ id }) => id === 'edit-pdf')).toBe(false);
});
