import { readPages, type Box } from '../../../packages/reading/src/index.ts';
import {
  textOfBlock,
  type Block,
  type Run,
  type Section,
  type TableBlock,
  type TextBlock,
} from './blocks.ts';
import { regionsOf } from './columns.ts';
import { BULLET } from './docx-write.ts';
import { isFurniture, tidy, type PageParts, type StyledLetter, type Tag } from './page.ts';

/**
 * The prototype of the study: blocks of a page for a Word file, from the tags of the file or, without
 * them, from the places of the letters. Everything that has to do with sides asks for the direction of
 * the line. Thrown away after the study; what it can and cannot do is in docs/studies/pdf-to-word.md.
 */
export interface Plan {
  readonly from: 'tags' | 'places';
  readonly blocks: readonly Block[];
  /** The same blocks, parted where the number of columns changes. */
  readonly sections: readonly Section[];
  /** Letters of headers and footers, which are left out. */
  readonly left: number;
}

interface Line {
  readonly cells: readonly { readonly words: readonly StyledWord[]; readonly box: Box }[];
  readonly box: Box;
  readonly isRtl: boolean;
  readonly size: number;
  readonly isBold: boolean;
  readonly baseline: number;
}
interface StyledWord {
  readonly text: string;
  readonly box: Box;
  readonly look: Omit<Run, 'text'>;
}

const around = (boxes: readonly Box[]): Box => [
  Math.min(...boxes.map(([left]) => left)),
  Math.min(...boxes.map(([, top]) => top)),
  Math.max(...boxes.map(([, , right]) => right)),
  Math.max(...boxes.map(([, , , bottom]) => bottom)),
];
const holds = ([left, top, right, bottom]: Box, letter: StyledLetter, slack = 0.5) => {
  const [x, y] = [(letter.left + letter.right) / 2, (letter.top + letter.bottom) / 2];
  return x >= left - slack && x <= right + slack && y >= top - slack && y <= bottom + slack;
};
const mostCommon = <T>(all: readonly T[]): T | undefined => {
  const counts = new Map<T, number>();
  for (const one of all) counts.set(one, (counts.get(one) ?? 0) + 1);
  return [...counts].sort(([, a], [, b]) => b - a)[0]?.[0];
};

/** Lines in reading order, for each group of letters. The language of all groups decides together. */
function linesOf(groups: readonly (readonly StyledLetter[])[]): Line[][] {
  return readPages(groups).map(({ lines }, at) => {
    const letters = (groups[at] ?? []).filter(({ text }) => text.trim() !== '');
    return lines
      .filter(({ cells }) => cells.some((words) => words.length > 0))
      .map(({ isRtl, cells }): Line => {
        const styled = cells.map((words) => {
          const own = words.map(({ text, box }): StyledWord => {
            const inside = letters.filter((letter) => holds(box, letter, 0.1));
            const first = inside[0];
            const size = mostCommon(inside.map((letter) => Math.round(letter.size * 2) / 2)) ?? 11;
            const look = {
              isBold: first?.isBold ?? false,
              isItalic: first?.isItalic ?? false,
              colour: first?.colour,
              size,
            };
            return { text, box, look };
          });
          return { words: own, box: around(own.map(({ box }) => box)) };
        });
        const words = styled.flatMap(({ words: own }) => own);
        const box = around(words.map(({ box: own }) => own));
        const weigh = (word: StyledWord) => Array.from(word.text, () => word.look);
        const looks = words.flatMap(weigh);
        const first = letters.find((letter) => holds(words[0]?.box ?? box, letter, 0.1));
        return {
          cells: styled,
          box,
          isRtl,
          size: mostCommon(looks.map(({ size }) => size)) ?? 11,
          isBold: looks.every(({ isBold }) => isBold),
          baseline: first?.baseline ?? box[3],
        };
      });
  });
}

const wordsOf = (line: Line) => line.cells.flatMap(({ words }) => words);

