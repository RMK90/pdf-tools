import type { Box, PageGoal, PlacedWord } from '@pdf-tools/pdf-core';
import { useMemo } from 'preact/hooks';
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
  readonly found: Found | undefined;
  /** Its name, or undefined for one that leads to a page that was deleted. */
  readonly linkName: (to: PageGoal | { readonly address: string }) => string | undefined;
  readonly onLink: (to: PageGoal | { readonly address: string }) => void;
}

/**
 * The words of a page, unseen over its picture, for the browser to select and copy and for screen
 * readers, with what was found and the links (docs/tools/edit-pdf-reader.md).
 */
export function PageText({ reads, page, shape, isOpen, found, linkName, onLink }: Props) {
  const read = useRead(reads, page);
  /** As it was before any turn here. The whole layer is turned with the page. */
  const own = pageOf({}, shape);
  const { width, height } = own;
  // The same elements for the same words, so that scrolling and searching leave them alone.
  const words = useMemo(
    () => read && <Words words={read.words} page={{ width, height }} seenWidth={shape.width} />,
    [read, width, height, shape.width],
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
      {words}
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

let ruler: CanvasRenderingContext2D | null | undefined;
/** How wide the browser writes it, in multiples of the size of its letters. */
function widthOf(text: string): number {
  ruler ??= document.createElement('canvas').getContext('2d');
  if (!ruler) return text.length / 2;
  ruler.font = '100px sans-serif';
  return ruler.measureText(text).width / 100;
}

/** Each word as wide as it is on the page, with the space after it, so that a selection has no gaps. */
function Words({
  words,
  page: { width, height },
  seenWidth,
}: {
  readonly words: readonly PlacedWord[];
  readonly page: PageShape;
  /** Of the page as it is turned now, which is what the sizes of letters are shares of. */
  readonly seenWidth: number;
}) {
  return (
    <>
      {words.map((word, at) => {
        const next = words[at + 1];
        const isLast = next?.line !== word.line;
        const text = isLast ? `${word.text}\n` : `${word.text} `;
        const [left, top, right, bottom] = reaching(word, isLast ? undefined : next);
        const [across, down] = [right - left, bottom - top];
        // Text that runs up or down the page.
        const isUpright = word.text.length > 1 && down > across * 2;
        const [length, size] = isUpright ? [down, across] : [across, down];
        const scale = length / Math.max(widthOf(isLast ? word.text : text) * size, 0.01);
        return (
          <span
            key={at}
            data-word={at}
            data-upright={isUpright || undefined}
            style={{
              // Lines that run down begin at the top right.
              insetInlineStart: percent(isUpright ? top / height : left / width),
              insetBlockStart: percent(isUpright ? 1 - right / width : top / height),
              fontSize: `${String((size / seenWidth) * 100)}cqi`,
              transform: isUpright ? `scaleY(${String(scale)})` : `scaleX(${String(scale)})`,
            }}
          >
            {text}
          </span>
        );
      })}
    </>
  );
}

const percent = (share: number) => `${String(share * 100)}%`;

/** Up to the next word, if that is where the line goes on. */
function reaching({ text, box }: PlacedWord, next: PlacedWord | undefined): Box {
  if (next === undefined) return box;
  const [left, top, right, bottom] = box;
  const most = (bottom - top) * 1.5;
  if (isRtlWord(text)) {
    const gap = left - next.box[2];
    return gap > 0 && gap < most ? [next.box[2], top, right, bottom] : box;
  }
  const gap = next.box[0] - right;
  return gap > 0 && gap < most ? [left, top, next.box[0], bottom] : box;
}
