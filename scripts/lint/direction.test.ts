import { describe, expect, test } from 'vitest';
import { findPhysicalDirections } from './direction.ts';

const found = (source: string, file = 'a.astro') =>
  findPhysicalDirections(source, file).map((problem) => problem.text);
const words = (text: string) => text.trim().split(/\s+/);

describe('class names', () => {
  test.each(
    words(`
      ml-4 mr-auto pl-2 pr-[3px] -ml-1 scroll-ml-2 scroll-pr-2
      left-0 right-1/2 left-auto left-[10px] -right-2 right-(--gap) left-px
      text-left text-right float-left float-right clear-left clear-right
      rounded-l rounded-r-lg rounded-tl-md rounded-br border-l border-r-2
      origin-left origin-top-right object-left bg-right bg-left-top
      bg-gradient-to-r bg-linear-to-tl
    `),
  )('reports %s', (name) => {
    expect(found(`<p class="flex ${name} block">`)).toEqual([name]);
  });

  test.each([
    ['md:hover:ml-4', 'ml-4'],
    ['ml-4!', 'ml-4'],
    ['!pr-1', 'pr-1'],
    ['rtl:left-0', 'left-0'],
  ])('reports %s behind a variant or modifier', (name, expected) => {
    expect(found(`<p class="${name}">`)).toEqual([expected]);
  });

  test.each(
    words(`
      ms-4 me-auto ps-2 pe-2 start-0 end-0 text-start text-end rounded-s rounded-lg rounded-se
      border-s border-red-500 border-b float-start mx-2 px-2 inset-x-0 bg-lime-50 bg-linear-to-b
      html-4
    `),
  )('allows %s', (name) => {
    expect(found(`<p class="${name}">`)).toEqual([]);
  });

  test('allows prose', () => {
    expect(found('<p>Works right-to-left, for left-handed users.</p>')).toEqual([]);
  });

  test('checks strings in TypeScript and gives the line', () => {
    const source = "\nconst c = cond ? 'ms-1' : 'ml-1';";
    expect(findPhysicalDirections(source, 'a.ts')).toEqual([{ line: 2, text: 'ml-1' }]);
  });
});

describe('CSS', () => {
  test.each([
    'margin-left: 1px',
    'padding-right: 1px',
    'left: 0',
    'right: 0',
    'border-left: 0',
    'border-right-color: red',
    'border-top-left-radius: 1px',
    'scroll-margin-left: 0',
    'text-align: left',
    'float: right',
    'clear: left',
    'transform-origin: top left',
    'background-position: right 1px top',
    'MARGIN-LEFT: 1px',
  ])('reports %s', (declaration) => {
    expect(found(`a { ${declaration} }`, 'a.css')).toEqual([declaration]);
  });

  test.each([
    'margin-inline-start: 1px',
    'inset-inline-end: 0',
    'text-align: start',
    'border-start-start-radius: 1px',
    'padding: 1px',
    'float: inline-end',
    '--left: 1px',
  ])('allows %s', (declaration) => {
    expect(found(`a { ${declaration} }`, 'a.css')).toEqual([]);
  });

  test('checks @apply', () => {
    expect(found('a { @apply flex ml-2; }', 'a.css')).toEqual(['ml-2']);
  });

  test('checks style blocks and style attributes in Astro files, with lines', () => {
    const source = '<p style="left: 0">x</p>\n<style>\n  p {\n    margin-left: 1px;\n  }\n</style>';
    expect(findPhysicalDirections(source, 'a.astro')).toEqual([
      { line: 1, text: 'left: 0' },
      { line: 4, text: 'margin-left: 1px' },
    ]);
  });
});
