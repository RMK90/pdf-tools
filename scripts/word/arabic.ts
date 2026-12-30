import { fork } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { bytesSource, createMupdfEngine } from '../../packages/pdf-core/src/node.ts';
import { readPagesOf } from '../../packages/pdf-core/src/docx/read/pages.ts';
import { numbersIn, rightNumbers, rightWords, wordsIn } from '../public-files/arabic-words.ts';

/**
 * How much of nine checked Arabic paragraphs is right in our Word files: their words, and their numbers with
 * signs, on the page they belong to. With the text alone, and with the layout.
 *
 *   ARABIC_WORDS=<ref.json> node scripts/word/arabic.ts
 */
const { ARABIC_WORDS = 'arabic-check/s37/ref.json', PUBLIC_FILES = 'public-files' } = process.env;
const wanted = JSON.parse(readFileSync(ARABIC_WORDS, 'utf8')) as Record<string, [string, number]>;

type Texts = readonly [text: string, layout: string];

async function textsOf(key: string): Promise<Texts> {
  const name = readdirSync(PUBLIC_FILES).find((one) => one.includes(key)) ?? '';
  const engine = createMupdfEngine();
  const id = engine.open(bytesSource(new Uint8Array(readFileSync(path.join(PUBLIC_FILES, name)))));
  const texts: string[] = [];
  for (const made of [await engine.toWord(id), await engine.toWordWithLayout(id)]) {
    if (made.outcome !== 'done') throw new Error(`${key}: no Word file`);
    const pages = readPagesOf(new Uint8Array(await made.file.arrayBuffer()));
    const own = pages.get(wanted[key]?.[1] ?? 0) ?? [];
    texts.push(own.map(({ text }) => text).join('\n'));
  }
  engine.closeAll();
  return [texts[0] ?? '', texts[1] ?? ''];
}

const [, , one] = process.argv;
if (process.send !== undefined && one !== undefined) {
  const texts = await textsOf(one);
  await new Promise((resolve) => process.send?.(texts, resolve));
  process.disconnect?.();
  process.exit();
}

const inProcess = (key: string) =>
  new Promise<Texts>((resolve, reject) => {
    const child = fork(import.meta.filename, [key]);
    let texts: Texts | undefined;
    child.on('message', (message) => (texts = message as Texts));
    child.on('exit', () => {
      if (texts === undefined) reject(new Error(`${key} gave no text`));
      else resolve(texts);
    });
  });

console.log('| Paragraph | Words | Text only | Layout | Numbers | Text only | Layout |');
console.log(`|${' --- |'.repeat(7)}`);
const sums = [0, 0, 0, 0, 0, 0];
for (const [key, [paragraph]] of Object.entries(wanted)) {
  const texts = await inProcess(key);
  const [words, numbers] = [wordsIn(paragraph), numbersIn(paragraph)];
  const cells = [
    words.length,
    ...texts.map((text) => rightWords(words, text).right),
    numbers.length,
    ...texts.map((text) => rightNumbers(numbers, text).right),
  ];
  for (const [at, cell] of cells.entries()) sums[at] = (sums[at] ?? 0) + cell;
  console.log(`| ${[key, ...cells].join(' | ')} |`);
}
console.log(`| ${['All', ...sums].join(' | ')} |`);
