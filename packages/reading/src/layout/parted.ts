import type { Block, Cell, ListItem, PageBlocks, Paragraph, Run } from '../blocks.ts';

/**
 * Words that are parted by a hyphen at the end of a line, in the languages with Latin letters. Most hyphens go
 * with the line break. Those of "Baden-Württemberg", "porte-parole" and "Ein- und Ausgabe" are part of the
 * text. See docs/tools/pdf-to-blocks.md, "Words that are parted".
 */

/**
 * Stands in a run for a hyphen that only the words of the whole file can judge. No letter of a file comes as
 * this sign ("plainLetter"). Only a block whose layout is kept leaves "withWordsWhole" with it: there it is a
 * hyphen that shows as long as the line ends at it.
 */
const OPEN = '\u00AD';

/** After one of these the hyphen stands for the rest of a word that comes later: "Ein- und Ausgabe". */
const AND = new Set(['und', 'oder', 'bzw', 'sowie', 'and', 'or', 'et', 'ou']);

/**
 * What stands between the two lines instead of the hyphen and the line break. Undefined if the hyphen ends no
 * part of a word.
 */
export function jointOf(before: string, after: string, hyphen = '-'): string | undefined {
  const last = /[\p{L}\p{M}\p{Nd}'’]+$/u.exec(before)?.[0] ?? '';
  const [first = '', word = ''] = /^([\p{L}\p{M}]+|\p{Nd}+)/u.exec(after) ?? [];
  if (last === '' || first === '' || !LATIN.test(last) || !LATIN.test(first)) return undefined;
  if (/\p{Nd}$/u.test(last)) return /^[\p{Nd}\p{Ll}]/u.test(first) ? '-' : undefined;
  // "dell'-Ufficio": an apostrophe has no hyphen of its own behind it.
  if (/['’]$/.test(last)) return '';
  if (word.length === 1 || AND.has(word.toLowerCase()))
    return after.charAt(word.length) === '-' || /^[\p{Nd}\p{Lu}]$/u.test(word) ? '-' : '- ';
  const isParted = /^\p{Ll}/u.test(first)
    ? /\p{Ll}\p{M}*$/u.test(last)
    : /\p{Lu}\p{M}*\p{Lu}\p{M}*$/u.test(last) && /^\p{Lu}\p{M}*\p{Lu}/u.test(first);
  // Whoever wrote the hyphen that breaks no line meant one that stays.
  return isParted && hyphen !== '\u2011' ? OPEN : '-';
}
const LATIN = /^[\p{Script=Latin}\p{M}\p{Nd}'’]+$/u;
/** Whether a line ends within a word, and the next one goes on with it. */
export const isPartedAt = (end: string, start: string): boolean =>
  /\p{Ll}\p{M}*[-\u2010\u2011]$/u.test(end) && /^\p{Ll}/u.test(start);
export const isHyphen = (text: string | undefined): boolean => /^[-\u2010\u2011]$/.test(text ?? '');

const WORD = /[\p{L}\p{M}'’\-\u2010\u00AD]+/gu;

/** How often each word stands in the file without a line break in it. */
type Words = ReadonlyMap<string, number>;

/** Small words within a longer one: "c'est-à-dire", "Seine-et-Marne". */
const LINK = /-(?:à|a|au|aux|d|de|del|des|du|e|en|et|la|le|les|sous|sur|t|y)$/u;
/** Words that follow a verb or a pronoun with a hyphen, in Portuguese and in French. */
const FOLLOWS = [
  { stem: /ndo$/, rest: /^(?:se|lhes?)$/, isSure: true },
  { stem: /\p{L}{3}[aeiouáéêíoôãõmrs]$/u, rest: /^(?:se|lhes?|l[ao]s?|n[ao]s?|[mt]e|vos)$/u },
  {
    stem: /\p{L}{3}$/u,
    rest: /^(?:mêmes?|ci|là|ils?|elles?|on|nous|vous)$/u,
  },
];

function hyphenIn(stem: string, rest: string, words: Words): '' | '-' {
  const [joined, kept] = [words.get(stem + rest) ?? 0, words.get(`${stem}-${rest}`) ?? 0];
  if (joined !== kept) return kept > joined ? '-' : '';
  if (LINK.test(stem)) return '-';
  const isTwo = FOLLOWS.some(
    (own) => own.stem.test(stem) && own.rest.test(rest) && ('isSure' in own || words.has(stem)),
  );
  return isTwo ? '-' : '';
}

const plain = (word: string) => word.toLowerCase().replaceAll('\u2010', '-').replaceAll('’', "'");
const textOf = (runs: readonly Run[]) => runs.map(({ text }) => text).join('');

/** All words of the file say which hyphens are part of a word: it often stands whole in another line. */
export function withWordsWhole(pages: readonly PageBlocks[]): PageBlocks[] {
  const words = new Map<string, number>();
  const count = (word: string) => words.set(word, (words.get(word) ?? 0) + 1);
  const read = ({ runs }: Text) => {
    for (const [own] of textOf(runs).matchAll(WORD)) {
      if (own.includes(OPEN)) continue;
      const word = plain(own).replace(/^['-]+|['-]+$/g, '');
      count(word);
      // "l'essentiel" is also the word without its article.
      const bare = word.replace(/^\p{L}{1,2}'/u, '');
      if (bare !== word) count(bare);
    }
    return runs;
  };
  const each = (change: Change) =>
    pages.map((page) => ({
      ...page,
      sections: page.sections.map((section) => ({
        ...section,
        blocks: section.blocks.map((block) => withRuns(block, change)),
      })),
    }));
  each(read);
  return each((own) => settled(own, words));
}

function settled({ runs, layout }: Text, words: Words): readonly Run[] {
  const text = textOf(runs);
  const gone = layout === undefined ? '' : OPEN;
  if (!text.includes(OPEN)) return runs;
  const hyphens = [...text.matchAll(WORD)].flatMap(([own]) => {
    const [first = '', ...parts] = plain(own).split(OPEN);
    let stem = first;
    return parts.map((rest) => {
      const hyphen = hyphenIn(stem.replace(/^['-]+/, ''), rest.replace(/['-]+$/, ''), words);
      stem += hyphen + rest;
      return hyphen === '' ? gone : hyphen;
    });
  });
  return runs
    .map((run) => ({ ...run, text: run.text.replaceAll(OPEN, () => hyphens.shift() ?? gone) }))
    .filter((run) => run.text !== '');
}

type Text = Pick<Paragraph, 'runs' | 'layout'>;
type Change = (text: Text) => readonly Run[];

function withRuns<B extends Block>(block: B, change: Change): B;
function withRuns(block: Block, change: Change): Block {
  switch (block.kind) {
    case 'heading':
    case 'paragraph':
      return { ...block, runs: change(block) };
    case 'list':
      return {
        ...block,
        items: block.items.map((item): ListItem => ({ ...item, runs: change(item) })),
      };
    case 'table':
      return {
        ...block,
        rows: block.rows.map((cells) =>
          cells.map((cell): Cell => ({
            ...cell,
            blocks: cell.blocks.map((own) => withRuns(own, change)),
          })),
        ),
      };
    case 'picture':
    case 'rule':
      return block;
  }
}
