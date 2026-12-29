import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { arabicLines, generateArabicPdf } from '../../../fixtures/arabic.ts';
import { collect } from '../../../fixtures/pdf.ts';
import { countErrors } from '../../../scripts/arabic/cer.ts';
import { documents, truthOf } from '../../../scripts/competitor/documents.ts';
import { drawDocument } from '../../../scripts/competitor/draw.ts';
import { lettersOf } from '../../pdf-core/src/text/letters.ts';
import { readPage, textOf } from '../src/index.ts';
import type { Letter } from '../src/letter.ts';

/**
 * How many letters and words come out wrong, in per cent (docs/tools/pdf-to-text.md). The limits are
 * what the rules reach today: a change that makes one worse has to say why. The second unseen set had
 * 0.1% and 0.7% on its first run, before anything was changed because of it.
 */
interface Sample {
  readonly name: string;
  readonly truth: string;
  readonly letters: readonly Letter[];
}
type Captured = readonly [string, number, number, number, number, 0 | 1];

function captured(file: string): Sample[] {
  const path = new URL(`evidence/${file}.json`, import.meta.url);
  const all = JSON.parse(readFileSync(path, 'utf8')) as {
    name: string;
    truth: string;
    letters: Captured[];
  }[];
  return all.map(({ name, truth, letters }) => ({
    name,
    truth,
    letters: letters.map(([text, left, right, baseline, size, isFirst]) => ({
      text,
      left: left / 100,
      right: right / 100,
      top: (baseline - size) / 100,
      bottom: baseline / 100,
      baseline: baseline / 100,
      size: size / 100,
      turn: 0,
      isFirst: isFirst === 1,
    })),
  }));
}

const drawn = (name: string, truth: string, bytes: Uint8Array): Sample => ({
  name,
  truth,
  letters: lettersOf(mupdf.Document.openDocument(bytes, 'application/pdf').loadPage(0)),
});

const sets: [name: string, samples: () => Sample[], letters: number, words: number][] = [
  [
    'files of our own',
    () =>
      documents
        .filter(({ scan }) => scan === undefined)
        .map((own) => drawn(own.about, truthOf(own), drawDocument(own))),
    0.8,
    1.4,
  ],
  ['printed by Chromium', () => captured('chromium-own-font'), 0.9, 1.8],
  [
    'as old software writes',
    () =>
      (['letters', 'presentation'] as const).map((kind) =>
        drawn(
          kind,
          arabicLines.map(({ source }) => source).join('\n'),
          collect(generateArabicPdf(arabicLines, kind)),
        ),
      ),
    1,
    5.9,
  ],
  ['unseen, first set', () => captured('unseen-first'), 0.3, 1.4],
  ['unseen, second set', () => captured('unseen-second'), 0.1, 0.7],
  ['unseen, third set', () => captured('unseen-third'), 0, 0.1],
  ['Persian and Urdu', () => captured('other-languages'), 1.8, 8.5],
];

describe('wrong letters and words', () => {
  test.each(sets)('%s', (name, samples, letters, words) => {
    const sum = { characters: 0, characterErrors: 0, words: 0, wordErrors: 0 };
    for (const sample of samples()) {
      const text = textOf(readPage(sample.letters));
      const counts = countErrors(sample.truth, text);
      if (counts === undefined) throw new Error('Too long to compare');
      for (const key of Object.keys(sum) as (keyof typeof sum)[]) sum[key] += counts[key];
      if (process.env.SHOW === name && counts.characterErrors > 0)
        console.log(`<<< ${sample.name}\n${sample.truth}\n===\n${text}\n>>>`);
    }
    const share = (errors: number, all: number) => Math.round((1000 * errors) / all) / 10;
    const found = [share(sum.characterErrors, sum.characters), share(sum.wordErrors, sum.words)];
    if (process.env.SHOW !== undefined) console.log(name, ...found);
    expect(found[0]).toBeLessThanOrEqual(letters);
    expect(found[1]).toBeLessThanOrEqual(words);
  });
});
