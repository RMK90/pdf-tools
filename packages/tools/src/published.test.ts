import { expect, test } from 'vitest';
import { labelsFor, pageFor, toolContent } from '@pdf-tools/i18n';
import { optionFields, optionNames } from './fields.ts';
import { frameTexts, frameTools } from './frame.ts';
import { publishedTools } from './published.ts';
import { tools } from './registry.ts';
import type { ToolDefinition } from './types.ts';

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

test('every tool is public, and so is every page of a tool, that for scans among them', () => {
  const pagesOf = (all: readonly ToolDefinition[]) =>
    all.flatMap(({ id, variants = [] }) => [id, ...variants.map((one) => `${id}/${one.id}`)]);
  const shown = pagesOf(publishedTools(tools, 'production'));
  expect(pagesOf(tools).filter((id) => !shown.includes(id))).toEqual([]);
  expect(shown).toEqual(expect.arrayContaining(['ocr', 'pdf-to-word/scan']));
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

test('the page that turns scans into Word files needs the tool that reads them', () => {
  const pagesOf = (all: readonly ToolDefinition[]) =>
    publishedTools(all, 'production').find(({ id }) => id === 'pdf-to-word')?.variants;
  expect(pagesOf(tools)?.map(({ id }) => id)).toEqual(['scan']);
  expect(pagesOf(held('ocr'))).toBeUndefined();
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

test('an option can wait on staging: the public tool has neither it nor a word about it', () => {
  const wordIn = (siteEnv: 'staging' | 'production') => {
    const all = publishedTools(tools, siteEnv);
    const tool = all.find(({ id }) => id === 'pdf-to-word');
    if (tool === undefined) throw new Error('No such tool');
    const texts = frameTexts([tool], toolContent, 'en')['pdf-to-word']?.labels;
    return { tool, texts, fields: frameTools([tool], ['en', 'ar'])[0]?.fields };
  };
  const [staging, production] = [wordIn('staging'), wordIn('production')];
  expect(optionFields(staging.tool.options)).toEqual([
    { type: 'choice', name: 'result', choices: ['layout', 'text'], default: 'layout' },
  ]);
  expect(staging.texts?.options['result']?.choices).toEqual({
    layout: 'Keep the layout',
    text: 'Text only',
  });
  expect(staging.texts?.says).toHaveProperty('layout');

  expect(optionNames(production.tool)).toEqual([]);
  expect(production.fields).toEqual([]);
  expect(production.texts?.options).toEqual({});
  expect(JSON.stringify([production.texts, production.tool])).not.toMatch(/layout|Text only|more/);
});

test('the page of a tool says what is true of its options in this build', () => {
  const { page, labels } = toolContent['pdf-to-word'] ?? {};
  if (page === undefined || labels === undefined) throw new Error('No such tool');
  const saysHere = (options: readonly string[]) => pageFor(page.en, labels.en, options);
  expect(saysHere([])).toBe(page.en);
  expect(saysHere(['result']).intro).toContain('Keep the layout');
  expect(saysHere(['result']).title).toBe(page.en.title);
  expect(labelsFor(labels.en, ['other'])).not.toHaveProperty('more');
});
