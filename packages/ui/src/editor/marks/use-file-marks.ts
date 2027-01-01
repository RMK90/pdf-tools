import type { FileMarkOnPage } from '@pdf-tools/pdf-core';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PageImages, Thumbnail, ToolModel } from '../../model.ts';
import type { PagesState } from '../../pages.ts';
import type { Box } from '../../placement.ts';
import { changeOf, fileKey, toFile, type ChangedMark, type MarkState } from './marked.ts';

/** A mark of the file as it is now. */
export interface ShownMark extends ChangedMark {
  /** Of the mark alone, in place of the one in the picture of the page. */
  readonly picture?: Thumbnail & { readonly box: Box };
}

export interface FileMarksView {
  /** Those of a page that are still there, if they are known yet. The last one lies on top. */
  readonly on: (page: number) => readonly ShownMark[];
  /** The pictures of the pages, without the marks that are shown by themselves. */
  readonly images: PageImages;
  /** Changes when a page needs another picture. */
  readonly edition: (page: number) => string;
}

/** Pixels for one point, and for a whole picture at most. */
const SCALE = 4;
const LONGEST = 2400;

/**
 * The marks that the file has. Each stays a part of the picture of its page until it is chosen or changed. Then the
 * page is drawn without it, and it is shown by itself, so that it can be moved and is never seen twice.
 */
export function useFileMarks(
  model: ToolModel,
  pages: PagesState,
  state: MarkState,
  selected: number | undefined,
): FileMarksView {
  const { page, changed } = state;
  const known = useKnown(model, pages, page);
  const pictures = usePictures(model, wantedOf(known, state, selected));
  const pictureOf = (one: ChangedMark) => pictures.get(nameOf(one));
  /** What is not in the picture of a page any more, or is not to be. */
  const without = (at: number) =>
    wantedOf(known, state, selected)
      .filter((one) => one.page === at && pictures.has(one.key))
      .concat(changed.filter((one) => one.page === at && one.isRemoved === true))
      .filter(({ mark }) => !mark.isHidden)
      .map(({ mark }) => mark.id)
      .sort((one, other) => one - other);

  const latest = useRef(without);
  latest.current = without;
  const [drawn] = useState(() => new Map<number, readonly number[]>());
  const [, setCount] = useState(0);
  const [images] = useState((): PageImages => ({
    ...model.pageImages,
    large: async (at, fit) => {
      const ids = latest.current(at);
      const image = await (ids.length === 0
        ? model.pageImages.large(at, fit)
        : model.ask(at, (engine, id, own) => engine.renderPage(id, own, { fit }, ids)));
      if (image !== undefined) {
        drawn.set(at, ids);
        setCount((count) => count + 1);
      }
      return image;
    },
  }));
  return {
    images,
    edition: (at) => without(at).join(' '),
    on: (at) => {
      const marks =
        known.get(at)?.map((mark) => changeOf(state, fileKey(at, mark.id)) ?? fresh(at, mark)) ??
        changed.filter((one) => one.page === at);
      return marks
        .filter(({ isRemoved }) => isRemoved !== true)
        .map((one) => {
          const picture =
            drawn.get(at)?.includes(one.mark.id) === true ? pictureOf(one) : undefined;
          return picture === undefined ? one : { ...one, picture };
        });
    },
  };
}

const fresh = (page: number, mark: FileMarkOnPage): ChangedMark => ({
  ...{ key: fileKey(page, mark.id), page, mark },
});
const nameOf = ({ key, colour }: ChangedMark) => `${String(key)} ${colour ?? ''}`;

/** Those that need a picture of their own: what was changed, and what is chosen and can be. */
function wantedOf(
  known: ReadonlyMap<number, readonly FileMarkOnPage[]>,
  { page, changed }: MarkState,
  selected: number | undefined,
): readonly ChangedMark[] {
  const kept = changed.filter((one) => one.isRemoved !== true);
  const chosen = changed.some(({ key }) => key === selected)
    ? undefined
    : known.get(page)?.find(({ id }) => fileKey(page, id) === selected);
  // One that keeps its place and its colour stays a part of the page.
  const isAlone = ({ mark: { can } }: ChangedMark) => can.move || can.recolour;
  return [...kept, ...(chosen === undefined ? [] : [fresh(page, chosen)])].filter(isAlone);
}

/** The marks of the open page, and then of the two beside it. They stay the same for as long as the file is open. */
function useKnown(
  model: ToolModel,
  { items }: PagesState,
  page: number,
): ReadonlyMap<number, readonly FileMarkOnPage[]> {
  const [known] = useState(() => new Map<number, readonly FileMarkOnPage[]>());
  const [failed] = useState(() => new Set<number>());
  const isAsking = useRef(false);
  const [count, setCount] = useState(0);
  useEffect(() => {
    // The engine can have been stopped meanwhile.
    failed.clear();
  }, [page]);
  useEffect(() => {
    if (isAsking.current) return;
    const position = items.findIndex((item) => item.page === page);
    const next = [page, items[position + 1]?.page, items[position - 1]?.page].find(
      (one) => one !== undefined && !known.has(one) && !failed.has(one),
    );
    if (next === undefined) return;
    isAsking.current = true;
    void model
      .ask(next, (engine, id, at) => engine.marksOn(id, at))
      .then((marks) => {
        isAsking.current = false;
        if (marks === undefined) failed.add(next);
        else known.set(next, marks);
        setCount((before) => before + 1);
      });
  }, [items, page, count]);
  return known;
}

type Picture = NonNullable<ShownMark['picture']>;
/** By mark and colour. The one before is shown until the engine has drawn the next. */
function usePictures(model: ToolModel, wanted: readonly ChangedMark[]) {
  const [drawn] = useState(() => new Map<string, Picture>());
  const [last] = useState(() => new Map<number, Picture>());
  const [asked] = useState(() => new Set<string>());
  const [, setCount] = useState(0);
  useEffect(() => {
    const missing = wanted.filter((one) => !drawn.has(nameOf(one)) && !asked.has(nameOf(one)));
    for (const [page, here] of Map.groupBy(missing, (one) => one.page)) {
      for (const one of here) asked.add(nameOf(one));
      const side = Math.max(...here.map(({ mark: { box } }) => Math.max(box.width, box.height, 1)));
      const scale = Math.min(SCALE, LONGEST / side);
      void model
        .ask(page, (engine, id, at) =>
          engine.drawMarks(
            id,
            at,
            here.map((one) => ({ ...toFile(one), page: at })),
            scale,
          ),
        )
        .then((pictures) => {
          for (const one of here) {
            const picture = pictures?.find(({ id }) => id === one.mark.id);
            // It is not asked for again before something else is wanted.
            if (picture === undefined) continue;
            asked.delete(nameOf(one));
            drawn.set(nameOf(one), picture);
            last.set(one.key, picture);
          }
          setCount((count) => count + 1);
        });
    }
  });
  useEffect(() => {
    // Large pictures of what nobody looks at any more.
    const names = new Set(wanted.map(nameOf));
    for (const name of drawn.keys()) if (!names.has(name)) drawn.delete(name);
    for (const name of asked) if (!names.has(name)) asked.delete(name);
  }, [wanted.map(nameOf).join()]);
  return {
    has: (key: number) => last.has(key),
    get: (name: string) => drawn.get(name) ?? last.get(Number(name.split(' ')[0])),
  };
}
