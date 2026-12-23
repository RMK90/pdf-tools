import {
  legalValues,
  type LegalContent,
  type LegalSection,
  type LegalText,
  type LegalValue,
} from './types.ts';

/** A text in pieces: words as they are, and the values to fill in between them. */
export function splitLegal(text: string): (string | { readonly value: LegalValue })[] {
  return text
    .split(/(\{\w+\})/)
    .filter((piece) => piece !== '')
    .map((piece) => {
      const name = /^\{(\w+)\}$/.exec(piece)?.[1];
      const value = legalValues.find((known) => known === name);
      if (name !== undefined && value === undefined) throw new Error(`Unknown value {${name}}`);
      return value === undefined ? piece : { value };
    });
}

/** Compares the legal pages of every language with the first one. A line for each problem. */
export function checkLegal(
  content: Readonly<Record<string, LegalContent>>,
  locales: readonly string[],
): string[] {
  return Object.entries(content).flatMap(([id, byLocale]) => {
    const reference = byLocale[locales[0] ?? ''];
    return locales.flatMap((locale) => {
      const text = byLocale[locale];
      if (text === undefined || reference === undefined) return [`${id} (${locale}): is missing`];
      return checkText(text, reference).map((problem) => `${id} (${locale}): ${problem}`);
    });
  });
}

function checkText(text: LegalText, reference: LegalText): string[] {
  const blank = (['title', 'description', 'h1', 'intro'] as const)
    .filter((field) => text[field].trim() === '')
    .map((field) => `"${field}" is blank`);
  const ids = idsOf(text);
  if (ids !== idsOf(reference)) {
    return [...blank, `has the sections ${ids}, expected ${idsOf(reference)}`];
  }
  return [
    ...blank,
    ...text.sections.flatMap((section, at) => checkSection(section, reference.sections[at])),
  ];
}

function checkSection(section: LegalSection, reference: LegalSection = section): string[] {
  const texts = [section.heading, ...section.body.flat()];
  const problem = (what: string) => [`section "${section.id}" ${what}`];
  if (texts.some((text) => text.trim() === '')) return problem('has a blank text');
  const values = valuesOf(section);
  const unknown = values.find((value) => !legalValues.some((known) => known === value));
  if (unknown !== undefined) return problem(`has the unknown value {${unknown}}`);
  if (shapeOf(section) !== shapeOf(reference)) return problem('is built in another way');
  const expected = valuesOf(reference);
  if (values.join() !== expected.join()) {
    return problem(`has the values [${values.join(', ')}], expected [${expected.join(', ')}]`);
  }
  return [];
}

const idsOf = ({ sections }: LegalText) => sections.map(({ id }) => id).join(', ');
const shapeOf = ({ body }: LegalSection) =>
  body.map((block) => (typeof block === 'string' ? 'text' : block.length)).join();
const valuesOf = ({ body }: LegalSection) =>
  [
    ...new Set(
      [
        ...body
          .flat()
          .join(' ')
          .matchAll(/\{(\w+)\}/g),
      ].map(([, name]) => name ?? ''),
    ),
  ].sort();