/** Words one after the other, those that look alike in one run. */
function runsOf(lines: readonly Line[]): Run[] {
  const runs: { text: string; look: Omit<Run, 'text'> }[] = [];
  const all = lines.flatMap(wordsOf);
  for (const [at, { text, look }] of all.entries()) {
    const last = runs.at(-1);
    // A word that is parted at the end of a line, in Latin letters only: Arabic is never parted.
    const isParted = /\p{Ll}[-\u00AD]$/u.test(last?.text ?? '') && /^\p{Ll}/u.test(text);
    const isLineEnd = lines.some((line) => wordsOf(line)[0] === all[at]);
    if (last !== undefined && isParted && isLineEnd) last.text = last.text.slice(0, -1);
    const space = last === undefined || (isParted && isLineEnd) ? '' : ' ';
    if (last !== undefined && JSON.stringify(last.look) === JSON.stringify(look))
      last.text += space + text;
    else {
      if (last !== undefined) last.text += space;
      runs.push({ text, look });
    }
  }
  return runs.map(({ text, look }) => ({ text, ...look }));
}

/** "1.", "a)", "(٣)", "14-2": what begins an item. In Arabic lines, the dash may stand first. */
const LABEL =
  /^(?:[•●○◦▪■–\-*·\uE000-\uF8FF]|\(?(?:\p{Nd}{1,3}|\p{L}\u0640?|[ivx]{1,4})[.)-]|\(\p{Nd}{1,3}\)|-?\p{Nd}{1,2}[-–]\p{Nd}{0,2}-?)$/u;

const startOf = ({ box, isRtl }: Line) => (isRtl ? -box[2] : box[0]);
const endOf = ({ box, isRtl }: Line) => (isRtl ? -box[0] : box[2]);
const widthOf = ([left, , right]: Box) => right - left;

/** Lines below one another. A new part begins where the next line stands higher, or beside: a new column. */
function partsBelow(lines: readonly Line[]): Line[][] {
  const parts: Line[][] = [];
  let last: Line | undefined;
  for (const line of lines) {
    const isBelow =
      last !== undefined &&
      line.box[1] > last.box[1] - last.size / 2 &&
      line.box[0] < last.box[2] &&
      line.box[2] > last.box[0];
    if (isBelow) parts.at(-1)?.push(line);
    else parts.push([line]);
    last = line;
  }
  return parts;
}

interface Paragraph {
  readonly label: string | undefined;
  readonly lines: Line[];
  /** Whether its last line leaves room that the next word would have filled. */
  isFull: boolean;
}

function labelOf(line: Line): string | undefined {
  const [first, second] = wordsOf(line);
  return first !== undefined && second !== undefined && LABEL.test(first.text)
    ? first.text
    : undefined;
}

function paragraphsOf(lines: readonly Line[]): Paragraph[] {
  const start = Math.min(...lines.map(startOf));
  const end = Math.max(...lines.map(endOf));
  const steps = lines
    .slice(1)
    .map((line, at) => (line.baseline - (lines[at]?.baseline ?? 0)) / line.size)
    .filter((step) => step > 0.5)
    .sort((a, b) => a - b);
  // Room between lines of one paragraph: the lower quarter, since a page can hold single lines only.
  const step = Math.min(steps[Math.floor(steps.length / 4)] ?? 1.2, 2.6);

  const paragraphs: Paragraph[] = [];
  let last: Line | undefined;
  for (const line of lines) {
    const current = paragraphs.at(-1);
    const label = labelOf(line);
    const firstWord = wordsOf(line)[0];
    if (current !== undefined && last !== undefined && label === undefined) {
      const room = end - endOf(last);
      const isShort = room > widthOf(firstWord?.box ?? line.box) + last.size * 0.8;
      const isCentred = (own: Line) =>
        Math.abs(startOf(own) - start - (end - endOf(own))) < own.size &&
        startOf(own) - start > own.size;
      const bothCentred = isCentred(line) && (isCentred(last) || !isShort);
      const isFar = (line.baseline - last.baseline) / line.size > step * 1.3;
      const shift = startOf(line) - startOf(last);
      const isFirst = current.lines.length === 1;
      // The second line of an item stands under its text. The second of a paragraph may come out again.
      const isShifted = isFirst
        ? shift > line.size * 0.8 && current.label === undefined
        : Math.abs(shift) > line.size * 0.8;
      const isOther =
        Math.abs(line.size - last.size) > last.size * 0.12 || line.isBold !== last.isBold;
      const isOtherWay = line.isRtl !== last.isRtl && isShort;
      const ends =
        isFar ||
        isOtherWay ||
        (isOther && (isShort || isFirst || line.isBold)) ||
        (!bothCentred && (isShort || isShifted));
      if (!ends) {
        current.lines.push(line);
        last = line;
        continue;
      }
    }
    paragraphs.push({ label, lines: [line], isFull: false });
    last = line;
  }
  for (const paragraph of paragraphs) {
    const line = paragraph.lines.at(-1);
    paragraph.isFull = line !== undefined && end - endOf(line) < line.size * 3;
  }
  return paragraphs;
}

