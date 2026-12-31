import { bytesSource, createMupdfEngine, readText } from '@pdf-tools/pdf-core/node';
import { wordsOf, type Sample } from './samples.ts';

/** Vowel marks and the signs around words are left out of the count. */
const bare = (word: string) => word.normalize('NFKC').replace(/[\p{M}\p{P}]/gu, '');

/** The words of a sample, and those that our "pdf-to-text" does not read in its file. */
export function readBack(file: Uint8Array, sample: Sample) {
  const engine = createMupdfEngine();
  const left = readText(engine, engine.open(bytesSource(file)))
    .pages.join(' ')
    .split(/\s+/)
    .map(bare);
  engine.closeAll();
  const words = wordsOf(sample).map(bare).filter(Boolean);
  const missing = words.filter((word) => {
    const at = left.indexOf(word);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
  return { words, missing };
}
