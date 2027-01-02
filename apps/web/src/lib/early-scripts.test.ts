import { expect, test } from 'vitest';
import { withEarlyScripts } from './early-scripts.ts';

const script = (name: string) => `<script type="module" src="/_astro/${name}"></script>`;
const files: Readonly<Record<string, string>> = {
  'page.js': 'import"./tool.js";',
  'tool.js':
    'import{a as b}from"./window.js";import"./words.js";const later=()=>import("./later.js");',
  'window.js': 'export{a};import"./words.js"',
  'words.js': 'const said="from ./nothing.js"',
  'search.js': "import { x } from './window.js'",
};
const codeOf = (name: string) => {
  const code = files[name];
  if (code === undefined) throw new Error(`No file ${name}`);
  return code;
};

test('names all that a script imports, each file once and before who needs it', () => {
  const html = `<p>1</p>${script('page.js')}<p>2</p>${script('search.js')}`;
  expect(withEarlyScripts(html, codeOf)).toBe(
    `<p>1</p>${['words.js', 'window.js', 'tool.js', 'page.js'].map(script).join('')}<p>2</p>${script('search.js')}`,
  );
});

test('leaves a page alone whose scripts import nothing', () => {
  const html = `<head></head>${script('words.js')}<script type="application/ld+json">{}</script>`;
  expect(withEarlyScripts(html, codeOf)).toBe(html);
});