/** A paragraph that goes on in the next column: its last line is full and ends no sentence. */
function joinAcross(parts: readonly Paragraph[][]): Paragraph[] {
  const all: Paragraph[] = [];
  for (const part of parts) {
    const [before, first] = [all.at(-1), part[0]];
    const [lastLine, nextLine] = [before?.lines.at(-1), first?.lines[0]];
    const goesOn =
      before?.isFull === true &&
      first?.label === undefined &&
      lastLine !== undefined &&
      nextLine !== undefined &&
      lastLine.size === nextLine.size &&
      lastLine.isBold === nextLine.isBold &&
      !/[.:;؛؟?!]["»”)]?$/u.test(wordsOf(lastLine).at(-1)?.text ?? '');
    if (goesOn) {
      before.lines.push(...(first?.lines ?? []));
      before.isFull = first?.isFull ?? false;
    }
    all.push(...part.slice(goesOn ? 1 : 0));
  }
  return all;
}

function blockOf({ label, lines }: Paragraph): TextBlock {
  const isRtl = lines.filter((line) => line.isRtl).length * 2 >= lines.length;
  const runs = runsOf(lines);
  const [first, ...rest] = runs;
  if (label === undefined || first === undefined) return { kind: 'paragraph', isRtl, runs };
  const after = first.text.slice(label.length).trimStart();
  const own = after === '' ? rest : [{ ...first, text: after }, ...rest];
  return { kind: 'item', isRtl, label: plainLabel(label), runs: own };
}
/** "‎.1" of an Arabic line is "1." and a dot of a font of its own is a dot. */
const plainLabel = (label: string) =>
  /^[\uE000-\uF8FF]$/.test(label) ? '•' : label.replace(/^([.)])(\p{Nd}+)$/u, '$2$1');

/** Headings are larger than most text of the pages, or bold where it is not. */
function withHeadings(plans: readonly Plan[], bodySize: number): Plan[] {
  const lookOf = (block: Block): number | undefined => {
    if (block.kind !== 'paragraph') return undefined;
    const text = block.runs.map((run) => run.text).join('');
    const size = Math.max(...block.runs.map((run) => run.size ?? 0));
    const isBold = block.runs.every((run) => run.isBold === true || run.text.trim() === '');
    if (text.length > 160 || !/\p{L}/u.test(text) || /[.،,;]$/u.test(text)) return undefined;
    return size > bodySize * 1.12 || (isBold && size > bodySize * 0.95)
      ? size + (isBold ? 0.25 : 0)
      : undefined;
  };
  const own = plans.filter(({ from }) => from === 'places').flatMap(({ blocks }) => blocks);
  const looks = own.map(lookOf).filter((look) => look !== undefined);
  const known = [...new Set(looks)].sort((a, b) => b - a);
  return plans.map((plan) => {
    if (plan.from === 'tags') return plan;
    const sections = plan.sections.map((section) => ({
      ...section,
      blocks: section.blocks.map((block): Block => {
        const look = lookOf(block);
        if (look === undefined || block.kind !== 'paragraph') return block;
        return { ...block, kind: 'heading', level: Math.min(known.indexOf(look) + 1, 6) };
      }),
    }));
    return { ...plan, ...withBlocks('places', sections) };
  });
}

