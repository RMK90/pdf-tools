import { expect, test } from 'vitest';
import { publishedTools } from './published.ts';
import { tools } from './registry.ts';

const held = (id: string) =>
  tools.map((tool) => ({
    ...tool,
    ...(tool.id === id ? { stagingOnly: true as const } : {}),
    ...(tool.id === 'merge' ? { before: [id] } : {}),
  }));

test('a tool for staging only is not on the public site, and no other tool leads to it', () => {
  const shown = publishedTools(held('redact'), 'production');
  expect(shown).toHaveLength(publishedTools(tools, 'production').length - 1);
  expect(shown.map(({ id }) => id)).not.toContain('redact');
  const others = shown.flatMap(({ related, next, before = [] }) => [
    ...related,
    ...next,
    ...before,
  ]);
  expect(others).not.toContain('redact');
});

test.each(['development', 'staging'] as const)('%s has every tool', (siteEnv) => {
  const all = held('redact');
  expect(publishedTools(all, siteEnv)).toBe(all);
});

test('every tool is public but those that wait on staging', () => {
  const shown = publishedTools(tools, 'production').map(({ id }) => id);
  expect(tools.map(({ id }) => id).filter((id) => !shown.includes(id))).toEqual([
    'pdf-to-excel',
    'ocr',
  ]);
});

test('two public tools at least lead to each of the ZIP tools', () => {
  const shown = publishedTools(tools, 'production');
  for (const id of ['zip', 'unzip'])
    expect(shown.filter(({ related }) => related.includes(id)).length).toBeGreaterThan(1);
});

test('no result goes on to a tool that has to load a language before it has a file', () => {
  const waits = tools.filter(({ run }) => run.recognises === true).map(({ id }) => id);
  expect(waits).toEqual(['ocr']);
  expect(tools.filter(({ next }) => next.some((id) => waits.includes(id)))).toEqual([]);
});

test('the pages for ID photos are public, and so is the page of their sizes', () => {
  const variants = publishedTools(tools, 'production')
    .flatMap(({ variants: all = [] }) => all)
    .filter(({ idPhoto }) => idPhoto !== undefined);
  expect(variants.map(({ id }) => id)).toEqual([
    'id-photo',
    'us-visa',
    'dv-lottery',
    'photo-signature',
  ]);
  expect(variants.flatMap(({ tables }) => tables?.id ?? [])).toEqual(['photo-sizes']);
});

test('the page that turns scans into Word files waits on staging, and needs the tool that reads them', () => {
  const pagesOf = (all: typeof tools) =>
    publishedTools(all, 'production').find(({ id }) => id === 'pdf-to-word')?.variants;
  expect(tools.find(({ id }) => id === 'pdf-to-word')?.variants?.map(({ id }) => id)).toEqual([
    'scan',
  ]);
  expect(pagesOf(tools)).toBeUndefined();

  // Once a page or a tool is open, its entry says nothing of staging.
  const opened = <T extends object>(one: T): T =>
    Object.fromEntries(Object.entries(one).filter(([name]) => name !== 'stagingOnly')) as T;
  const withPages = tools.map((tool) => ({
    ...tool,
    ...(tool.variants && { variants: tool.variants.map(opened) }),
  }));
  expect(pagesOf(withPages)).toBeUndefined();
  expect(pagesOf(withPages.map(opened))).toHaveLength(1);
});

test('a page of a tool can wait on staging, and takes its page of tables with it', () => {
  const waiting = tools.map((tool) => ({
    ...tool,
    ...(tool.variants && {
      variants: tool.variants.map((one) =>
        one.idPhoto === undefined ? one : { ...one, stagingOnly: true as const },
      ),
    }),
  }));
  const crop = publishedTools(waiting, 'production').find(({ id }) => id === 'crop-image');
  expect(crop).toBeDefined();
  expect(crop).not.toHaveProperty('variants');
  expect(crop).not.toHaveProperty('variantsAre');
});
