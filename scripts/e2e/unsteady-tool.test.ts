import { publishedTools, tools, type ToolDefinition } from '@pdf-tools/tools';
import { expect, test } from 'vitest';
import { specFiles } from './choose.ts';
import { isAboutPublic } from './unsteady-tool.ts';

/** With these on staging alone: a tool, or a page of one. */
const waiting = (...ids: string[]): readonly ToolDefinition[] => {
  const held = <One extends { readonly id: string; stagingOnly?: true }>(
    one: One,
    name: string,
  ) => {
    const copy = { ...one };
    delete copy.stagingOnly;
    return ids.includes(name) ? { ...copy, stagingOnly: true as const } : copy;
  };
  return tools.map((tool) => ({
    ...held(tool, tool.id),
    ...(tool.variants && {
      variants: tool.variants.map((one) => held(one, `${tool.id}/${one.id}`)),
    }),
  }));
};
const counts = (file: string, ...ids: string[]) => {
  const all = waiting(...ids);
  return isAboutPublic(`${file}.spec.ts › a title`, all, publishedTools(all, 'production'));
};

test('a test of a tool that waits on staging says nothing about the public site', () => {
  for (const file of ['edit-pdf', 'edit-pdf-reader']) {
    expect(counts(file, 'edit-pdf')).toBe(false);
    expect(counts(file)).toBe(true);
  }
  expect(counts('scan-to-excel', 'pdf-to-excel/scan')).toBe(false);
  expect(counts('scan-to-excel')).toBe(true);
  expect(counts('pdf-to-excel', 'pdf-to-excel/scan')).toBe(true);
});

test('in doubt it counts: a file about several tools, about none, or one that nobody knows', () => {
  for (const file of ['page-tools', 'workspace', 'real-files', 'edit', 'new', 'edit-pdfs'])
    expect(counts(file, 'edit-pdf')).toBe(true);
  expect(isAboutPublic('no file at all', tools, [])).toBe(true);
});

test('the longest name that fits is the tool of a file', () => {
  expect(counts('compress-image-more', 'compress')).toBe(true);
  expect(counts('compress-image-more', 'compress-image')).toBe(false);
});

test('the pages that have a test file of their own are there', () => {
  const files = specFiles().map((name) => name.replace('.spec.ts', ''));
  for (const [file, page] of [
    ['scan-to-word', 'pdf-to-word/scan'],
    ['scan-to-excel', 'pdf-to-excel/scan'],
  ] as const) {
    expect(files).toContain(file);
    expect(counts(file, page)).toBe(false);
  }
});