/** Places that differ by less than three points are one. */
function merged(values: readonly number[]): number[] {
  const out: number[] = [];
  for (const value of values.toSorted((a, b) => a - b))
    if (value - (out.at(-1) ?? -Infinity) > 3) out.push(value);
  return out;
}

interface Grid {
  readonly box: Box;
  readonly xs: readonly number[];
  readonly ys: readonly number[];
  readonly rules: readonly Box[];
}

/** Ruled lines that touch, with at least two rows and two columns between them. */
function gridsOf(rules: readonly Box[]): Grid[] {
  const groups: Box[][] = [];
  const touch = (a: Box, b: Box) =>
    a[0] <= b[2] + 2 && b[0] <= a[2] + 2 && a[1] <= b[3] + 2 && b[1] <= a[3] + 2;
  for (const rule of rules) {
    const near = groups.filter((group) => group.some((other) => touch(rule, other)));
    for (const group of near) groups.splice(groups.indexOf(group), 1);
    groups.push([rule, ...near.flat()]);
  }
  return groups.flatMap((group) => {
    const isAcross = (rule: Box) => rule[3] - rule[1] <= 2.5 && widthOf(rule) > 2.5;
    const xs = merged(group.filter((rule) => !isAcross(rule)).map(([left]) => left));
    const ys = merged(group.filter(isAcross).map(([, top]) => top));
    return xs.length < 3 || ys.length < 3 ? [] : [{ box: around(group), xs, ys, rules: group }];
  });
}

/** Cells without a line between them are one: its text stands in the first, and the others are empty. */
function ruledTable({ xs, ys, rules }: Grid, letters: readonly StyledLetter[]): TableBlock {
  const [columns, rows] = [xs.length - 1, ys.length - 1];
  const owner = Array.from({ length: columns * rows }, (_, at) => at);
  const ownerOf = (at: number): number => (owner[at] === at ? at : ownerOf(owner[at] ?? at));
  const join = (one: number, other: number) => {
    owner[Math.max(ownerOf(one), ownerOf(other))] = Math.min(ownerOf(one), ownerOf(other));
  };
  const middle = (all: readonly number[], at: number) => ((all[at] ?? 0) + (all[at + 1] ?? 0)) / 2;
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const [x, y] = [middle(xs, column), middle(ys, row)];
      const [right, below] = [xs[column + 1] ?? 0, ys[row + 1] ?? 0];
      const at = row * columns + column;
      const hasRight = rules.some(
        ([left, top, , bottom]) => Math.abs(left - right) <= 3 && top <= y && bottom >= y,
      );
      const hasBelow = rules.some(
        ([left, top, end]) => Math.abs(top - below) <= 3 && left <= x && end >= x,
      );
      if (!hasRight && column + 1 < columns) join(at, at + 1);
      if (!hasBelow && row + 1 < rows) join(at, at + columns);
    }
  const cells = Array.from({ length: columns * rows }, (): StyledLetter[] => []);
  for (const letter of letters) {
    const [x, y] = [(letter.left + letter.right) / 2, (letter.top + letter.bottom) / 2];
    const column = Math.max(
      0,
      xs.findLastIndex((from) => x >= from),
    );
    const row = Math.max(
      0,
      ys.findLastIndex((from) => y >= from),
    );
    cells[ownerOf(Math.min(row, rows - 1) * columns + Math.min(column, columns - 1))]?.push(letter);
  }
  return tableOf(linesOf(cells), columns);
}

/** Cells that hold only numbers say nothing about the direction of a table. */
function isRtlTable(lines: readonly Line[]): boolean {
  const said = lines.filter((line) => wordsOf(line).some(({ text }) => /\p{L}/u.test(text)));
  return said.filter((line) => line.isRtl).length * 2 > said.length;
}

