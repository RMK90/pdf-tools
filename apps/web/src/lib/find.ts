import { asksForExact, matchesExact, plain } from './search.ts';
import { sizeIn, type AskedSize } from './size-in.ts';

/**
 * The search of the home page with "Open a file". It takes what people type as it is, also a whole sentence:
 * words that no tool has are left out, a size leads to its page, and the best answer stands first. Everything
 * happens in the page.
 */
export interface Entry {
  /** The tool it belongs to. */
  readonly tool: string;
  /** Of a page for an exact need, such as "200kb" or "png-to-jpg". */
  readonly variant?: string | undefined;
  readonly name: string;
  /** All its words, see "searchTextOf" and "exactSearchTextOf" in site.ts. */
  readonly words: string;
  /** For a page for an exact need: the words that find it without a number or a format. */
  readonly ownWords?: string | undefined;
}

export interface Answer<One extends Entry> {
  readonly entry: One;
  /** A size without a page of its own, which the page of the tool takes over: "350kb". */
  readonly size?: AskedSize;
}

const MOST = 8;

export function find<One extends Entry>(
  entries: readonly One[],
  query: string,
): readonly Answer<One>[] {
  const size = sizeIn(query);
  const typed = plain(size?.rest ?? query);
  const tools = entries.filter(({ variant }) => variant === undefined);
  const found: Answer<One>[] = size === undefined ? [] : forSize(entries, size, typed);
  found.push(...exactNeeds(entries, query).map((entry) => ({ entry })));
  // For "350 KB" alone there is nothing to add to the tools that take a size.
  if (typed !== '') {
    const cards = [...tools, ...entries.filter(({ ownWords }) => ownWords !== undefined)];
    found.push(...ranked(cards, typed).map((entry) => ({ entry })));
  }
  const seen = new Set<One>();
  return found.filter(({ entry }) => !seen.has(entry) && seen.add(entry)).slice(0, MOST);
}

/** Words for a picture in the seven languages. Together with "PDF" it is about the document. */
const PICTURE =
  /(?:^| )(?:jpe?g|png|webp|heic|photos?|pictures?|pics?|images?|imagen(?:es)?|imagem|imagens|fotos?|bild(?:er)?|immagin[ei]|صور[هة]?|الصور[هة]?)(?: |$)/;

const sizedTools = ['compress-to-size', 'resize-image'];

function forSize<One extends Entry>(
  entries: readonly One[],
  size: AskedSize,
  typed: string,
): Answer<One>[] {
  const isPicture = PICTURE.test(typed) && !/(?:^| )pdf/.test(typed);
  const order = isPicture ? sizedTools.toReversed() : sizedTools;
  return order.flatMap((tool) => {
    const own = entries.filter((entry) => entry.tool === tool);
    const exact = own.find(({ variant }) => variant === size.id);
    if (exact !== undefined) return [{ entry: exact }];
    const main = own.find(({ variant }) => variant === undefined);
    return main === undefined ? [] : [{ entry: main, size }];
  });
}

/** Pages for a number of pixels or a format: found only by exactly that, or by words of their own. */
function exactNeeds<One extends Entry>(entries: readonly One[], query: string): One[] {
  if (!asksForExact(query) || sizeIn(query) !== undefined) return [];
  return entries.filter(
    ({ variant, words }) => variant !== undefined && matchesExact(words, query),
  );
}

