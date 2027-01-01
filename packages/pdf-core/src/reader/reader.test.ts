import { textOf, placedWords } from '@pdf-tools/reading';
import { expect, test } from 'vitest';
import { PdfBuilder } from '../../../../fixtures/builder.ts';
import { fixture } from '../../../../fixtures/index.ts';
import { readerPdf, readerText } from '../../../../fixtures/reader.ts';
import { bytesSource, createMupdfEngine } from '../node.ts';

/** What the editor needs to be a reader, see docs/tools/edit-pdf-reader.md. */
const open = (bytes = readerPdf()) => {
  const engine = createMupdfEngine();
  return { engine, id: engine.open(bytesSource(bytes)) };
};

test('the words of a page come in the order in which they are read, each with its place', () => {
  const { engine, id } = open();
  const first = engine.pageToRead(id, 0);
  expect(textOf(first.text)).toBe(readerText.english.join('\n'));
  const words = placedWords(first.text);
  expect(words.map(({ text }) => text).slice(0, 3)).toEqual(['Reading', 'this', 'page']);
  // The text of the page and the words agree on where each word is in it.
  for (const { from, text } of words) {
    expect(textOf(first.text).slice(from, from + text.length)).toBe(text);
  }
  const [reading, second] = words;
  expect(reading?.box[0]).toBeCloseTo(50, 0);
  expect(second?.box[0]).toBeGreaterThan(reading?.box[2] ?? 0);

  for (const [at, lines] of readerText.arabic.entries()) {
    const { text } = engine.pageToRead(id, 2 + at);
    expect(textOf(text).split('\n')).toEqual(lines.map(({ source }) => source));
    // The first word of an Arabic line is the one at its right.
    const [one, other] = placedWords(text);
    expect(one?.box[0]).toBeGreaterThan(other?.box[0] ?? Infinity);
  }
});

test('a page without text has no words, and that is no mistake', () => {
  const pdf = new PdfBuilder();
  pdf.addPage();
  const { engine, id } = open(pdf.build());
  expect(engine.pageToRead(id, 0).text).toEqual({ lines: [] });
});

test('links lead to a place in the file, or name an address that is safe to show', () => {
  const { engine, id } = open();
  const { links } = engine.pageToRead(id, 0);
  expect(links.map(({ to }) => to)).toEqual([
    { page: 2, share: expect.closeTo(400 / 842, 3) as number },
    { page: 1, share: 0 },
    { address: 'https://example.com/a?b=1' },
    { address: 'mailto:someone@example.com' },
  ]);
  expect(links[0]?.box.map(Math.round)).toEqual([100, 842 - 624, 300, 842 - 600]);
  expect(engine.pageToRead(id, 1).links).toEqual([]);
});

test('the outline is a list with levels, without what leads out of the file', () => {
  const { engine, id } = open();
  expect(engine.outline(id)).toEqual([
    { title: 'Introduction', level: 0, to: { page: 0, share: 0 } },
    {
      title: 'الفصل الأول',
      level: 0,
      to: { page: 2, share: expect.closeTo(400 / 842, 3) as number },
    },
    { title: 'القسم الأول', level: 1, to: { page: 3, share: 0 } },
  ]);
  const plain = open(fixture('plain').make());
  expect(plain.engine.outline(plain.id)).toEqual([]);
});

test('the text of many pages comes in parts, as much as there is time for', () => {
  const { engine, id } = open();
  const parts: string[] = [];
  let from = 0;
  let calls = 0;
  while (from < 4) {
    const { texts, next } = engine.textsFrom(id, from, 0);
    expect(next).toBe(from + texts.length);
    parts.push(...texts);
    from = next;
    calls++;
  }
  // At least one page each time, whatever the time.
  expect(calls).toBe(4);
  expect(parts).toEqual([0, 1, 2, 3].map((page) => textOf(engine.pageToRead(id, page).text)));
  expect(engine.textsFrom(id, 0, 60_000).texts).toEqual(parts);
});