/** Cells row by row from the left, turned round for an Arabic table. */
function tableOf(cells: readonly (readonly Line[])[], columns: number): TableBlock {
  const isRtl = isRtlTable(cells.flat());
  const texts = cells.map((own) =>
    own
      .map((line) =>
        wordsOf(line)
          .map(({ text }) => text)
          .join(' '),
      )
      .join(' '),
  );
  const rows = Array.from({ length: texts.length / columns }, (_, row) => {
    const own = texts.slice(row * columns, (row + 1) * columns);
    return isRtl ? own.reverse() : own;
  });
  const isUsed = (column: number) => rows.some((row) => (row[column] ?? '') !== '');
  return {
    kind: 'table',
    isRtl,
    rows: rows
      .filter((row) => row.some((text) => text !== ''))
      .map((row) => row.filter((_, column) => isUsed(column))),
  };
}

/** Three or more rows with cells that stand below each other, and no lines around them. */
function openTables(lines: readonly Line[]): (Line | TableBlock)[] {
  const out: (Line | TableBlock)[] = [];
  const hasCells = (line: Line | undefined) =>
    line !== undefined &&
    line.cells.length > 1 &&
    !(line.cells.length === 2 && labelOf(line) !== undefined);
  for (let at = 0; at < lines.length;) {
    let to = at;
    // One line with a single cell may stand between: a name of a group, or a cell of two lines.
    while (hasCells(lines[to]) || (to > at && hasCells(lines[to + 1]) && lines[to] !== undefined))
      to++;
    const rows = lines.slice(at, to);
    const columns = columnsUnder(rows);
    if (rows.filter(hasCells).length < 3 || columns.length < 2) {
      out.push(...lines.slice(at, Math.max(to, at + 1)));
      at = Math.max(to, at + 1);
      continue;
    }
    const cells = rows.flatMap((row) =>
      columns.map(([from, end]) =>
        row.cells
          .filter(({ box }) => (box[0] + box[2]) / 2 >= from && (box[0] + box[2]) / 2 <= end)
          .map((cell) => ({ ...row, cells: [cell] })),
      ),
    );
    out.push(tableOf(cells, columns.length));
    at = to;
  }
  return out;
}

/** The ranges that the cells of all rows fill, seen from above. A cell across several does not count. */
function columnsUnder(rows: readonly Line[]): [number, number][] {
  const most = Math.max(0, ...rows.map(({ cells }) => cells.length));
  const full = rows.filter(({ cells }) => cells.length >= Math.max(2, most * 0.7));
  const boxes = full.flatMap(({ cells }) => cells.map(({ box }) => box));
  const ranges: [number, number][] = [];
  for (const [left, , right] of boxes.sort((a, b) => a[0] - b[0])) {
    const last = ranges.at(-1);
    if (last !== undefined && left < last[1] + 1) last[1] = Math.max(last[1], right);
    else ranges.push([left, right]);
  }
  // Up to the next column, so that a cell that is wider than the others finds its place.
  return ranges.map(([left, right], at) => [
    at === 0 ? -Infinity : (left + (ranges[at - 1]?.[1] ?? left)) / 2,
    at === ranges.length - 1 ? Infinity : (right + (ranges[at + 1]?.[0] ?? right)) / 2,
  ]);
}

const sizeOfMost = (letters: readonly StyledLetter[]) =>
  mostCommon(letters.map(({ size }) => Math.round(size * 2) / 2)) ?? 11;

/** A frame around a page has few cells with much text. A table is not read through that. */
const FRAME = 500;

type Found = Pick<Plan, 'from' | 'blocks' | 'sections'>;

