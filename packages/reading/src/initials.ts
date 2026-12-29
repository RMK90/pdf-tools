import type { Cluster } from './clusters.ts';
import { DECORATION } from './lines.ts';
import { kindOf } from './script.ts';

/** Times the size of most letters of the page. */
const LARGE = 2;
/** Shares of its size: how near another letter of a large word is, and how high it reaches. */
const NEXT_LETTER = 0.6;
const HEIGHT = 0.85;
/** Shares of the size of most letters. */
const TOUCH = 0.2;
const MARGIN = 0.6;
const BELOW = 0.35;
const NEXT_LINE = 0.8;

/** Those of forms stand between the lines that they hold together, and belong to no single one. */
const BRACKET = /^[\p{Ps}\p{Pe}|]+$/u;
/** Letters that are words by themselves in one of our languages, so that a gap after them can be a space. */
const WORD = /^[AEIOUYÀÉÓ]$/i;

/**
 * A large first letter, or a sign in front of several lines, can stand on the last of them and reach up to
 * the first. It is read at the beginning of the first: on its own line it would draw several into one.
 */
export function withInitials(clusters: readonly Cluster[]): readonly Cluster[] {
  const body = usualSize(clusters);
  const large = clusters.filter(
    (one) =>
      isInk(one) &&
      one.size >= body * LARGE &&
      one.size <= body * DECORATION &&
      !BRACKET.test(one.text),
  );
  if (large.length === 0) return clusters;
  const moved = new Map<Cluster, Cluster>();
  for (const one of large) {
    const isInWord = large.some(
      (other) =>
        other !== one &&
        other.size === one.size &&
        Math.abs(other.baseline - one.baseline) < 1 &&
        Math.max(other.left - one.right, one.left - other.right) < one.size * NEXT_LETTER,
    );
    const line = isInWord ? undefined : firstLineBeside(one, clusters, body);
    if (line !== undefined) moved.set(one, inFrontOf(line, one, body));
  }
  return clusters.map((one) => moved.get(one) ?? one);
}

/** The letters of the first line in front of which it stands, or undefined with less than two such lines. */
function firstLineBeside(
  one: Cluster,
  clusters: readonly Cluster[],
  body: number,
): readonly Cluster[] | undefined {
  const near = clusters.filter(
    (other) =>
      isInk(other) &&
      other.size <= one.size / 2 &&
      other.baseline > one.baseline - one.size * HEIGHT &&
      other.baseline < one.baseline + other.size * BELOW,
  );
  const lines: Cluster[][] = [];
  for (const other of near.toSorted((a, b) => a.baseline - b.baseline)) {
    const last = lines.at(-1);
    if (last?.[0] !== undefined && other.baseline - last[0].baseline < body * BELOW)
      last.push(other);
    else lines.push([other]);
  }
  const isRtl = kindOf(one.text) === 'rtl';
  const touch = body * TOUCH;
  const beside = lines.flatMap((line) => {
    // What stands over it or under it is no line that it begins.
    if (line.some(({ left, right }) => left < one.right - touch && right > one.left + touch))
      return [];
    const own = line.filter(({ left, right }) =>
      isRtl
        ? right <= one.left + touch && right > one.left - one.size
        : left >= one.right - touch && left < one.right + one.size,
    );
    return own.length === 0 ? [] : [own];
  });
  const [first, ...others] = beside;
  const [top, bottom] = [first?.[0]?.baseline, others.at(-1)?.[0]?.baseline];
  if (top === undefined || bottom === undefined || bottom - top < body * NEXT_LINE)
    return undefined;
  return first;
}

/** The room beside a large letter is no space between words, unless the letter can be one. */
function inFrontOf(line: readonly Cluster[], one: Cluster, body: number): Cluster {
  const [{ baseline } = one] = line;
  const own = { ...one, baseline, size: body };
  const kind = kindOf(one.text);
  if (kind === 'rtl') {
    const next = Math.max(...line.map(({ right }) => right));
    return one.left - next < body * MARGIN ? { ...own, left: Math.min(one.left, next) } : own;
  }
  if (kind !== 'ltr' || WORD.test(one.text)) return own;
  const next = Math.min(...line.map(({ left }) => left));
  return next - one.right < body * MARGIN ? { ...own, right: Math.max(one.right, next) } : own;
}

const isInk = ({ text }: Cluster) => text.trim() !== '';

/** The size that most letters have, in half points. */
function usualSize(clusters: readonly Cluster[]): number {
  const counts = new Map<number, number>();
  for (const one of clusters) {
    if (!isInk(one)) continue;
    const size = Math.max(0.5, Math.round(one.size * 2) / 2);
    counts.set(size, (counts.get(size) ?? 0) + 1);
  }
  return [...counts].sort(([, one], [, other]) => other - one)[0]?.[0] ?? 0;
}
