/** Everything that XML 1.0 has no place for, half a pair of surrogates among it. */
const NOT_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

export const escaped = (text: string): string =>
  text
    .replace(NOT_XML, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
export const WORD = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

/** An element with the one attribute that most of them have. */
export const mark = (name: string, value?: string | number): string =>
  value === undefined ? `<w:${name}/>` : `<w:${name} w:val="${String(value)}"/>`;

/** Twentieths of a point, in which Word measures. */
export const twips = (points: number): number => Math.round(points * 20);

/**
 * The parts of an element in the order of the schema (ISO 29500, part 4). Word calls a file with another
 * order damaged, so whoever writes one names its parts and leaves the order to this.
 */
const inOrder =
  <const Names extends readonly string[]>(element: string, names: Names) =>
  (parts: Readonly<Partial<Record<Names[number], string>>>): string => {
    const all = names.map((name: Names[number]) => parts[name] ?? '').join('');
    return all === '' ? '' : `<w:${element}>${all}</w:${element}>`;
  };

const RUN = [
  'rFonts',
  'b',
  'bCs',
  'i',
  'iCs',
  'color',
  'spacing',
  'w',
  'position',
  'sz',
  'szCs',
  'u',
  'rtl',
  'lang',
] as const;
export const runProperties = inOrder('rPr', RUN);
export type RunProperties = Parameters<typeof runProperties>[0];

export const paragraphProperties = inOrder('pPr', [
  'pStyle',
  'keepNext',
  'pageBreakBefore',
  'widowControl',
  'numPr',
  'pBdr',
  'shd',
  'tabs',
  'bidi',
  'spacing',
  'ind',
  'contextualSpacing',
  'jc',
  'outlineLvl',
  'rPr',
  'sectPr',
]);
export type ParagraphProperties = Parameters<typeof paragraphProperties>[0];