function fromPlaces(parts: PageParts, letters: readonly StyledLetter[]): Found {
  const grids = gridsOf(parts.rules)
    .map((grid) => ({ grid, inside: letters.filter((letter) => holds(grid.box, letter)) }))
    .filter(({ inside }) => inside.some(({ text }) => text.trim() !== ''))
    .map(({ grid, inside }) => ({ grid, inside, table: ruledTable(grid, inside) }))
    .filter(({ inside, table }) => {
      const used = table.rows.flat().filter((text) => text !== '').length;
      return used > 1 && inside.length / used < FRAME && table.rows.length > 1;
    });
  const taken = new Set(grids.flatMap(({ inside }) => inside));
  const free = letters.filter((letter) => !taken.has(letter));
  const rtl = letters.filter(({ text }) => /\p{Script=Arabic}/u.test(text)).length;
  const isRtl = rtl * 2 > letters.filter(({ text }) => /\p{L}/u.test(text)).length;

  const regions = regionsOf(
    free,
    grids.map(({ grid }) => grid.box),
    isRtl,
  );
  const groups = regions.flatMap(({ columns }) => columns);
  const lines = linesOf(groups).map((own) => own.map((line) => withDot(line, parts.dots)));

  // A ruled table stands after the nearest line above it that it lies under, or before the first below.
  const tablesAfter = new Map<string, TableBlock[]>();
  for (const { grid, table } of grids.toSorted((a, b) => a.grid.box[1] - b.grid.box[1])) {
    const near = lines
      .flatMap((own, group) => own.map((line, at) => ({ line, group, at })))
      .filter(({ line: { box } }) => box[0] < grid.box[2] && box[2] > grid.box[0]);
    const above = near
      .filter(({ line }) => line.box[3] <= grid.box[1] + 3)
      .sort((a, b) => b.line.box[3] - a.line.box[3])[0];
    const below = near.sort((a, b) => a.line.box[1] - b.line.box[1])[0];
    const key = above
      ? `${String(above.group)} ${String(above.at)}`
      : `${String(below?.group ?? 0)} ${String((below?.at ?? 0) - 1)}`;
    tablesAfter.set(key, [...(tablesAfter.get(key) ?? []), table]);
  }

  let group = 0;
  const sections = regions.map(({ columns }): Section => {
    const flow: Flow[] = [];
    for (const own of lines.slice(group, group + columns.length)) {
      let run: Line[] = [];
      const end = () => {
        for (const one of openTables(run)) {
          const last = flow.at(-1);
          if ('kind' in one) flow.push(one);
          else if (Array.isArray(last)) last.push(one);
          else flow.push([one]);
        }
        run = [];
      };
      for (let at = -1; at < own.length; at++) {
        const line = own[at];
        if (line !== undefined) run.push(line);
        const tables = tablesAfter.get(`${String(group)} ${String(at)}`);
        if (tables === undefined) continue;
        end();
        flow.push(...tables);
      }
      end();
      group++;
    }
    const blocks = flow.flatMap((one): Block[] =>
      Array.isArray(one) ? joinAcross(partsBelow(one).map(paragraphsOf)).map(blockOf) : [one],
    );
    return { columns: columns.length, blocks };
  });
  // A page of ruled tables alone has no region of its own.
  if (regions.length === 0 && grids.length > 0)
    sections.push({ columns: 1, blocks: grids.map(({ table }) => table) });
  return withBlocks('places', sections);
}
type Flow = Line[] | TableBlock;

const withBlocks = (from: Plan['from'], sections: readonly Section[]): Found => ({
  from,
  sections: sections.filter(({ blocks }) => blocks.length > 0),
  blocks: sections.flatMap(({ blocks }) => blocks),
});

/** Gives a line the dot that is drawn before it. */
function withDot(line: Line, dots: readonly Box[]): Line {
  const { box, isRtl, size, look } = { ...line, look: wordsOf(line)[0]?.look };
  const dot = dots.find(([left, top, right, bottom]) => {
    const middle = (top + bottom) / 2;
    const room = isRtl ? left - box[2] : box[0] - right;
    return middle > box[1] && middle < box[3] && room > 0 && room < size * 3;
  });
  const [first, ...rest] = line.cells;
  if (dot === undefined || first === undefined || look === undefined) return line;
  const words = [{ text: '•', box: dot, look }, ...first.words];
  return {
    ...line,
    cells: [{ words, box: around([dot, first.box]) }, ...rest],
    box: around([dot, box]),
  };
}

const isTag = (child: Tag | Box): child is Tag => 'name' in child;
const HEADING = /^(?:H([1-6])?|Title)$/;
const SAYS = /^(?:P|Note|FENote|Caption|BlockQuote|TOCI|Code|Formula|Lbl|LBody|Index|BibEntry)$/;

