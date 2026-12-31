import type { Box } from '../letter.ts';
import { isPicture, isTag, type PlacedPicture, type Tag, type TagChild } from './parts.ts';

/** In points. A tag that goes on in the line of another begins where that one ends. */
const TOUCH = 1.5;
const HEIGHT = 3;

const boxesIn = (tag: Tag): Box[] =>
  tag.children.flatMap((child) =>
    isTag(child) ? boxesIn(child) : isPicture(child) ? [] : [child],
  );

/** Whether the first line of a tag goes on in the line of this box, in either direction of reading. */
const goesOnAt = (box: Box, first: Box): boolean =>
  Math.abs(box[1] - first[1]) < HEIGHT &&
  Math.abs(box[3] - first[3]) < HEIGHT &&
  (Math.abs(first[0] - box[2]) < TOUCH || Math.abs(first[2] - box[0]) < TOUCH);

/**
 * Some programs begin a new paragraph in the middle of a line: at a link, at letters that lean, or where a
 * paragraph comes from the page before. Two blocks cannot share a line, so they are one again. Others name the
 * parts of a paragraph in another order than they stand in.
 */
export function withWholeLines(tags: Tag, isParagraph: (tag: Tag) => boolean): Tag {
  const all: { readonly tag: Tag; readonly boxes: Box[] }[] = [];
  const collect = (tag: Tag) => {
    if (tag.name === 'Table' || tag.name === 'Artifact') return;
    if (isParagraph(tag)) {
      const boxes = boxesIn(tag);
      if (boxes.length > 0) all.push({ tag, boxes });
    } else for (const child of tag.children) if (isTag(child)) collect(child);
  };
  collect(tags);
  const byTop = Map.groupBy(
    all.flatMap((own) => own.boxes.map((box) => ({ own, box }))),
    ({ box }) => Math.round(box[1] / HEIGHT),
  );
  /** To which tag the children of another go. */
  const into = new Map<Tag, Tag>();
  const homeOf = (tag: Tag): Tag => {
    const next = into.get(tag);
    return next === undefined ? tag : homeOf(next);
  };
  for (const own of all) {
    const [first] = own.boxes;
    if (first === undefined) continue;
    const key = Math.round(first[1] / HEIGHT);
    const found = [key - 1, key, key + 1]
      .flatMap((near) => byTop.get(near) ?? [])
      .find((other) => homeOf(other.own.tag) !== homeOf(own.tag) && goesOnAt(other.box, first));
    if (found !== undefined) into.set(homeOf(own.tag), homeOf(found.own.tag));
  }
  /** Its parts are named in another order than they stand in, such as a link before the line above it. */
  const isMixed = (boxes: readonly Box[]) =>
    boxes.some((box, at) => boxes.slice(0, Math.max(0, at - 1)).some((one) => goesOnAt(one, box)));
  const mixed = new Set(all.filter(({ boxes }) => isMixed(boxes)).map(({ tag }) => tag));
  if (into.size === 0 && mixed.size === 0) return tags;
  const homes = new Set(into.values());
  // The one that stands first in the tags is where the whole paragraph stands.
  const groups = Map.groupBy(
    all.filter(({ tag }) => into.has(tag) || homes.has(tag) || mixed.has(tag)),
    ({ tag }) => homeOf(tag),
  );
  const changed = new Map<Tag, Tag | undefined>();
  for (const group of groups.values()) {
    const [first, ...others] = group.map(({ tag }) => tag);
    if (first === undefined) continue;
    const children = [
      ...inLines([first, ...others].flatMap(boxesIn)),
      ...[first, ...others].flatMap(picturesIn),
    ];
    changed.set(first, { ...first, children });
    for (const other of others) changed.set(other, undefined);
  }
  const rebuilt = (tag: Tag): Tag => ({
    ...tag,
    children: tag.children.flatMap((child): TagChild[] => {
      if (!isTag(child)) return [child];
      if (!changed.has(child)) return [rebuilt(child)];
      const own = changed.get(child);
      return own === undefined ? [] : [own];
    }),
  });
  return rebuilt(tags);
}

const picturesIn = (tag: Tag): PlacedPicture[] =>
  tag.children.flatMap((child) =>
    isTag(child) ? picturesIn(child) : isPicture(child) ? [child] : [],
  );

/** The boxes of several tags, line after line. */
function inLines(boxes: readonly Box[]): Box[] {
  const lines: Box[][] = [];
  for (const box of boxes.toSorted((one, other) => one[1] - other[1])) {
    const last = lines.at(-1);
    if (last?.[0] !== undefined && box[1] - last[0][1] < HEIGHT) last.push(box);
    else lines.push([box]);
  }
  return lines.flatMap((line) => line.toSorted((one, other) => one[0] - other[0]));
}
