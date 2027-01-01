import { latin, type Edit } from '../redact/content.ts';
import type { Layout, Piece } from './layout.ts';
import type { Letters } from './letters.ts';
import { widthInOurs, type OurFonts, type Stands } from './ours.ts';
import { isBlank, type LineLetter, type PageLine } from './page-lines.ts';
import { glyphsOf, type Content, type Glyph, type Show } from './walk.ts';
import { showText, type Named, type Written } from './write.ts';

type Laid = Extract<Layout<LineLetter>, { fits: true }>;
/** Where something new goes among the letters of the file. */
type Place = Pick<Extract<Piece<LineLetter>, { kind: 'new' }>, 'beside' | 'side'>;

/** A letter that the instruction gets, at its place along the line of the page. */
interface Added {
  readonly code: number;
  readonly left: number;
  readonly width: number;
  /** Another one than that of the instruction. */
  readonly font?: Named;
}

/** For a line that is set in fonts of ours. */
interface Ours {
  readonly stands: Stands;
  readonly fonts: OurFonts;
}

/** What becomes of the letters of one instruction. All others stay as they are. */
interface Work {
  readonly gone: Set<string>;
  readonly moved: Map<string, number>;
  readonly before: Map<string, Added[]>;
  readonly after: Map<string, Added[]>;
}

const keyOf = ({ token, nth }: Glyph) => `${String(token)} ${String(nth)}`;
/** Behind a letter that was just placed. */
const placeOf = ({ piece }: Laid['placed'][number]): Place =>
  piece.kind === 'kept' ? { beside: piece.from, side: 'after' } : piece;
/** Units of a page that nobody sees. */
const NOTHING = 0.004;

/**
 * Collects the changes of several lines, since one instruction can hold parts of more than one, and writes
 * each instruction anew once.
 */
export class Rewriting {
  readonly #works = new Map<Show, Work>();

  add(line: PageLine, layout: Laid, letters: Letters, ours?: Ours): void {
    const layers = 1 + Math.max(...line.letters.map(({ twins }) => twins.length));
    for (let layer = 0; layer < layers; layer++) this.#addLayer(line, layout, letters, layer, ours);
  }

