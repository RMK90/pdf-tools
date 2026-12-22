import { catalogueOf, type Copier, type Pdf, type PdfObject } from './copier.ts';

export interface Bookmark {
  /** Everything but the references to other bookmarks. */
  readonly entries: PdfObject;
  readonly isOpen: boolean;
  readonly children: readonly Bookmark[];
}

const KEPT = ['Title', 'Dest', 'A', 'C', 'F'];

/**
 * Reads the bookmarks of a source, as copies for the new file. A bookmark whose page was left
 * behind goes, and the bookmarks below it take its place. A bookmark that only groups others goes
 * when none of them is left.
 */
export function copyOutline(source: Pdf, copier: Copier): Bookmark[] {
  const seen = new Set<number>();
  const below = (parent: PdfObject): Bookmark[] => {
    const found: Bookmark[] = [];
    // Damaged files can contain loops.
    for (
      let item = parent.get('First');
      item.isDictionary() && !seen.has(item.asIndirect());
      item = item.get('Next')
    ) {
      seen.add(item.asIndirect());
      const picked = source.newDictionary();
      for (const key of KEPT) {
        const value = item.get(key);
        if (!value.isNull()) picked.put(key, value);
      }
      const count = item.get('Count');
      const isOpen = !(count.isNumber() && count.asNumber() < 0);
      const children = below(item);
      if (copier.leadsLeftBehind(picked)) {
        found.push(...children);
        continue;
      }
      // A group goes once none of its bookmarks is left. Any other bookmark stays as it was.
      const isEmptied =
        !hasTarget(picked) && children.length === 0 && item.get('First').isDictionary();
      if (!isEmptied) found.push({ entries: copier.copy(picked), isOpen, children });
    }
    return found;
  };
  const outlines = catalogueOf(source).get('Outlines');
  return outlines.isDictionary() ? below(outlines) : [];
}

/** Leads somewhere: to a place in the document, or out of it. */
function hasTarget(entries: PdfObject): boolean {
  return !entries.get('Dest').isNull() || !entries.get('A').isNull();
}

/** One bookmark for a whole file. */
export function fileBookmark(
  target: Pdf,
  title: string,
  firstPage: PdfObject,
  children: readonly Bookmark[],
): Bookmark {
  const destination = target.newArray();
  destination.push(firstPage);
  destination.push(target.newName('Fit'));
  const entries = target.newDictionary();
  entries.put('Title', target.newString(title));
  entries.put('Dest', destination);
  return { entries, isOpen: true, children };
}

export function writeOutline(target: Pdf, bookmarks: readonly Bookmark[]): void {
  if (bookmarks.length === 0) return;

  /** Returns how many bookmarks show below the parent when it is open. */
  const write = (items: readonly Bookmark[], parent: PdfObject): number => {
    const refs = items.map(({ entries }) => target.addObject(entries));
    let visible = 0;
    for (const [index, { children, isOpen }] of items.entries()) {
      const ref = refs[index];
      if (ref === undefined) continue;
      ref.put('Parent', parent);
      const [previous, next] = [refs[index - 1], refs[index + 1]];
      if (previous !== undefined) ref.put('Prev', previous);
      if (next !== undefined) ref.put('Next', next);
      visible += 1;
      if (children.length === 0) continue;
      const inside = write(children, ref);
      ref.put('Count', target.newInteger(isOpen ? inside : -inside));
      if (isOpen) visible += inside;
    }
    parent.put('First', refs[0]);
    parent.put('Last', refs.at(-1));
    return visible;
  };

  const outlines = target.addObject(target.newDictionary());
  outlines.put('Type', target.newName('Outlines'));
  outlines.put('Count', target.newInteger(write(bookmarks, outlines)));
  catalogueOf(target).put('Outlines', outlines);
}
