import { expect, test } from 'vitest';
import { groups, groupTools } from './groups.ts';
import { tools } from './registry.ts';

test('every tool leads on to three to five others, and every tool can be reached', () => {
  for (const { id, related } of tools) {
    expect([id, related.length >= 3 && related.length <= 5]).toEqual([id, true]);
  }
  const reached = new Set(tools.flatMap(({ related }) => related));
  expect(tools.map(({ id }) => id).filter((id) => !reached.has(id))).toEqual([]);
});

test('the home page has every tool once, in groups that are not empty', () => {
  const grouped = groupTools(tools);
  expect(grouped.map(({ group }) => group)).toEqual(groups);
  expect(grouped.flatMap(({ tools: inside }) => inside).toSorted(byId)).toEqual(
    tools.toSorted(byId),
  );
});

test('a group without tools is left out', () => {
  expect(
    groupTools(tools.filter(({ group }) => group !== 'edit')).map(({ group }) => group),
  ).toEqual(groups.filter((group) => group !== 'edit'));
});

const byId = (one: { id: string }, other: { id: string }) => one.id.localeCompare(other.id);
