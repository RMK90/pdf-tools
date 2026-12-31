/** A line or a word, along the direction in which it is read. */
export interface Extent {
  readonly from: number;
  readonly to: number;
}

export interface Alignment {
  readonly kind: 'start' | 'end' | 'both' | 'middle';
  /** How far a line can go. */
  readonly end: number;
}

/** Shares of the size: what counts as the same place. */
const SAME = 0.12;

/** From the lines above and below. A line that stands alone has the room that it takes now. */
export function alignmentOf(line: Extent, near: readonly Extent[], size: number): Alignment {
  const isSame = (one: number, other: number) => Math.abs(one - other) <= size * SAME;
  const atStart = near.filter(({ from }) => isSame(from, line.from));
  const atEnd = near.filter(({ to }) => isSame(to, line.to));
  const end = Math.max(line.to, ...near.map(({ to }) => to));
  if (atStart.length > 0 && atEnd.length > 0) return { kind: 'both', end: line.to };
  if (atStart.length > 0) return { kind: 'start', end };
  // The first line of a paragraph is set in, and the last one of the paragraph before it is short.
  if (atEnd.length > 0) {
    const others = atEnd.filter((one) =>
      near.some((two) => two !== one && isSame(one.from, two.from)),
    );
    return others.length > 0 ? { kind: 'both', end: line.to } : { kind: 'end', end: line.to };
  }
  const middle = (one: Extent) => (one.from + one.to) / 2;
  if (near.length > 0 && near.every((one) => isSame(middle(one), middle(line))))
    return { kind: 'middle', end: line.to };
  return { kind: 'start', end };
}

/** A space can shrink to this share of itself, and grow to that. */
const [NARROWEST, WIDEST] = [0.65, 2];

export interface Fitted {
  readonly kind: 'moved' | 'spread';
  /** How far each word goes along the line. For the word that changes: its first letter. */
  readonly shifts: readonly number[];
}

/** Where the words of a line go when the word "at" gets longer "by" so much. Undefined: it does not fit. */
export function fit({
  words,
  at,
  by,
  alignment: { kind, end },
}: {
  readonly words: readonly Extent[];
  readonly at: number;
  readonly by: number;
  readonly alignment: Alignment;
  readonly size: number;
}): Fitted | undefined {
  const moved = (before: number, after: number): Fitted => ({
    kind: 'moved',
    shifts: words.map((_, nth) => (nth <= at ? before : after)),
  });
  if (kind === 'end') return moved(-by, 0);
  if (kind === 'middle') return moved(-by / 2, by / 2);
  const last = words.at(-1)?.to ?? 0;
  const over = kind === 'both' ? by : last + by - end;
  if (kind === 'start' && over <= 0.01) return moved(0, by);
  const gaps = words.slice(1).map(({ from }, nth) => from - (words[nth]?.to ?? 0));
  const each = -over / gaps.length;
  if (
    gaps.length === 0 ||
    gaps.some((gap) => gap + each < gap * NARROWEST || gap + each > gap * WIDEST)
  )
    return undefined;
  return {
    kind: 'spread',
    shifts: words.map((_, nth) => nth * each + (nth > at ? by : 0)),
  };
}
