import type { Box, PageGoal, PlacedWord } from '@pdf-tools/pdf-core';
import { useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import { placeStyle } from '../page-stage.tsx';
import type { PageShape } from '../pages.ts';
import { turnedStyle } from '../picture.tsx';
import { pageOf, type TurnedPage } from '../turned.ts';
import { useRead, type PageReads, type ReadPage } from './reads.ts';
import { boxesOf, findIn, isRtlWord, type Range } from './search.ts';

/** What was looked for, and the one place of it that people are at. */
export interface Found {
  readonly query: string;
  /** Which of the places on this page, from 0. */
  readonly now: number | undefined;
}

interface Props {
  readonly reads: PageReads;
  readonly page: number;
  readonly shape: TurnedPage;
  readonly isOpen: boolean;
  /** Of the page on the screen, in pixels for each point. */
  readonly scale: number;
  readonly found: Found | undefined;
  /** Its name, or undefined for one that leads to a page that was deleted. */
  readonly linkName: (to: PageGoal | { readonly address: string }) => string | undefined;
  readonly onLink: (to: PageGoal | { readonly address: string }) => void;
}

/**
 * The words of a page, unseen over its picture, for the browser to select and copy and for screen
 * readers, with what was found and the links (docs/tools/edit-pdf-reader.md).
 */
export function PageText({ reads, page, shape, isOpen, scale, found, linkName, onLink }: Props) {
  const read = useRead(reads, page);
  /** As it was before any turn here. The whole layer is turned with the page. */
  const own = pageOf({}, shape);
  const { width, height } = own;
  // The same elements for the same words, so that scrolling and searching leave them alone.
  const words = useMemo(
    () => read && <Words words={read.words} page={{ width, height }} />,
    [read, width, height],
  );
  const query = found?.query ?? '';
  const ranges = useMemo(
    () => (read === undefined ? [] : findIn(read.written, query)),
    [read, query],
  );
  if (read === undefined) return null;
  return (
    <div class="turned page-text" data-under="" style={turnedStyle(shape.by, shape)}>
      <Marks {...{ read, ranges, page: own }} now={found?.now} />
      <div
        class="page-words"
        style={{ inlineSize: px(width), blockSize: px(height), scale: String(scale) }}
      >
        {words}
      </div>
      {read.links.map(({ box, to }, at) => {
        const name = linkName(to);
        return (
          name !== undefined && (
            <button
              key={at}
              type="button"
              class="page-link"
              style={placeStyle(sizeOf(box), own)}
              aria-label={name}
              title={name}
              tabIndex={isOpen ? 0 : -1}
              onClick={(event) => {
                // It is no click on the page, which would begin a text.
                event.stopPropagation();
                onLink(to);
              }}
            />
          )
        );
      })}
    </div>
  );
}

const sizeOf = ([left, top, right, bottom]: Box) => ({
  x: left,
  y: top,
  width: right - left,
  height: bottom - top,
});

function Marks({
  read,
  ranges,
  now,
  page,
}: {
  readonly read: ReadPage;
  readonly ranges: readonly Range[];
  readonly now: number | undefined;
  readonly page: PageShape;
}) {
  return ranges.flatMap((range, at) =>
    boxesOf(read.words, range).map((box, part) => (
      <div
        key={`${String(at)}-${String(part)}`}
        class="page-found"
        data-now={at === now}
        style={placeStyle(sizeOf(box), page)}
      />
    )),
  );
}

/**
 * Each word as wide as it is on the page, with the space after it, so that a selection has no gaps. A point is
 * a pixel here, and the layer around them is as large as the page is seen. So letters never get so small that
 * a browser makes them larger again, and a change of the size leaves the words alone.
 */
function Words({
  words,
  page: { width, height },
}: {
  readonly words: readonly PlacedWord[];
  readonly page: PageShape;
}) {
  const first = useRef<HTMLSpanElement>(null);
  const heights = heightsOf(words);
  const placed = words.map((word, at) => {
    const next = words[at + 1];
    const isLast = next?.line !== word.line;
    const [left, , right] = reaching(word, isLast ? undefined : next);
    const [top, bottom] = heights.get(word) ?? [word.box[1], word.box[3]];
    const [across, down] = [right - left, bottom - top];
    // Text that runs up or down the page.
    const isUpright = word.text.length > 1 && down > across * 2;
    return {
      text: isLast ? `${word.text}\n` : `${word.text} `,
      ...(isUpright ? { length: down, size: across } : { length: across, size: down }),
      isUpright,
      // Lines that run down begin at the top right.
      inline: isUpright ? top : left,
      block: isUpright ? width - right : top,
    };
  });
  // The browser alone knows which letters it draws these with, and how wide they are. All are measured
  // before any is changed, so that it arranges them once.
  useLayoutEffect(() => {
    const spans = Array.from(first.current?.parentElement?.children ?? []) as HTMLElement[];
    const scales = spans.map((span, at) => {
      const { length = 0, isUpright = false } = placed[at] ?? {};
      const { width, height } = getComputedStyle(span);
      const natural = parseFloat(isUpright ? height : width);
      return natural > 0 ? length / natural : 1;
    });
    for (const [at, span] of spans.entries()) {
      const { isUpright = false } = placed[at] ?? {};
      span.style.transform = `${isUpright ? 'scaleY' : 'scaleX'}(${String(scales[at])})`;
    }
  }, [words, width, height]);
  return (
    <>
      {placed.map(({ text, size, isUpright, inline, block }, at) => (
        <span
          key={at}
          ref={at === 0 ? first : null}
          data-word={at}
          data-upright={isUpright || undefined}
          style={{
            insetInlineStart: px(inline),
            insetBlockStart: px(block),
            fontSize: px(size),
          }}
        >
          {text}
        </span>
      ))}
    </>
  );
}

/** A selected line is one band, so its words are all as high. Another size of letters in it stays as it is. */
function heightsOf(
  words: readonly PlacedWord[],
): ReadonlyMap<PlacedWord, readonly [number, number]> {
  const heights = new Map<PlacedWord, readonly [number, number]>();
  const lines = new Map<number, PlacedWord[]>();
  for (const word of words) lines.set(word.line, [...(lines.get(word.line) ?? []), word]);
  for (const line of lines.values()) {
    const top = Math.min(...line.map(({ box }) => box[1]));
    const bottom = Math.max(...line.map(({ box }) => box[3]));
    for (const word of line) {
      const [, above, , below] = word.box;
      const isLevel = (word.turn ?? 0) % 180 === 0;
      if (isLevel && bottom - top < (below - above) * ALIKE) heights.set(word, [top, bottom]);
    }
  }
  return heights;
}

const px = (points: number) => `${String(points)}px`;

/** A band is at most so many times as high as the letters of a word in it. */
const ALIKE = 1.6;
/** In points: the edges of two words are seldom whole pixels, and the page would show through between them. Enough for a phone too,
 * where a point is little more than half a pixel. */
const OVERLAP = 2;

/** Up to the next word, and a little into it, if that is where the line goes on. */
function reaching({ text, box }: PlacedWord, next: PlacedWord | undefined): Box {
  if (next === undefined) return box;
  const [left, top, right, bottom] = box;
  const most = (bottom - top) * 1.5;
  if (isRtlWord(text)) {
    const gap = left - next.box[2];
    return gap > 0 && gap < most ? [next.box[2] - OVERLAP, top, right, bottom] : box;
  }
  const gap = next.box[0] - right;
  return gap > 0 && gap < most ? [left, top, next.box[0] + OVERLAP, bottom] : box;
}
