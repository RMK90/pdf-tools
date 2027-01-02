import type { FileMark, FileMarkKind, FileWords } from '@pdf-tools/pdf-core';
import { useEffect, useState } from 'preact/hooks';
import type { ToolModel } from '../../model.ts';
import type { PagesState } from '../../pages.ts';
import { seenBox, type TurnedPage } from '../../turned.ts';
import type { DrawState } from '../draw/drawn.ts';
import { fileKey, type MarkState } from './marked.ts';

/** One line of the list "Comments". */
export interface Comment extends FileWords {
  /** Of the thing on the page. */
  readonly key: number;
  readonly page: number;
  readonly kind: FileMarkKind;
  /** How far down on its page it is now, from 0 to 1. */
  readonly share: number;
  readonly isHidden: boolean;
  readonly replies: readonly FileWords[];
}

/** In the list at most. */
export const MOST_COMMENTS = 2000;

export type MarksByPage = ReadonlyMap<number, readonly FileMark[]>;

/** Of the file, the drawings and the marks along words, by page as the pages stand now, and down each page. */
export function commentsOf(
  inFile: MarksByPage,
  { added, changed }: MarkState,
  drawn: DrawState,
  order: readonly number[],
  seenPage: (page: number) => TurnedPage | undefined,
  /** A copy of a page has the marks of that page, each its own. */
  originOf: (page: number) => number = (page) => page,
): Comment[] {
  const now = new Map(changed.map((one) => [one.key, one]));
  const byPage = Map.groupBy([...added, ...drawn.items], ({ page }) => page);
  return order.flatMap((page) => {
    const marks = inFile.get(originOf(page)) ?? [];
    const placed = byPage.get(page) ?? [];
    // Most pages have none, and a long file has many pages.
    if (marks.length + placed.length === 0) return [];
    const seen = seenPage(page);
    if (seen === undefined) return [];
    const shareOf = ({ y, height }: { readonly y: number; readonly height: number }) =>
      Math.min(Math.max((y + height / 2) / seen.height, 0), 1);
    const ofFile = marks.flatMap((mark): Comment[] => {
      const key = fileKey(page, mark.id);
      const change = now.get(key);
      if (change?.isRemoved === true) return [];
      const { text, isHidden, replies, kind, box, author, date } = mark;
      const { x, y } = change?.by ?? { x: 0, y: 0 };
      const isSame = change?.text === undefined;
      return [
        {
          ...{ key, page, kind, isHidden, replies, text: change?.text ?? text },
          // A changed text is nobody's until somebody signs it elsewhere.
          ...(isSame && author !== undefined && { author }),
          ...(isSame && date !== undefined && { date }),
          share: shareOf(seenBox({}, { ...box, x: box.x + x, y: box.y + y }, seen).box),
        },
      ];
    });
    const own = placed.map((one): Comment => {
      const plain = { key: one.key, page, isHidden: false, replies: [] };
      if ('areas' in one) {
        const [first = { x: 0, y: 0, width: 0, height: 0 }] = one.areas;
        const { box } = seenBox({}, first, seen);
        return { ...plain, kind: one.kind, text: one.text || one.words, share: shareOf(box) };
      }
      const { box } = seenBox(one, one.box, seen);
      const kind = one.kind === 'pen' ? 'ink' : one.kind;
      return { ...plain, kind, text: 'text' in one ? one.text : '', share: shareOf(box) };
    });
    return [...ofFile, ...own].sort((one, other) => one.share - other.share);
  });
}

/** In ms: how long the engine reads before it draws pages again. */
const STEP = 40;

/** Reads the marks of all pages, a few pages at a time, once people ask for them. */
export function useAllMarks(
  model: ToolModel,
  { shapes: { length: total }, copies }: Pick<PagesState, 'shapes' | 'copies'>,
  isWanted: boolean,
) {
  const [found] = useState(() => new Map<number, readonly FileMark[]>());
  const [read, setNext] = useState(0);
  // What a copy has is known from its page.
  let next = read;
  while (copies.has(next)) next++;
  useEffect(() => {
    if (!isWanted || next >= total) return undefined;
    let isCurrent = true;
    void model
      .ask(next, async (engine, id, at) => ({
        // Its file begins here, among all pages.
        first: next - at,
        ...(await engine.marksFrom(id, at, STEP)),
      }))
      .then((step) => {
        if (!isCurrent) return;
        // A page that cannot be read has nothing to show.
        for (const { page, marks } of step?.pages ?? [])
          found.set((step?.first ?? 0) + page, marks);
        setNext(step === undefined ? next + 1 : step.first + step.next);
      });
    return () => {
      isCurrent = false;
    };
  }, [isWanted, next, total]);
  return { found, isDone: next >= total, next };
}
