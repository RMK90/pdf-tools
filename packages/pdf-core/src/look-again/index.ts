import type { DocumentProperties } from '../properties.ts';
import { readSaved, type SavedFile } from './file.ts';
import { holdsMarks, type GoneMark } from './marks.ts';
import { isDict, Ref, type Dict, type Value } from './values.ts';

/** What a result must not hold any more, each found by the entries that only such a thing has. */
export type Trace =
  | 'properties'
  | 'private-notes'
  | 'thumbnails'
  | 'attachments'
  | 'scripts'
  | 'launch'
  | 'submit'
  | 'web-links'
  | 'comments'
  | 'answers'
  | 'hidden-layers'
  | 'versions'
  | 'labels'
  | 'password'
  | 'camera';

/** What a tool promised about the file that it is about to hand over. */
export interface Promised {
  readonly without?: readonly Trace[];
  /** It says exactly this about itself. */
  readonly says?: DocumentProperties;
  /** It holds this many pages, also counting those that nothing leads to. */
  readonly pages?: number;
  /** Marks that were taken out or changed, as they were. */
  readonly marks?: readonly GoneMark[];
}

/** What is not as it was promised. */
export type Left = Trace | 'says' | 'pages' | 'marks' | 'unreadable';

/**
 * Looks at a finished file before anybody gets it. Shares nothing with the engine and with the code
 * that took things out, so that a mistake there is not repeated here (docs/tools/look-again.md).
 */
export async function lookAgain(
  bytes: Uint8Array,
  password: string | undefined,
  { without = [], says, pages, marks = [] }: Promised,
): Promise<Left[]> {
  let file: SavedFile;
  try {
    file = await readSaved(bytes, password);
  } catch {
    return ['unreadable'];
  }
  const lists = listsIn(file);
  const left: Left[] = without.filter((trace) => SIGNS[trace](file, lists));
  if (says !== undefined && !(await saysOnly(file, says))) left.push('says');
  if (pages !== undefined) {
    const count = lists.filter(({ entries }) => entries.get('Type') === 'Page').length;
    if (count > pages) left.push('pages');
  }
  if (marks.length > 0 && (await holdsMarks(file, marks, readable))) left.push('marks');
  return left;
}

interface List {
  readonly entries: Dict;
  /** The name under which it stands in another one. */
  readonly under: string;
  /** Its keys are names that somebody chose, as those of fonts and pictures. */
  readonly isNaming: boolean;
  readonly data?: Uint8Array | undefined;
}

const NAMING = new Set(
  (
    'Font XObject ExtGState ColorSpace Pattern Shading Properties CharProcs Dests RoleMap ClassMap ' +
    'N R D Colorants Fonts'
  ).split(' '),
);

/** Every list of entries in the file, also those inside others. */
function listsIn({ objects, trailers }: SavedFile): List[] {
  const lists: List[] = [];
  const naming = new Set<number>();
  const visit = (value: Value, under: string, data?: Uint8Array, number?: number) => {
    if (Array.isArray(value)) for (const item of value as readonly Value[]) visit(item, under);
    if (!isDict(value)) return;
    const isNaming =
      number === undefined ? NAMING.has(under) && !hasKind(value) : naming.has(number);
    lists.push({ entries: value, under, isNaming, data });
    for (const [key, inner] of value) visit(inner, isNaming ? '' : key);
  };
  // First, which objects are such lists of names.
  const note = (value: Value) => {
    if (Array.isArray(value)) (value as readonly Value[]).forEach(note);
    if (!isDict(value)) return;
    for (const [key, inner] of value) {
      if (inner instanceof Ref && NAMING.has(key)) {
        const target = objects.find(({ number }) => number === inner.number)?.value;
        if (isDict(target) && !hasKind(target)) naming.add(inner.number);
      } else note(inner);
    }
  };
  for (const { value } of objects) note(value);
  for (const { value, data, number } of objects) visit(value, '', data, number);
  for (const trailer of trailers) if (trailer.get('Type') !== 'XRef') visit(trailer, '');
  return lists;
}

const hasKind = (list: Dict) =>
  ['Type', 'Subtype', 'S', 'Length'].some((key) => list.get(key) !== undefined);
const has = (value: Value | undefined) => value !== undefined && value !== null;
const isFull = (value: Value | undefined) =>
  value !== undefined && ((Array.isArray(value) && value.length > 0) || value instanceof Ref);

const MEDIA = ['FileAttachment', 'Sound', 'Movie', 'Screen', 'RichMedia', '3D'];
/** The kinds of annotation that are part of a page and no comment. */
const NO_COMMENT = [...MEDIA, 'Link', 'Widget'];
const LABELS = ['Outlines', 'StructTreeRoot', 'Names', 'Dests', 'OpenAction', 'PageLabels'];

const isOneOf = (names: readonly string[], value: Value | undefined) =>
  typeof value === 'string' && names.includes(value);

type Sign = (file: SavedFile, lists: readonly List[]) => boolean;
const key =
  (...names: readonly string[]): Sign =>
  (_, lists) =>
    lists.some(
      ({ entries, isNaming }) => !isNaming && names.some((name) => has(entries.get(name))),
    );
const action =
  (...kinds: readonly string[]): Sign =>
  (_, lists) =>
    lists.some(({ entries }) => isOneOf(kinds, entries.get('S')));
const kind =
  (...kinds: readonly string[]): Sign =>
  (_, lists) =>
    lists.some(({ entries }) => isOneOf(kinds, entries.get('Type')));
