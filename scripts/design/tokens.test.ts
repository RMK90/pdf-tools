import { readFileSync } from 'node:fs';
import { groups } from '@pdf-tools/tools';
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

  // The parts (docs/design/parts.md), by what they lie on. First on a card.
  ['text', ['track', 'track-chosen', 'ground'], 4.5],
  ['text-muted', ['track', 'ground'], 4.5],
  ['tool', ['surface', 'surface-raised', 'surface-pressed', 'track', 'background'], 4.5],
  ['on-selected', ['selected', 'surface', 'track-chosen'], 4.5],
  ['link', ['track-chosen'], 4.5],
  ['accent-strong', ['surface', 'surface-pressed'], 4.5],
  ['danger', ['surface-pressed'], 4.5],
  ['on-danger', ['danger', 'danger-strong'], 4.5],
  ['accent', ['track', 'track-chosen', 'ground', 'surface-pressed', 'selected'], 3],
  // On the app bar and the top of the home page.
  ['on-night', ['night', 'night-raised', 'night-pressed', 'night-line'], 4.5],
  ['on-night-soft', ['night', 'night-raised', 'night-pressed', 'night-line'], 4.5],
  // Off, which may be weaker, and can still be read.
  ['on-night-off', ['night', 'night-raised', 'night-pressed', 'floating'], 4.5],
  ['night-action', ['night', 'night-raised', 'night-pressed'], 4.5],
  ['on-night-action', ['night-action', 'night-action-strong'], 4.5],
  ['night-danger', ['night', 'night-raised', 'night-pressed'], 4.5],
  ['night-control', ['night', 'night-raised'], 3],
  ['night-action-strong', ['night', 'night-raised', 'night-pressed', 'night-line'], 3],
  // On what floats over a page.
  ['on-floating', ['floating', 'floating-pressed'], 4.5],
  ['on-night-soft', ['floating', 'floating-pressed'], 4.5],
  ['night-action', ['floating'], 4.5],
  ['night-action', ['floating-pressed'], 3],
  ['night-danger', ['floating', 'floating-pressed'], 4.5],
  ['night-control', ['floating'], 3],
  ['night-action-strong', ['floating', 'floating-pressed'], 3],
];

test('words on the chip that floats over a page can be read, whatever is below it', () => {
  // Over white paper it is at its lightest: 0.82 of it, and the rest white.
  const veil = [17, 24, 39].map((part) => Math.round(part * 0.82 + 255 * 0.18));
  const ground = `#${veil.map((part) => part.toString(16).padStart(2, '0')).join('')}`;
  const css = readFileSync(new URL('../../packages/ui/src/tokens.css', import.meta.url), 'utf8');
  expect(css).toContain('--color-floating-veil: rgb(17 24 39 / 0.82);');
  expect(contrast('#ffffff', ground)).toBeGreaterThanOrEqual(4.5);
});

for (const [scheme, colours] of Object.entries({ light, dark, top })) {
  const ratio = (first: string, second: string) =>
    contrast(colours[first] ?? `missing ${first}`, colours[second] ?? `missing ${second}`);

  test.each(pairs)(`${scheme}: %s can be read on %j`, (name, on, least) => {
    for (const ground of on) {
      expect(ratio(`color-${name}`, `color-${ground}`), ground).toBeGreaterThanOrEqual(least);
    }
  });

  test.each([...groups, 'images', 'files'])(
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
