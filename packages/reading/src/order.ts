import type { Cluster } from './clusters.ts';
import type { Part } from './lines.ts';
import { kindOf } from './script.ts';

/**
 * From left to right on the page to the order in which a line is read. This turns around what the
 * bidirectional algorithm of Unicode (UAX #9) did when the line was written.
 */
export function inReadingOrder(part: Part, isRtl: boolean): Cluster[] {
  const runs = runsOf(part, isRtl);
  const ordered = isRtl ? runs.toReversed() : runs;
  const line = ordered.flatMap((run) =>
    run.some(({ text }) => kindOf(text) === 'rtl') ? turnedAround(run) : run,
  );
  const hasBoth = isRtl || line.some(({ text }) => kindOf(text) === 'rtl');
  return hasBoth ? withBracketsMeant(line) : line;
}

/** Pieces that run in one direction. */
function runsOf(part: Part, isRtl: boolean): Cluster[][] {
  const kinds = kindsIn(part, isRtl);
  const other = isRtl ? 'ltr' : 'rtl';
  const runs: Cluster[][] = [];
  for (let at = 0; at < part.length;) {
    let to = at + 1;
    if (kinds[at] === other) {
      // Up to the last letter of its direction. In Arabic lines, a number after a Latin word goes along.
      for (let next = to; next < part.length; next++) {
        const kind = kinds[next];
        if (kind === other || (isRtl && kind === 'number')) to = next + 1;
        else if (kind !== 'sign' && kind !== 'number') break;
      }
    } else if (kinds[at] === 'number') while (kinds[to] === 'number') to++;
    runs.push(part.slice(at, to));
    at = to;
  }
  return runs;
}

const IN_NUMBER = /^[.,:/\u066B\u066C]$/;
const IN_NUMBER_LTR = /^[-.,:/\u066B\u066C]$/;
/** After Arabic, the bidirectional algorithm keeps a percent sign apart from its number. */
const BESIDE_NUMBER = /^[-%$+#\u066A]$/;
const IN_ADDRESS = /^[-@._/:]$/;

/** The kinds of the letters, where signs inside a number or an address belong to it. */
function kindsIn(part: Part, isRtl: boolean) {
  const kinds = part.map(({ text }) => kindOf(text));
  for (const [at, { text }] of part.entries()) {
    if (kinds[at] !== 'sign') continue;
    const [before, after] = [kinds[at - 1], kinds[at + 1]];
    const isInside = before === 'number' && after === 'number';
    if (isInside && (isRtl ? IN_NUMBER : IN_NUMBER_LTR).test(text)) kinds[at] = 'number';
    else if (!isRtl && BESIDE_NUMBER.test(text) && (before === 'number' || after === 'number'))
      kinds[at] = 'number';
    else if (IN_ADDRESS.test(text) && before === 'ltr' && after === 'ltr') kinds[at] = 'ltr';
  }
  return kinds;
}

/** Letters from the right, with the numbers among them still from the left. */
function turnedAround(run: readonly Cluster[]): Cluster[] {
  const out: Cluster[] = [];
  for (let at = run.length - 1; at >= 0;) {
    let from = at;
    if (kindOf(run[at]?.text ?? '') === 'number')
      while (
        from > 0 &&
        /[\d\u0660-\u0669\u06F0-\u06F9.,/:\u066B\u066C]/.test(run[from - 1]?.text ?? '')
      )
        from--;
    out.push(...run.slice(from, at + 1));
    at = from - 1;
  }
  return out;
}

const PAIRS: Readonly<Record<string, string>> = {
  '(': ')',
  ')': '(',
  '[': ']',
  ']': '[',
  '«': '»',
  '»': '«',
  '{': '}',
  '}': '{',
};

/** Some files store the bracket that is seen, others the one that is meant. One that closes first was seen. */
function withBracketsMeant(line: Cluster[]): Cluster[] {
  const first = line.find(({ text }) => text in PAIRS)?.text;
  if (first === undefined || !')]»}'.includes(first)) return line;
  return line.map((cluster) => ({ ...cluster, text: PAIRS[cluster.text] ?? cluster.text }));
}