/** The blocks that the tags name. Letters are found by their places, since the tags come without them. */
function fromTags(
  tags: Tag,
  letters: readonly StyledLetter[],
): { blocks: Block[]; missing: number } {
  const free = new Set(letters);
  const take = (boxes: readonly Box[]): StyledLetter[][] => {
    // Pieces of one line become one group. Tags stand in the order of reading, so a higher line is new.
    const rows: { box: Box; letters: StyledLetter[] }[] = [];
    for (const box of boxes) {
      const own = [...free].filter((letter) => holds(box, letter, 0.05));
      for (const letter of own) free.delete(letter);
      const last = rows.at(-1);
      const shared =
        last === undefined ? 0 : Math.min(last.box[3], box[3]) - Math.max(last.box[1], box[1]);
      if (last !== undefined && shared > (box[3] - box[1]) * 0.6) {
        last.letters.push(...own);
        last.box = around([last.box, box]);
      } else rows.push({ box, letters: own });
    }
    return rows.map((row) => row.letters);
  };
  const boxesIn = (tag: Tag): Box[] =>
    tag.children.flatMap((child) => (isTag(child) ? boxesIn(child) : [child]));

  /** Read at the end, all at once, since the language of the whole page decides about some letters. */
  const waiting: { groups: StyledLetter[][]; make: (lines: Line[]) => Block }[] = [];
  const say = (boxes: readonly Box[], make: (lines: Line[]) => Block) => {
    const groups = take(boxes);
    if (groups.some((group) => group.some(({ text }) => text.trim() !== '')))
      waiting.push({ groups, make });
  };
  const visit = (tag: Tag): void => {
    const heading = HEADING.exec(tag.name);
    if (heading !== null)
      say(boxesIn(tag), (lines) => ({
        ...blockOf({ label: undefined, lines, isFull: false }),
        kind: 'heading',
        level: Number(heading[1] ?? 1),
      }));
    else if (tag.name === 'Table') table(tag);
    else if (tag.name === 'LI') item(tag);
    else if (tag.name === 'Artifact') take(boxesIn(tag));
    else if (SAYS.test(tag.name) && !tag.children.some(hasBlocks))
      say(boxesIn(tag), (lines) =>
        blockOf({
          label: lines[0] === undefined ? undefined : labelOf(lines[0]),
          lines,
          isFull: false,
        }),
      );
    else {
      let loose: Box[] = [];
      const end = () => {
        say(loose, (lines) => blockOf({ label: undefined, lines, isFull: false }));
        loose = [];
      };
      for (const child of tag.children) {
        if (!isTag(child)) loose.push(child);
        else if (
          /^(?:Span|Link|Reference|Quote|Em|Strong|NonDtruct|NonStruct)$/.test(child.name) &&
          !child.children.some(hasBlocks)
        )
          loose.push(...boxesIn(child));
        else {
          end();
          visit(child);
        }
      }
      end();
    }
  };
  const item = (tag: Tag) => {
    // An item can hold a list of its own, which follows it.
    const inner: Tag[] = [];
    const own = (from: Tag): Box[] =>
      from.children.flatMap((child) => {
        if (!isTag(child)) return [child];
        if (child.name !== 'L' && child.name !== 'Table') return own(child);
        inner.push(child);
        return [];
      });
    const label = tag.children.find((child) => isTag(child) && child.name === 'Lbl');
    const [labelText] =
      label === undefined || !isTag(label)
        ? []
        : linesOf([
            letters.filter((letter) => boxesIn(label).some((box) => holds(box, letter, 0.05))),
          ]);
    const found =
      labelText?.[0] === undefined
        ? undefined
        : tidy(
            wordsOf(labelText[0])
              .map(({ text }) => text)
              .join(' '),
          );
    say(own(tag), (lines) => {
      const first = lines[0];
      const known =
        found !== undefined &&
        first !== undefined &&
        runsOf([first])[0]?.text.startsWith(found) === true
          ? found
          : first && labelOf(first);
      const block = blockOf({ label: known, lines, isFull: false });
      return { ...block, kind: 'item', label: block.label ?? '•' };
    });
    inner.forEach(visit);
  };
  const table = (tag: Tag) => {
    const rowsIn = (from: Tag): Tag[] =>
      from.children.flatMap((child) =>
        !isTag(child) ? [] : child.name === 'TR' ? [child] : rowsIn(child),
      );
    const rows = rowsIn(tag).map((row) =>
      row.children.filter(isTag).map((cell) => take(boxesIn(cell))),
    );
    if (rows.length === 0) {
      for (const child of tag.children) if (isTag(child)) visit(child);
      return;
    }
    waiting.push({
      groups: rows.flat(2),
      make: (lines) => {
        // The lines come back one group after the other. An empty group gave none.
        const rest = [...lines];
        const texts = rows.map((cells) =>
          cells.map((groups) => {
            const count = groups.filter((group) =>
              group.some(({ text }) => text.trim() !== ''),
            ).length;
            return rest
              .splice(0, count)
              .map((line) =>
                wordsOf(line)
                  .map(({ text }) => text)
                  .join(' '),
              )
              .join(' ');
          }),
        );
        return { kind: 'table', isRtl: isRtlTable(lines), rows: texts };
      },
    });
  };
  visit(tags);

  const read = linesOf(waiting.flatMap(({ groups }) => groups));
  let from = 0;
  const blocks = waiting.map(({ groups, make }) => {
    // Every group is one line, unless its letters stand at several heights.
    const lines = read
      .slice(from, (from += groups.length))
      .map(asOne)
      .filter((line) => line !== undefined);
    return make(lines);
  });
  return { blocks, missing: [...free].filter(({ text }) => text.trim() !== '').length };
}

