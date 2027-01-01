import { readFileSync } from 'node:fs';
import { tasks } from '@pdf-tools/tools';
import postcss, { type Rule } from 'postcss';
import { expect, test } from 'vitest';
import { contrast } from './contrast.ts';

const css = postcss.parse(
  readFileSync(new URL('../../packages/ui/src/tokens.css', import.meta.url), 'utf8'),
);

/** The colours that the rules of a selector set, inside a media query or outside of any. */
function coloursOf(selector: string, media?: string): Record<string, string> {
  const colours: Record<string, string> = {};
  css.walkRules((rule: Rule) => {
    const { parent } = rule;
    const query = parent?.type === 'atrule' ? (parent as postcss.AtRule).params : undefined;
    if (rule.selector !== selector || query !== media) return;
    rule.walkDecls(/^--/, ({ prop, value }) => {
      if (value.startsWith('#')) colours[prop.slice(2)] = value;
    });
  });
  return colours;
}

const light = coloursOf(':root');
const dark = { ...light, ...coloursOf(':root', '(prefers-color-scheme: dark)') };
const top = { ...light, ...coloursOf("[data-zone='top']") };

test('contrast follows the formula of WCAG', () => {
  expect(contrast('#ffffff', '#000000')).toBeCloseTo(21);
  expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
  expect(() => contrast('red', '#ffffff')).toThrow(/red/);
});

test('the top of a page looks as in the dark, whatever the colour scheme', () => {
  expect(top).toEqual(dark);
});

const grounds = ['background', 'surface', 'surface-raised'];
const pairs: readonly (readonly [string, readonly string[], number])[] = [
  ...['text', 'text-muted', 'heading'].map(
    (name) => [name, [...grounds, 'surface-pressed'], 4.5] as const,
  ),
  ...['link', 'danger', 'warning', 'success'].map((name) => [name, grounds, 4.5] as const),
  // The accent also draws the focus ring. Borders of controls: WCAG 1.4.11.
  ...['accent', 'border-control'].map((name) => [name, grounds, 3] as const),
  ['on-accent', ['accent', 'accent-strong'], 4.5],
  ['on-paper', ['paper', 'paper-field'], 4.5],
  ...['paper-mark', 'paper-danger'].map((name) => [name, ['paper', 'paper-field'], 3] as const),
];

for (const [scheme, colours] of Object.entries({ light, dark, top })) {
  const ratio = (first: string, second: string) =>
    contrast(colours[first] ?? `missing ${first}`, colours[second] ?? `missing ${second}`);

  test.each(pairs)(`${scheme}: %s can be read on %j`, (name, on, least) => {
    for (const ground of on) {
      expect(ratio(`color-${name}`, `color-${ground}`), ground).toBeGreaterThanOrEqual(least);
    }
  });

  test.each(tasks.map(({ group }) => group))(
    `${scheme}: the colours of the group %s can be read`,
    (group) => {
      expect(ratio(`group-${group}-text`, `group-${group}-tint`)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(`group-${group}-text`, 'color-surface')).toBeGreaterThanOrEqual(4.5);
      // The icon of a tool in its row on the home page, also under the pointer.
      expect(ratio(`group-${group}-text`, 'color-surface-raised')).toBeGreaterThanOrEqual(3);
      expect(ratio('color-on-group', `group-${group}-solid`)).toBeGreaterThanOrEqual(4.5);
    },
  );

  test.each([0, 1, 2, 3, 4, 5, 6, 7])(`${scheme}: part %i of a split can be told`, (part) => {
    expect(ratio('color-on-accent', `part-${String(part)}`)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(`part-${String(part)}`, 'color-surface')).toBeGreaterThanOrEqual(3);
  });
}
