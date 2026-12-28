import * as mupdf from 'mupdf';
import { describe, expect, it, test } from 'vitest';
import { PdfBuilder } from '../../../../fixtures/builder.ts';
import { boxedCases, boxedPdf } from '../../../../fixtures/boxed.ts';
import { bytesSource, createMupdfEngine } from '../node.ts';
import { joinedStrings } from './strings.ts';

const engine = createMupdfEngine();

interface Placed {
  readonly text: string;
  readonly x: number;
  readonly y: number;
}
/** Letters that the file draws, with where each begins. Spaces are left out: readers guess them too. */
function placed(file: Uint8Array): Placed[] {
  const document = mupdf.Document.openDocument(file, 'application/pdf');
  const page = document.loadPage(0);
  const letters: Placed[] = [];
  page.toStructuredText('preserve-whitespace').walk({
    onChar(text, [x, y]) {
      if (text.trim() !== '') letters.push({ text, x, y });
    },
  });
  document.destroy();
  return letters;
}
async function redacted(file: Uint8Array, from: number, to: number, top: number, bottom: number) {
  const box = {
    x: from / 595,
    y: top / 842,
    width: (to - from) / 595,
    height: (bottom - top) / 842,
  };
  const id = engine.open(bytesSource(file));
  const result = engine.redact(id, [{ page: 0, box }], { colour: 'black' });
  if (result.outcome === 'refused') throw new Error(result.reason);
  return new Uint8Array(await result.file.arrayBuffer());
}
/** Letters of the first that are not where they were in the second. */
const missing = (from: readonly Placed[], now: readonly Placed[]) =>
  from.filter(
    ({ text, x, y }) =>
      !now.some(
        (one) => one.text === text && Math.abs(one.x - x) < 0.05 && Math.abs(one.y - y) < 0.05,
      ),
  );

const settings = {
  plain: '',
  'spaced letters': '3 Tc',
  narrow: '60 Tz',
  'spaced words, raised': '6 Tw 4 Ts',
  'all of them': '2 Tc 6 Tw 70 Tz',
} as const;
const lines = {
  'one string': '(ab cd ef gh) Tj (ij kl) Tj',
  kerned: '[(ab cd)-300( ef)120( gh)-50] TJ (ij kl) Tj',
  'on a new line': "20 TL 0 20 Td (ab cd ef gh) ' (ij kl) Tj",
} as const;
const cases = Object.entries(settings).flatMap(([setting, before]) =>
  Object.entries(lines).map(([kind, line]) => ({ name: `${kind}, ${setting}`, before, line })),
);

describe.each(cases)('the rest of a line: $name', ({ before, line }) => {
  const pdf = new PdfBuilder();
  pdf.addPage({ content: `BT /F 20 Tf 60 500 Td ${before} ${line} ET` });
  const file = pdf.build();
  const all = placed(file);
  const at = (text: string) => all.find((one) => one.text === text)?.x ?? 0;

  it.each([
    ['one letter', 'c', 'd'],
    ['a word and the space behind it', 'c', 'e'],
    ['a word and the space before it', 'b', 'd'],
  ])('stays where it is when %s goes', async (_what, first, next) => {
    // Up to the letter behind it, and from behind the letter before it.
    const isBefore = first === 'b';
    const from = isBefore ? at('b') + 13 : at(first) - 0.5;
    const to = at(next) - (isBefore ? -12 : 0.5);
    const bytes = await redacted(file, from, to, 320, 350);
    const now = placed(bytes);
    const stays = all.filter(({ x }) => x < from - 12 || x > to);
    expect(missing(stays, now)).toEqual([]);
    expect(now.length).toBeLessThan(all.length);
  });
});

test.each(boxedCases)('in a font with two bytes for a letter: $name', async (one) => {
  const { bytes: file } = boxedPdf(one);
  const all = placed(file);
  const [middle] = [...all].sort((a, b) => a.y - b.y).slice(Math.floor(all.length / 2));
  if (middle === undefined) throw new Error('No letters');
  const bytes = await redacted(file, middle.x + 1, middle.x + 2, middle.y - 4, middle.y - 2);
  const line = all.filter(
    ({ y, x }) => Math.abs(y - middle.y) < 0.1 && Math.abs(x - middle.x) > 15,
  );
  expect(line.length).toBeGreaterThan(0);
  expect(missing(line, placed(bytes))).toEqual([]);
});

test('strings that follow one another are one again, and say the same', () => {
  const join = (text: string) =>
    Buffer.from(joinedStrings(Buffer.from(text, 'latin1'))).toString('latin1');
  expect(join('BT (a)Tj (b)Tj 5 0 TD (c)Tj ET')).toBe('BT (ab)Tj 5 0 TD (c)Tj ET');
  expect(join('[(a)-20(b)]TJ (c)Tj')).toBe('[(a)-20(bc)]TJ');
  expect(join('(\\()Tj (\\\\)Tj <00>Tj (5)Tj')).toBe('<285c0035>Tj');
  const same = 'BT (ab)Tj 1 0 TD [(a)5(b)]TJ ET';
  expect(join(same)).toBe(same);
});