const isNote = ({ entries }: List) => has(entries.get('Subtype')) && has(entries.get('Rect'));
const any =
  (...signs: readonly Sign[]): Sign =>
  (file, lists) =>
    signs.some((sign) => sign(file, lists));

const SIGNS: Readonly<Record<Trace, Sign>> = {
  properties: any(
    ({ trailers }) => trailers.some((trailer) => has(trailer.get('Info'))),
    key('Metadata', 'LastModified'),
    kind('Metadata'),
  ),
  'private-notes': key('PieceInfo'),
  thumbnails: key('Thumb'),
  attachments: any(
    key('EF', 'EmbeddedFiles', 'AF', 'Collection'),
    kind('EmbeddedFile'),
    (_, lists) => lists.some((list) => isNote(list) && isOneOf(MEDIA, list.entries.get('Subtype'))),
  ),
  // The other description of a form can hold scripts too, in a stream of its own.
  scripts: any(key('JS', 'JavaScript', 'XFA'), action('JavaScript')),
  launch: action('Launch'),
  submit: action('SubmitForm', 'ImportData'),
  'web-links': action('URI', 'GoToR', 'GoToE'),
  comments: (_, lists) =>
    lists.some((list) => isNote(list) && !isOneOf(NO_COMMENT, list.entries.get('Subtype'))),
  answers: (_, lists) =>
    lists.some(({ entries }) => isAnswered(entries) || has(entries.get('XFA'))),
  'hidden-layers': (_, lists) =>
    lists.some(
      ({ entries, under }) =>
        under === 'D' &&
        (isFull(entries.get('OFF')) ||
          (entries.get('BaseState') === 'OFF' && has(entries.get('BaseState')))),
    ),
  versions: ({ endings, trailers, hasMoreBehind }) =>
    endings > 1 || hasMoreBehind || trailers.some((trailer) => has(trailer.get('Prev'))),
  labels: key(...LABELS, 'ActualText', 'Alt', 'StructParents'),
  password: ({ trailers }) => trailers.some((trailer) => has(trailer.get('Encrypt'))),
  camera: ({ objects }) =>
    objects.some(({ value, data }) => {
      if (!isDict(value) || value.get('Subtype') !== 'Image' || data === undefined) return false;
      return [value.get('Filter')].flat().at(-1) === 'DCTDecode' && hasCameraNotes(data);
    }),
};

/** Signatures and buttons have a value that nobody typed. */
function isAnswered(field: Dict): boolean {
  if (!has(field.get('T')) && !has(field.get('FT'))) return false;
  if (field.get('FT') === 'Sig') return false;
  const value = field.get('V');
  if (value instanceof Uint8Array || Array.isArray(value)) return value.length > 0;
  return has(value) && value !== 'Off' && value !== '';
}

/** Blocks of a JPEG in which cameras and programs write: everything but what draws the picture. */
export function hasCameraNotes(jpeg: Uint8Array): boolean {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return false;
  const text = (from: number, count: number) =>
    String.fromCharCode(...jpeg.subarray(from, from + count));
  for (let at = 2; at + 3 < jpeg.length;) {
    if (jpeg[at] !== 0xff) return false;
    const block = jpeg[at + 1] ?? 0;
    if (block === 0xff) {
      at++;
      continue;
    }
    // From here on there is only the picture.
    if (block === 0xda) return false;
    if (block === 0xfe || block === 0xed) return true;
    if (block === 0xe1 && /^(?:Exif|http)/.test(text(at + 4, 4))) return true;
    at += 2 + ((jpeg[at + 2] ?? 0) << 8) + (jpeg[at + 3] ?? 0);
  }
  return false;
}

const SAYS = {
  title: 'Title',
  author: 'Author',
  subject: 'Subject',
  keywords: 'Keywords',
} as const satisfies Record<keyof DocumentProperties, string>;

async function saysOnly(file: SavedFile, says: DocumentProperties): Promise<boolean> {
  const { objects, trailers } = file;
  const at = (value: Value | undefined) =>
    value instanceof Ref ? objects.find(({ number }) => number === value.number) : undefined;
  const root = trailers.map((trailer) => at(trailer.get('Root'))?.value).find(isDict);
  // Many programs believe the XML part first, and it says the old things.
  if (root === undefined || has(root.get('Metadata'))) return false;
  const info = trailers.map((trailer) => at(trailer.get('Info'))).find((one) => one !== undefined);
  for (const [name, entry] of Object.entries(SAYS)) {
    const stored = isDict(info?.value) ? info.value.get(entry) : undefined;
    const text =
      stored instanceof Uint8Array && info !== undefined
        ? readable(await file.textOf(info.number, stored))
        : '';
    if (text !== says[name as keyof DocumentProperties].trim()) return false;
  }
  return true;
}

/** Letters of PDFDocEncoding that are not those of Latin-1, from 0x80 and from 0x18. */
const [HIGH, LOW] = ['•†‡…—–ƒ⁄‹›−‰„“”‘’‚™ﬁﬂŁŒŠŸŽıłœšž', '˘ˇˆ˙˝˛˚˜'] as const;

function readable(bytes: Uint8Array): string {
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  if (bytes[0] === 0xef && bytes[1] === 0xbb) return new TextDecoder().decode(bytes);
  return Array.from(bytes, (byte) => {
    if (byte === 0xa0) return '€';
    return HIGH[byte - 0x80] ?? LOW[byte - 0x18] ?? String.fromCharCode(byte);
  }).join('');
}