  #addLayer(
    line: PageLine,
    layout: Laid,
    letters: Letters,
    layer: number,
    ours: Ours | undefined,
  ): void {
    const own = (letter: LineLetter) => (layer === 0 ? letter : letter.twins[layer - 1]);
    const by = (letter: LineLetter) => (own(letter)?.left ?? 0) - letter.left;
    const kept = new Set<LineLetter>();
    const move = (letter: LineLetter, left: number) => {
      kept.add(letter);
      const twin = own(letter);
      if (twin === undefined || Math.abs(left - letter.left) < NOTHING) return;
      this.#workOf(twin).moved.set(keyOf(twin.glyph), left - letter.left);
    };
    const put = ({ beside, side }: Place, added: Added) => {
      const twin = own(beside);
      if (twin === undefined) return;
      const work = this.#workOf(twin);
      const list = side === 'after' ? work.after : work.before;
      const key = keyOf(twin.glyph);
      list.set(key, [...(list.get(key) ?? []), { ...added, left: added.left + by(beside) }]);
    };
    const write = (place: Place, code: number, left: number) => {
      put(place, { code, left, width: letters.widthOf(code, place.beside) });
    };
    /** Whether a font of ours stands in for the one of this place. */
    const writeInOurs = (place: Place, text: string, left: number): boolean => {
      const { beside } = place;
      const near = ours?.stands.get(beside.glyph.show.font);
      const twin = own(beside);
      if (ours === undefined || near === undefined) return false;
      if (twin === undefined) return true;
      let pen = left;
      for (const letter of text) {
        const width = widthInOurs(near, letter, beside.glyph.show);
        const font = ours.fonts.named(near, twin);
        put(place, { code: ours.fonts.codeOf(near, letter), left: pen, width, font });
        pen += width;
      }
      return true;
    };

    const isWritten = line.letters.some(isBlank) || line.words.length === 1;
    let [nth, last] = [0, undefined as Laid['placed'][number] | undefined];
    // The gaps stand between the letters, each behind the last letter of a word.
    const gaps = layout.gaps.toSorted((a, b) => a.left - b.left);
    for (const placed of layout.placed) {
      const gap = gaps[nth];
      if (gap !== undefined && last !== undefined && placed.left >= gap.right - NOTHING) {
        nth++;
        const place = placeOf(last);
        if (!(isWritten && writeInOurs(place, ' ', gap.left)))
          this.#addGap(line, gap, last, isWritten, { move, write });
      }
      const { piece, left } = placed;
      if (piece.kind === 'kept') {
        // It goes as one of the file, and comes again as one of ours.
        const place = { beside: piece.from, side: 'instead' } as const;
        if (!writeInOurs(place, piece.from.letter ?? '', left)) move(piece.from, left);
      } else if (!writeInOurs(piece, piece.letter, left)) {
        const found = letters.find(piece.letter, piece.beside);
        if (found !== undefined) write(piece, found.code, left);
      }
      last = placed;
    }
    for (const letter of line.letters) {
      const twin = own(letter);
      if (!kept.has(letter) && twin !== undefined) this.#workOf(twin).gone.add(keyOf(twin.glyph));
    }
  }

  #addGap(
    line: PageLine,
    gap: Laid['gaps'][number],
    last: Laid['placed'][number],
    isWritten: boolean,
    {
      move,
      write,
    }: {
      readonly move: (letter: LineLetter, left: number) => void;
      readonly write: (place: Place, code: number, left: number) => void;
    },
  ): void {
    if (gap.after !== undefined) {
      const [before, behind] = [line.words[gap.after], line.words[gap.after + 1]];
      if (before === undefined || behind === undefined) return;
      const from = line.letters[before.last]?.right ?? 0;
      const to = line.letters[behind.first]?.left ?? 0;
      const share = to - from < NOTHING ? 1 : (gap.right - gap.left) / (to - from);
      for (const blank of line.letters.slice(before.last + 1, behind.first))
        move(blank, gap.left + (blank.left - from) * Math.min(share, 1));
      return;
    }
    const place = placeOf(last);
    const { blank } = place.beside.glyph.show.font;
    if (isWritten && blank !== undefined) write(place, blank, gap.left);
  }

  #workOf({ glyph: { show } }: LineLetter): Work {
    const known = this.#works.get(show);
    if (known !== undefined) return known;
    const work: Work = { gone: new Set(), moved: new Map(), before: new Map(), after: new Map() };
    this.#works.set(show, work);
    return work;
  }

  /** What changes in each piece of content. */
  edits(): Map<Content, Edit[]> {
    const edits = new Map<Content, Edit[]>();
    const add = (content: Content, edit: Edit) => {
      const own = edits.get(content) ?? [];
      edits.set(content, own);
      if (!own.some(({ start }) => start === edit.start)) own.push(edit);
    };
    for (const [show, work] of this.#works) {
      const { gone, before, after, moved } = work;
      if (gone.size + before.size + after.size + moved.size === 0) continue;
      add(show.content, { start: show.start, end: show.end, text: ` ${written(show, work)} ` });
      // What is copied instead of the letters would say the old words.
      if (gone.size + before.size + after.size === 0) continue;
      for (const { content, start, end } of show.marks.labels)
        add(content, { start, end, text: ' ' });
    }
    return edits;
  }
}

function written(show: Show, { gone, moved, before, after }: Work): string {
  const own: Named = { name: show.fontName, size: show.size, step: show.font.step ?? 1 };
  const unit = Math.hypot(show.matrix[0], show.matrix[1]);
  const [ux, uy] = [show.matrix[0] / unit, show.matrix[1] / unit];
  const start = show.matrix[4] * ux + show.matrix[5] * uy;
  const letters: Written[] = [];
  let end = 0;
  const add = (list: readonly Added[] | undefined) => {
    for (const { code, left, width, font = own } of list ?? [])
      letters.push({ code, at: (left - start) / unit, advance: width / unit, font });
  };
  for (const glyph of glyphsOf(show)) {
    const key = keyOf(glyph);
    end = glyph.along + glyph.advance;
    add(before.get(key));
    if (!gone.has(key)) {
      const at = glyph.along + (moved.get(key) ?? 0) / unit;
      letters.push({ code: glyph.code, at, advance: glyph.advance, font: own });
    }
    add(after.get(key));
  }
  return `${linesBefore(show)}${showText(letters, own, show.stretch, endOf(show, end))}`;
}

/** Numbers behind the last string move what follows, too. */
function endOf({ content, operands, operator, size, stretch }: Show, end: number): number {
  if (operator !== 'TJ') return end;
  let last = 0;
  for (const token of operands) {
    if (token.kind === 'string' || token.kind === 'hex') last = 0;
    if (token.kind === 'number') last += Number(latin(content.bytes, token.start, token.end));
  }
  return end - (last / 1000) * size * stretch;
}

/** Two instructions also go to the next line first. */
function linesBefore({ operator, operands, content: { bytes } }: Show): string {
  if (operator === "'") return 'T* ';
  if (operator !== '"') return '';
  const [word, letter] = operands.map(({ start, end }) => latin(bytes, start, end));
  return `${word ?? '0'} Tw ${letter ?? '0'} Tc T* `;
}
