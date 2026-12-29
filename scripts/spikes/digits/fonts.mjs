import { seenIn, SIGNS, unpackedNet } from '../../../apps/tool-frame/src/recognise/digit-net.ts';
import { digitWeights } from '../../../apps/tool-frame/src/recognise/digit-weights.ts';
import { bankOf, fontsOf } from './bank.mjs';
import { dice, sampleOf } from './sample.mjs';

/**
 * How many made pictures the reader reads without a fault, by what stands on them, in the fonts it was
 * made from and in those it has never seen.
 *
 *   node scripts/spikes/digits/fonts.mjs
 */
const COUNT = 6000;
const kindOf = (text) =>
  text.includes('...')
    ? 'dots before a page number'
    : /^x+$/.test(text)
      ? 'letters'
      : text.includes('x')
        ? 'numbers beside letters'
        : /[۴۵۶]/.test(text)
          ? 'Persian numbers'
          : /[0-9]/.test(text)
            ? 'numbers in 0 to 9'
            : 'numbers in ٠ to ٩';
const net = unpackedNet(digitWeights);
const table = {};
for (const part of ['seen', 'unseen']) {
  const bank = bankOf(fontsOf(part));
  const random = dice(99);
  const rows = {};
  for (let at = 0; at < COUNT; at++) {
    const { strip, signs } = sampleOf(bank, random);
    const wanted = signs.map((sign) => SIGNS[sign]).join('');
    const read = seenIn(net, strip).map(({ sign }) => sign);
    const row = (rows[kindOf(wanted)] ??= { all: 0, right: 0 });
    row.all++;
    row.right += read.join('') === wanted;
  }
  for (const [kind, { all, right }] of Object.entries(rows))
    (table[kind] ??= {})[`fonts ${part}`] =
      `${right} of ${all} (${((100 * right) / all).toFixed(0)}%)`;
}
console.table(table);
