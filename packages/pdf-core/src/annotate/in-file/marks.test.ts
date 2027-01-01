import { describe, expect, test } from 'vitest';
import { dateOf, plainOf } from './words.ts';
import { recoloured } from './recolour.ts';

const bytes = (text: string) => new TextEncoder().encode(text);
const text = (content: Uint8Array | undefined) =>
  content === undefined ? undefined : new TextDecoder().decode(content);

test('dates are read with as much as a file says', () => {
  expect(dateOf("D:20240517093000+02'00'")).toBe('2024-05-17T09:30:00+02:00');
  expect(dateOf('D:20240517093000Z')).toBe('2024-05-17T09:30:00Z');
  expect(dateOf('D:20240517093000-0330')).toBe('2024-05-17T09:30:00-03:30');
  expect(dateOf('D:2024')).toBe('2024-01-01T00:00:00Z');
  expect(dateOf('20240517')).toBe('2024-05-17T00:00:00Z');
  expect(dateOf('D:20241399')).toBeUndefined();
  expect(dateOf('yesterday')).toBeUndefined();
});

test('a text with a look of its own gives its words', () => {
  expect(
    plainOf(
      '<?xml version="1.0"?><body xmlns="http://www.w3.org/1999/xhtml"><p dir="ltr"><span style="color:#F00">One &amp; two</span></p><p>&#x645;&#1585;</p></body>',
    ),
  ).toBe('One & two\nمر');
  expect(plainOf('1 &lt; 2<br/>&bogus; &#0;')).toBe('1 < 2\n&bogus;');
});

describe('another colour', () => {
  const from = [1, 0.819, 0] as const;
  const to = [0, 0.5, 1] as const;
  test('goes where the old one was, and nowhere else', () => {
    expect(
      text(recoloured(bytes('q 1 0.81961 0 rg 0 0 5 5 re f 0 G (1 .819 0 rg) Tj Q'), from, to)),
    ).toBe('q 0 0.5 1 rg 0 0 5 5 re f 0 G (1 .819 0 rg) Tj Q');
    expect(text(recoloured(bytes('/DeviceRGB CS 1 .82 0 SC 1 w'), from, to))).toBe(
      '/DeviceRGB CS 0 0.5 1 RG 1 w',
    );
    expect(text(recoloured(bytes('0 0 0 0 k 1 g'), [1, 1, 1], to))).toBe('0 0.5 1 rg 0 0.5 1 rg');
  });
  test('is not made up where the old one is not named', () => {
    expect(recoloured(bytes('/Pattern cs /P1 scn 0 g'), from, to)).toBeUndefined();
  });
});
