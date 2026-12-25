import type * as mupdf from 'mupdf';

/**
 * Reading order from where the letters stand, for lines in both directions (SPECS 6.4). The order in
 * which the engine gives them is used only to keep a letter and its marks together.
 */
interface Cluster {
  text: string;
  left: number;
  right: number;
  readonly y: number;
  readonly size: number;
}
type Line = Cluster[];

const ARABIC = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/;
const LATIN = /[\p{L}]/u;
const MARK = /^\p{M}$/u;
const kindOf = (text: string): 'R' | 'L' | 'N' | '-' =>
  DIGIT.test(text)
    ? 'N'
    : ARABIC.test(text) && !/[،؛؟\u066A-\u066C]/.test(text)
      ? 'R'
      : LATIN.test(text)
        ? 'L'
        : '-';

/** Old software stores the shape of a letter instead of the letter. */
const plain = (text: string) =>
  text.replace(/[\uFB50-\uFDFF\uFE70-\uFEFE]/g, (form) => form.normalize('NFKC').trim() || form);

/** Both letters of a pair like lam-alef are given a part of the room of their one glyph. */
const isWithin = (last: Cluster, left: number, right: number, size: number) =>
  Math.abs(last.left - left) < size * 0.02 ||
  (left > last.left && right < last.right + size * 0.02);

function clustersOf(page: mupdf.Page): Cluster[] {
  const clusters: Cluster[] = [];
  const text = page.toStructuredText('preserve-whitespace,ignore-actualtext');
  let last: Cluster | undefined;
  const loose: { letter: string; x: number; y: number; size: number }[] = [];
  text.walk({
    beginLine() {
      last = undefined;
    },
    onChar(raw, origin, _font, size, quad) {
      const letter = plain(raw);
      const [left, right] = [Math.min(quad[0], quad[4]), Math.max(quad[2], quad[6])];
      const isNarrow = right - left < size * 0.01;
      if (last !== undefined && MARK.test(letter)) {
        last.text += letter;
        return;
      }
      // Two letters of one glyph: the second has the origin of the first, or no width at all. In a file
      // written in the order it is seen, the second comes before the first.
      if (isNarrow && letter.trim() !== '') {
        if (last !== undefined && kindOf(letter) !== 'R') last.text += letter;
        else loose.push({ letter, x: left, y: origin[1], size });
        return;
      }
      if (
        last !== undefined &&
        letter.trim() !== '' &&
        last.y === origin[1] &&
        isWithin(last, left, right, size)
      ) {
        last.text += letter;
        last.right = Math.max(last.right, right);
        return;
      }
      last = { text: letter, left, right, y: origin[1], size };
      clusters.push(last);
    },
  });
  text.destroy();
  for (const { letter, x, y, size } of loose) {
    const near = clusters.filter(
      (own) => Math.abs(own.y - y) < size * 0.2 && own.text.trim() !== '',
    );
    const distance = (own: Cluster) =>
      Math.min(Math.abs(own.right - x), Math.abs(own.left - x) + size * 0.05);
    const lam = near.find(
      (own) => /^ل\p{M}*$/u.test(own.text) && Math.abs(own.right - x) < size * 0.05,
    );
    const owner =
      (MARK.test(letter) ? undefined : lam) ??
      near.toSorted((a, b) => distance(a) - distance(b))[0];
    if (owner !== undefined) owner.text += letter;
  }
  return clusters;
}

function linesOf(clusters: readonly Cluster[]): Line[] {
  const lines: { y: number; size: number; items: Line }[] = [];
  for (const cluster of clusters) {
    const line = lines.findLast(
      ({ y, size }) => Math.abs(y - cluster.y) < Math.max(size, cluster.size) * 0.35,
    );
    if (line === undefined) lines.push({ y: cluster.y, size: cluster.size, items: [cluster] });
    else line.items.push(cluster);
  }
  return lines
    .sort((a, b) => a.y - b.y)
    .map(({ items }) => items.sort((a, b) => a.left + a.right - b.left - b.right));
}

/** Parts of a line with much room between them: cells, or lines of columns side by side. */
function partsOf(line: Line): Line[] {
  const parts: Line[] = [];
  let right = -Infinity;
  for (const cluster of line) {
    if (cluster.text.trim() === '') continue;
    if (cluster.left - right > cluster.size * 1.1) parts.push([]);
    else if (cluster.left - right > cluster.size * 0.12)
      parts.at(-1)?.push({ ...cluster, text: ' ' });
    parts.at(-1)?.push(cluster);
    right = Math.max(right, cluster.right);
  }
  return parts;
}

