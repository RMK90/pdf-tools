import { readFileSync } from 'node:fs';
import { inVisualOrder, levelsOf, levelsOfLine } from '../../packages/pdf-core/src/text/bidi.ts';

/**
 * Holds our order of mixed lines against all cases that Unicode publishes, in a second or two. Nothing of that
 * file is in the repository: https://www.unicode.org/Public/16.0.0/ucd/BidiCharacterTest.txt
 *
 *   node scripts/bidi/conformance.ts <BidiCharacterTest.txt>
 */
const [file = ''] = process.argv.slice(2);
let [cases, wrong] = [0, 0];
for (const line of readFileSync(file, 'utf8').split('\n')) {
  if (line === '' || line.startsWith('#')) continue;
  const [codes = '', , base, wantedLevels = '', wantedOrder = ''] = line.trim().split(';');
  const letters = codes.split(' ').map((code) => String.fromCodePoint(parseInt(code, 16)));
  // Which way a paragraph runs is decided elsewhere ("directionOf"), so it is taken from the file.
  const direction = base === '1' ? 'rtl' : 'ltr';
  const all = [0, letters.length] as const;
  const levels = levelsOfLine(letters, levelsOf(letters, direction), direction, all);
  const order = inVisualOrder(
    levels.flatMap((level, at) => (level === undefined ? [] : [{ level, at }])),
  ).map(({ at }) => at);
  // From right to left, the signs of a piece are turned as well, each being one of its own here.
  cases++;
  const given = [levels.map((level) => level ?? 'x').join(' '), order.join(' ')];
  if (given[0] === wantedLevels && given[1] === wantedOrder) continue;
  if (++wrong <= 10) console.log(`${line}\n  given ${given.join(';')}`);
}
console.log(`${String(cases)} cases, ${String(wrong)} wrong`);
if (cases === 0 || wrong > 0) process.exitCode = 1;
