import { things, type Finding, type Inspected, type Thing } from '@pdf-tools/pdf-core';
import type { PlainKey } from '@pdf-tools/i18n/words';
import type { OptionValues, StayingThing } from './model.ts';

/** What was found so far, and how many of the pages were looked at. */
export interface Inspection extends Inspected {
  readonly looked: number;
  readonly pages: number;
}

export type Kind = Finding['thing'];

/** Everyone sees the answers in a form, and pale text is a guess: listed, and not counted. */
const UNCOUNTED: ReadonlySet<Thing> = new Set(['answers', 'faint-text', 'tiny-text']);
export const lookedFor: readonly Thing[] = things.filter((thing) => !UNCOUNTED.has(thing));

/** In the order of the report. What is rarely of interest is folded away. */
export const groups = {
  people: [
    'covered-text',
    'hidden-text',
    'scan-text',
    'hidden-layers',
    'comments',
    'properties',
    'attachments',
    'versions',
  ],
  actions: ['scripts', 'launch', 'submit', 'web-links'],
  hard: ['faint-text', 'tiny-text'],
  more: ['thumbnails', 'private-notes', 'answers', 'shown-layers'],
} as const satisfies Record<string, readonly Kind[]>;
export type Group = keyof typeof groups;

export interface Entry {
  readonly kind: Kind;
  readonly findings: readonly Finding[];
  /** All of them, also those that are not listed. */
  readonly count: number;
}

/** What was found of one kind. Undefined if there is nothing. */
export function entryOf({ findings, more }: Inspection, kind: Kind): Entry | undefined {
  const own = findings.filter(({ thing }) => thing === kind);
  if (own.length === 0) return undefined;
  const count = own.reduce((sum, { count: often = 1 }) => sum + often, more[kind] ?? 0);
  return { kind, findings: own, count };
}

export const entriesOf = (inspection: Inspection, group: Group): Entry[] =>
  groups[group].flatMap((kind) => entryOf(inspection, kind) ?? []);

/** The number in the first line: how many kinds of things there are. */
export const countOf = (inspection: Inspection): number =>
  lookedFor.filter((thing) => entryOf(inspection, thing) !== undefined).length;

export const isDone = ({ looked, pages }: Inspection): boolean => looked >= pages;

/** What of it the copy leaves out. Saving always writes one version. */
export const chosenThings = (inspection: Inspection, options: OptionValues): Thing[] =>
  things.filter(
    (thing) =>
      entryOf(inspection, thing) !== undefined && (thing === 'versions' || options[thing] === true),
  );

/** What the copy still holds of all that was found, and how much of it. */
export const stayingThings = (inspection: Inspection, options: OptionValues): StayingThing[] => {
  const gone = new Set(chosenThings(inspection, options));
  return things.flatMap((thing) => {
    const count = entryOf(inspection, thing)?.count;
    return count === undefined || gone.has(thing) ? [] : [{ thing, count }];
  });
};

export const inspectInput = (inspection: Inspection, options: OptionValues) => ({
  things: chosenThings(inspection, options),
  stays: stayingThings(inspection, options),
});

/** Whether there is anything left to remove when these kinds stay. */
export const mayKeep = (
  inspection: Inspection | undefined,
  options: OptionValues,
  kinds: readonly Thing[],
): boolean =>
  inspection !== undefined &&
  kinds.length > 0 &&
  chosenThings(inspection, options).some((thing) => !kinds.includes(thing));

/** What programs write down for one another: numbers of files, steps, fonts, descriptions of the format. */
const FOR_PROGRAMS =
  /^(?:(?:xmpMM|xapMM|stEvt|stRef|stFnt|stDim|pdfa\w+|pdfuaid|xmpGImg|xmpTPg|ExtensisFontSense|crossmark|adhocwf|dam|desc):.+|x[am]p:(?:MetadataDate|templateVersion)|dc:(?:format|type|language|element-refinement)|GTS_PDFX\w+|PDFVersion|ContentTypeId)$/;
/** Among those, what can name a person's computer or folder. */
const TELLS_A_PLACE = /path|href/i;
const isForPrograms = (name: string) => FOR_PROGRAMS.test(name) && !TELLS_A_PLACE.test(name);

/** Says nothing about anyone, such as "Trapped: False". It is there when all are shown. */
export const saysNothing = ({ thing, text, name = '' }: Finding): boolean =>
  thing === 'properties' &&
  name !== 'XMP' &&
  (isForPrograms(name) || /^(?:true|false|unknown|\d?)$/i.test(text.trim()));

export type InspectProblem = 'inspect.wait' | 'inspect.nothing';

/** Why there is nothing to save yet. */
export function inspectProblem(
  inspection: Inspection | undefined,
  options: OptionValues,
): InspectProblem | undefined {
  if (inspection === undefined || !isDone(inspection)) return 'inspect.wait';
  return chosenThings(inspection, options).length === 0 ? 'inspect.nothing' : undefined;
}

/** What people know under another name than the one in the file. */
const NAMES: Readonly<Record<string, PlainKey>> = {
  Title: 'properties.title',
  'dc:title': 'properties.title',
  Author: 'properties.author',
  'dc:creator': 'properties.author',
  Subject: 'properties.subject',
  'dc:description': 'properties.subject',
  Keywords: 'properties.keywords',
  'pdf:Keywords': 'properties.keywords',
  'dc:subject': 'properties.keywords',
  Creator: 'inspect.name.creator',
  'xmp:CreatorTool': 'inspect.name.creator',
  Producer: 'inspect.name.producer',
  'pdf:Producer': 'inspect.name.producer',
  CreationDate: 'inspect.name.created',
  'xmp:CreateDate': 'inspect.name.created',
  'pdf:CreationDate': 'inspect.name.created',
  ModDate: 'inspect.name.changed',
  'xmp:ModifyDate': 'inspect.name.changed',
  'pdf:ModDate': 'inspect.name.changed',
  'dc:modified': 'inspect.name.changed',
};
/** A word of ours, or the name in the file without the prefix that says who defined it. */
export function nameOf(name: string): { readonly key: PlainKey } | { readonly text: string } {
  // "xap" is what "xmp" was called at first.
  const key = Object.entries(NAMES).find(([known]) => known === name.replace(/^xap:/, 'xmp:'))?.[1];
  if (key !== undefined) return { key };
  return { text: isForPrograms(name) ? name : name.replace(/^[\w.-]+:(?=\S)/, '') };
}

/** "D:20240131093000+01'00'" or "2024-01-31T09:30:00+01:00", as it was on the clock there. */
export function dateIn(text: string): Date | undefined {
  const [, year, month, day, hour = '0', minute = '0'] =
    /^(?:D:)?(\d{4})-?(\d{2})-?(\d{2})(?:T?(\d{2}):?(\d{2}))?/.exec(text) ?? [];
  if (year === undefined) return undefined;
  const [y, m, d, h, min] = [year, month, day, hour, minute].map(Number) as [
    number,
    number,
    number,
    number,
    number,
  ];
  if (m < 1 || m > 12 || d < 1 || d > 31) return undefined;
  return new Date(Date.UTC(y, m - 1, d, h, min));
}
export const isDateName = (name: string) => /(?:Date|Created|Modified)$/.test(name);