/** From left to right on the page to the order in which it is read. */
export function logical(line: Line, isRtl: boolean): string {
  const kinds = line.map(({ text }) => kindOf(text));
  // Signs inside a number belong to it: 1,250.75 and 15/03/2026 and 2.5%.
  for (let at = 0; at < line.length; at++) {
    if (kinds[at] !== '-') continue;
    const text = line[at]?.text ?? '';
    const [before, after] = [kinds[at - 1], kinds[at + 1]];
    if (
      (isRtl ? /^[.,:/\u066B\u066C]$/ : /^[.,:/\-\u066B\u066C]$/).test(text) &&
      before === 'N' &&
      after === 'N'
    )
      kinds[at] = 'N';
    // After Arabic, the bidirectional algorithm keeps a percent sign apart from its number.
    else if (!isRtl && /^[%$+#\u066A-]$/.test(text) && (before === 'N' || after === 'N'))
      kinds[at] = 'N';
    else if (/^[@._/:-]$/.test(text) && before === 'L' && after === 'L') kinds[at] = 'L';
  }
  const other = isRtl ? 'L' : 'R';
  const runs: { isOther: boolean; from: number; to: number }[] = [];
  for (let at = 0; at < line.length;) {
    let to = at + 1;
    let isOther = kinds[at] === other;
    if (isOther) {
      // Goes on to the last letter of its direction, with numbers after Latin words in Arabic lines.
      for (let next = to; next < line.length; next++) {
        const kind = kinds[next];
        if (kind === other || (isRtl && kind === 'N')) to = next + 1;
        else if (kind !== '-' && kind !== 'N') break;
      }
    } else if (kinds[at] === 'N') {
      while (kinds[to] === 'N') to++;
      isOther = isRtl;
    }
    runs.push({ isOther, from: at, to });
    at = to;
  }
  const ordered = isRtl ? runs.reverse() : runs;
  const text = ordered
    .map(({ from, to }) => {
      const items = line.slice(from, to);
      const isBackwards = items.some(({ text: own }) => kindOf(own) === 'R');
      return isBackwards ? logicalRtl(items) : items.map(({ text: own }) => own).join('');
    })
    .join('');
  return isRtl || ordered.some(({ isOther }) => isOther) ? brackets(text) : text;
}

const logicalRtl = (items: Line): string => {
  const out: string[] = [];
  for (let at = items.length - 1; at >= 0;) {
    let from = at;
    while (
      from > 0 &&
      kindOf(items[at]?.text ?? '') === 'N' &&
      /[\d\u0660-\u0669.,/:]/.test(items[from - 1]?.text ?? '')
    )
      from--;
    out.push(
      items
        .slice(from, at + 1)
        .map(({ text }) => text)
        .join(''),
    );
    at = from - 1;
  }
  return out.join('');
};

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
function brackets(text: string): string {
  const first = /[()[\]«»{}]/.exec(text)?.[0];
  return first !== undefined && ')]»}'.includes(first)
    ? text.replace(/[()[\]«»{}]/g, (sign) => PAIRS[sign] ?? sign)
    : text;
}

const countsOf = (line: Line) => {
  const kinds = line.map(({ text }) => kindOf(text));
  return {
    r: kinds.filter((kind) => kind === 'R').length,
    l: kinds.filter((kind) => kind === 'L').length,
  };
};
/** The direction of a line that has both is that of the page, unless nearly all of it is the other. */
const isRtlLine = (line: Line, isRtlPage: boolean) => {
  const { r, l } = countsOf(line);
  return r + l === 0 ? isRtlPage : r / (r + l) > (isRtlPage ? 0.25 : 0.7);
};
const edges = (line: Line) => [line[0]?.left ?? 0, line.at(-1)?.right ?? 0] as const;

/** Text in reading order. A row of a table is a line with tabs. */
export function readText(page: mupdf.Page): string {
  const lines = linesOf(clustersOf(page))
    .map(partsOf)
    .filter((parts) => parts.length > 0);
  const { r, l } = countsOf(lines.flat(2));
  return readBlock(lines, r > l).join('\n');
}

function readBlock(lines: readonly Line[][], isRtl: boolean): string[] {
  const out: string[] = [];
  for (let at = 0; at < lines.length;) {
    const columns = columnsFrom(lines.slice(at));
    if (columns === undefined) {
      const parts = lines[at] ?? [];
      const texts = parts.map((part) => logical(part, isRtlLine(part, isRtl)));
      out.push((isRtl ? texts.reverse() : texts).join('\t'));
      at++;
      continue;
    }
    const sides = isRtl ? [columns.right, columns.left] : [columns.left, columns.right];
    for (const side of sides) out.push(...readBlock(side, isRtl));
    at += columns.count;
  }
  return out;
}

/**
 * Columns that begin with the first of these lines: a gap that no line crosses, with lines on both
 * sides that fill their width. The cells of a table are short, and have different widths.
 */
function columnsFrom(lines: readonly Line[][]) {
  const [first] = lines;
  // The lines of columns seldom stand at the same height, so the gap is looked for further down too.
  const known = lines.slice(0, 4).find((parts) => parts.length > 1);
  if (first === undefined || known === undefined) return undefined;
  for (let gap = 0; gap + 1 < known.length; gap++) {
    const middle = (edges(known[gap] ?? [])[1] + edges(known[gap + 1] ?? [])[0]) / 2;
    const crosses = (parts: Line[]) =>
      parts.some((part) => edges(part)[0] < middle && edges(part)[1] > middle);
    const end = lines.findIndex(crosses);
    const block = end < 0 ? lines : lines.slice(0, end);
    const side = (isLeft: boolean) =>
      block
        .map((parts) => parts.filter((part) => edges(part)[0] < middle === isLeft))
        .filter((parts) => parts.length > 0);
    const [left, right] = [side(true), side(false)];
    if ([left, right].every(fillsItsWidth)) return { left, right, count: block.length };
  }
  return undefined;
}

function fillsItsWidth(lines: readonly Line[][]): boolean {
  const all = lines.map((parts) => parts.map(edges));
  const width =
    Math.max(...all.flat().map(([, right]) => right)) -
    Math.min(...all.flat().map(([left]) => left));
  // Only the text counts, not the room between cells.
  const filled = all.filter(
    (parts) => parts.reduce((sum, [left, right]) => sum + right - left, 0) > width * 0.75,
  ).length;
  return lines.length > 2 && width > 120 && filled >= lines.length / 2;
}