/** Best first: how well each word fits, and how rare it is. Nothing fits a word that only "the" has in it. */
function ranked<One extends Entry>(entries: readonly One[], typed: string): One[] {
  const inOrder = typed.split(' ').map(withoutArticle);
  const queries = [...new Set(inOrder)];
  /** Two words beside each other, so that "PDF to images" is not "Images to PDF". */
  const pairs = inOrder.slice(1).map((word, at) => ` ${inOrder[at] ?? ''} ${word} `);
  const texts = entries.map((entry) => ({
    entry,
    name: plain(entry.name).split(' ').map(withoutArticle),
    line: ` ${[plain(entry.name), entry.ownWords ?? entry.words].join(' ').split(' ').map(withoutArticle).join(' ')} `,
    words: [...new Set((entry.ownWords ?? entry.words).split(' ').map(withoutArticle))],
  }));
  const fitOf = (fits: typeof fit) =>
    queries.map((word) => texts.map(({ name, words }) => fits(word, name, words)));
  let table = fitOf(fit);
  // Somebody mistyped. Only then, since "merge" is one letter from "verge".
  if (table.every((row) => row.every((one) => one === 0))) table = fitOf(nearlyFit);
  const rarity = table.map((row, word) => {
    const count = row.filter((one) => one > 0).length;
    const isLittle = (queries[word]?.length ?? 0) < 3;
    return count === 0 ? 0 : Math.log(1 + texts.length / count) * (isLittle ? 0.25 : 1);
  });
  const known = rarity.filter((one) => one > 0).length;
  const total = rarity.reduce((sum, one) => sum + one, 0);
  return (
    texts
      .map(({ entry, line }, at) => {
        const own = table.map((row, word) => (row[at] ?? 0) * (rarity[word] ?? 0));
        const covered = table.reduce(
          (sum, row, word) => sum + ((row[at] ?? 0) > 0 ? (rarity[word] ?? 0) : 0),
          0,
        );
        const hasAll =
          known > 0 && table.every((row, word) => rarity[word] === 0 || (row[at] ?? 0) > 0);
        const beside = pairs.filter((pair) => line.includes(pair)).length * BESIDE;
        // The tool itself before its page for one need.
        const share = entry.variant === undefined ? 1 : PAGE_SHARE;
        const all = hasAll ? HAS_ALL : 1;
        const score = own.reduce((sum, one) => sum + one, beside) * share * all;
        return { entry, at, hasAll, covered, score };
      })
      .filter(({ covered, hasAll }) => hasAll || (covered > 0 && covered >= total * ENOUGH))
      .toSorted((a, b) => b.score - a.score || a.at - b.at)
      // Little words like "to" fit anywhere. Far behind the best one, there is nothing else to a tool.
      .filter(({ score }, _, [best]) => score * 2.5 >= (best?.score ?? 0))
      .map(({ entry }) => entry)
  );
}
const BESIDE = 4;
const PAGE_SHARE = 0.45;
const HAS_ALL = 1.5;
/** Where no tool has every word, those that have this much of what was typed. */
const ENOUGH = 0.45;

function fit(word: string, name: readonly string[], words: readonly string[]): number {
  if (name.includes(word)) return 6;
  if (name.some((one) => one.startsWith(word))) return 5;
  const at = words.indexOf(word);
  // The name, the heading and the line of a tool stand before its other words.
  if (at >= 0) return 3 + 10 / (10 + at);
  if (words.some((one) => one.startsWith(word))) return 2;
  return word.length > 2 && words.some((one) => one.includes(word)) ? 1 : 0;
}

function nearlyFit(word: string, name: readonly string[], words: readonly string[]): number {
  if (word.length < 4) return 0;
  if (name.some((one) => isNear(word, one))) return 2;
  return words.some((one) => isNear(word, one)) ? 1 : 0;
}

/** One letter wrong, missing, too many, or two that changed places. */
export function isNear(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return a === b;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start += 1;
  let end = 0;
  while (end < Math.min(a.length, b.length) - start && a.at(-1 - end) === b.at(-1 - end)) end += 1;
  const [restA, restB] = [a.slice(start, a.length - end), b.slice(start, b.length - end)];
  if (restA.length <= 1 && restB.length <= 1) return true;
  return restA.length === 2 && restB.length === 2 && restA[0] === restB[1] && restA[1] === restB[0];
}

/** "the pages" and "and the pages" are one word in Arabic, and find "pages". */
function withoutArticle(word: string): string {
  const bare = word.replace(/^[\u0648\u0641\u0628\u0643]?\u0627\u0644/, '');
  return bare.length > 1 ? bare : word;
}