function asOne(lines: readonly Line[]): Line | undefined {
  const [first] = lines;
  if (first === undefined) return undefined;
  return {
    ...first,
    cells: lines.flatMap(({ cells }) => cells),
    box: around(lines.map(({ box }) => box)),
  };
}

const hasBlocks = (child: Tag | Box): boolean =>
  isTag(child) &&
  (/^(?:P|H\d?|Title|L|LI|Table|Caption|Note)$/.test(child.name) || child.children.some(hasBlocks));

/** Letters behind the text, as large as a third of a page, are decoration. */
const DECORATION = 150;
const isInk = ({ text }: StyledLetter) => text.trim() !== '';

/** Tags are believed when they name paragraphs or headings, and nearly every letter stands in one. */
function planOne(parts: PageParts, use: 'tags first' | 'places'): Plan {
  const upright = parts.letters.filter(({ size }) => size < DECORATION);
  const [all = []] = linesOf([upright]);
  const furniture = all.filter((line) => {
    const nearEdge = line.box[1] < parts.height * 0.12 || line.box[1] > parts.height * 0.88;
    const text = line.cells.map(({ words }) => words.map((word) => word.text).join(' ')).join('\t');
    return nearEdge && isFurniture(text, line.box[1], parts.furniture);
  });
  const letters = upright.filter((letter) => !furniture.some(({ box }) => holds(box, letter)));
  const left = parts.letters.filter(isInk).length - letters.filter(isInk).length;
  const places = fromPlaces(parts, letters);
  if (use === 'places' || parts.tags === undefined || !hasBlocks(parts.tags))
    return { ...places, left };
  const { blocks, missing } = fromTags(parts.tags, letters);
  if (missing > letters.filter(isInk).length * 0.02) return { ...places, left };
  // Tags do not tell how many columns there are. The places do.
  const count = ({ blocks: own }: Section) => own.map(textOfBlock).join('').length;
  const widest = places.sections.toSorted((a, b) => count(b) - count(a))[0]?.columns ?? 1;
  return { ...withBlocks('tags', [{ columns: widest, blocks }]), left };
}

export function planPages(
  pages: readonly PageParts[],
  use: 'tags first' | 'places' = 'tags first',
): Plan[] {
  const sizes = pages.flatMap(({ letters }) => letters.filter(isInk));
  return withHeadings(
    pages.map((parts) => planOne(parts, use)),
    sizeOfMost(sizes),
  );
}
