import type { SavedFile } from './file.ts';
import { isDict, Ref, type Dict, type Value } from './values.ts';

/**
 * A mark that was taken out or changed, by where it was or what it said (docs/tools/edit-pdf-marks.md). Another one
 * that stays can look just like it or say the same, so this many may be there.
 */
export interface GoneMark {
  /** "label" is what the file said of the mark to those who have pages read to them. */
  readonly type: string;
  readonly rect?: readonly number[];
  readonly text?: string;
  readonly most: number;
}

/** The writing of a number leaves out what nobody sees. */
const NEAR = 0.004;

/** Looks at every object, also at one that nothing leads to any more. */
export async function holdsMarks(
  file: SavedFile,
  gone: readonly GoneMark[],
  readable: (bytes: Uint8Array) => string,
): Promise<boolean> {
  const byNumber = new Map(file.objects.map((one) => [one.number, one.value]));
  const at = (value: Value | undefined) =>
    value instanceof Ref ? byNumber.get(value.number) : value;
  const textIn = async (value: Value | undefined, holder: number) => {
    const own = at(value);
    if (!(own instanceof Uint8Array)) return '';
    const text = readable(await file.textOf(value instanceof Ref ? value.number : holder, own));
    return text.replace(/\r\n?/g, '\n').trim();
  };
  const marks: { type: string; rect: number[]; texts: string[] }[] = [];
  const labels = new Set<string>();
  const lost = (value: Value | undefined): boolean => {
    const own = at(value);
    if (Array.isArray(own)) return (own as readonly Value[]).some(lost);
    return isDict(own) && own.get('Type') === 'OBJR' && !isDict(at(own.get('Obj')));
  };
  for (const { number, value } of file.objects) {
    for (const own of listsIn(value)) {
      const type = at(own.get('Subtype'));
      const rect = at(own.get('Rect'));
      if (typeof type === 'string' && Array.isArray(rect)) {
        const texts = [
          await textIn(own.get('Contents'), number),
          withoutTags(await textIn(own.get('RC'), number)),
        ];
        const sides = (rect as readonly Value[]).map(at).filter((side) => typeof side === 'number');
        marks.push({ type, rect: sides, texts });
      } else if (own.get('S') !== undefined && lost(own.get('K'))) {
        for (const name of ['Alt', 'ActualText', 'E', 'T'])
          labels.add(await textIn(own.get(name), number));
      }
    }
  }
  const isLeft = gone.some(({ type, rect, text, most }) => {
    if (type === 'label') return text !== undefined && labels.has(text);
    if (rect !== undefined) {
      const same = marks.filter(
        (one) =>
          one.type === type &&
          one.rect.length === rect.length &&
          one.rect.every((side, nth) => Math.abs(side - (rect[nth] ?? 0)) < NEAR),
      );
      return same.length > most;
    }
    const saying = marks.filter(({ texts }) => text !== undefined && texts.includes(text));
    // The popup of a mark repeats it.
    const popups = saying.filter((one) => one.type === 'Popup').length;
    return Math.max(popups, saying.length - popups) > most;
  });
  return isLeft || hasLoosePicture(file);
}

function* listsIn(value: Value): Generator<Dict> {
  if (Array.isArray(value)) for (const one of value as readonly Value[]) yield* listsIn(one);
  if (!isDict(value)) return;
  yield value;
  for (const inner of value.values()) yield* listsIn(inner);
}

const LETTERS: Readonly<Record<string, string>> = {
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  amp: '&',
};
const withoutTags = (rich: string) =>
  rich
    .replace(/<br[^>]*>|<\/p>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(lt|gt|quot|apos|amp);/g, (_, name: string) => LETTERS[name] ?? '')
    .trim();

/** What a mark looked like, which nothing leads to: its words could be read there. */
function hasLoosePicture({ objects, trailers }: SavedFile): boolean {
  const byNumber = new Map(objects.map((one) => [one.number, one.value]));
  const reached = new Set<number>();
  const open: Value[] = [...trailers];
  for (let value = open.pop(); value !== undefined; value = open.pop()) {
    if (value instanceof Ref) {
      if (reached.has(value.number)) continue;
      reached.add(value.number);
      const target = byNumber.get(value.number);
      if (target !== undefined) open.push(target);
    } else if (Array.isArray(value)) open.push(...(value as readonly Value[]));
    else if (isDict(value)) open.push(...value.values());
  }
  return objects.some(
    ({ number, value }) => isDict(value) && value.get('Subtype') === 'Form' && !reached.has(number),
  );
}
