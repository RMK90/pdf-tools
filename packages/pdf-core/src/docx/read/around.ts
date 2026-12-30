import { strFromU8 } from 'fflate';
import { tokensOf } from './tags.ts';
import type { XmlFiles } from './unzip.ts';

/** What Word writes above and below a page, and the numbers in it that Word counts itself. */
export interface Around {
  readonly text: string;
  readonly numbers: readonly string[];
}

interface Section {
  /** By their bookmarks, from 0. */
  readonly pages: number[];
  startsPage: boolean;
  hasFirst: boolean;
  start: number | undefined;
  format: string;
  /** The parts that it names, by kind and type: "header first". */
  readonly parts: Map<string, string>;
}

/**
 * The headers and footers of every page, as Word chooses them (ISO 29500-1, 17.10): the first page of a
 * section and pages with an even number can have their own, and a section that names none has those of the
 * one before. This shares no code with what wrote the file.
 */
export function aroundPages(files: XmlFiles): Map<number, Around> {
  const textIn = (name: string) => strFromU8(files[name] ?? new Uint8Array());
  const sections = sectionsIn(textIn('word/document.xml'));
  const total = sections.reduce((sum, { pages }) => sum + pages.length, 0);
  const targets = new Map<string, string>();
  for (const token of tokensOf(textIn('word/_rels/document.xml.rels')))
    if (token.kind === 'open' && token.name === 'Relationship')
      targets.set(token.attributes.get('Id') ?? '', token.attributes.get('Target') ?? '');
  const hasEven = textIn('word/settings.xml').includes('<w:evenAndOddHeaders/>');

  const around = new Map<number, Around>();
  const named = new Map<string, string>();
  let number = 0;
  for (const { pages, startsPage, hasFirst, start, format, parts } of sections) {
    for (const [slot, link] of parts) named.set(slot, link);
    for (const [at, page] of pages.entries()) {
      number = at === 0 && start !== undefined ? start : number + 1;
      const type =
        hasFirst && startsPage && at === 0
          ? 'first'
          : hasEven && number % 2 === 0
            ? 'even'
            : 'default';
      const said = ['header', 'footer'].flatMap((kind) => {
        const file = targets.get(named.get(`${kind} ${type}`) ?? '');
        return file === undefined ? [] : [readPart(textIn(`word/${file}`), number, format, total)];
      });
      around.set(page, {
        text: said.map(({ text }) => text).join('\n'),
        numbers: said.flatMap(({ numbers }) => numbers),
      });
    }
  }
  return around;
}

function sectionsIn(xml: string): Section[] {
  const begin = (): Section => ({
    ...{ pages: [], startsPage: true, hasFirst: false, start: undefined, format: 'decimal' },
    parts: new Map(),
  });
  const all: Section[] = [];
  let [own, isLast] = [begin(), false];
  for (const token of tokensOf(xml)) {
    // It stands at the beginning of the last paragraph of its section, and the last one by itself.
    if (token.kind === 'close' && token.name === 'w:sectPr') isLast = true;
    if (token.kind === 'close' && isLast && ['w:p', 'w:body'].includes(token.name)) {
      all.push(own);
      [own, isLast] = [begin(), false];
    }
    if (token.kind !== 'open') continue;
    const { name, attributes } = token;
    const value = attributes.get('w:val');
    if (name === 'w:bookmarkStart') {
      const page = /^Page_(\d+)$/.exec(attributes.get('w:name') ?? '')?.[1];
      if (page !== undefined) own.pages.push(Number(page) - 1);
    }
    if (name === 'w:headerReference' || name === 'w:footerReference')
      own.parts.set(
        `${name.slice(2, 8)} ${attributes.get('w:type') ?? 'default'}`,
        attributes.get('r:id') ?? '',
      );
    if (name === 'w:type') own.startsPage = value !== 'continuous';
    if (name === 'w:titlePg') own.hasFirst = value !== '0';
    if (name === 'w:pgNumType') {
      own.format = attributes.get('w:fmt') ?? 'decimal';
      const start = attributes.get('w:start');
      own.start = start === undefined ? undefined : Number(start);
    }
  }
  return all;
}

function readPart(xml: string, page: number, format: string, total: number): Around {
  const numbers: string[] = [];
  let [text, isText, isField] = ['', false, false];
  for (const token of tokensOf(xml)) {
    if (token.kind === 'text') {
      if (isText && !isField) text += token.text;
      continue;
    }
    const { kind, name } = token;
    if (name === 'w:t') isText = kind === 'open';
    if (name === 'w:fldSimple') {
      isField = kind === 'open';
      if (token.kind !== 'open') continue;
      const isTotal = /NUMPAGES/.test(token.attributes.get('w:instr') ?? '');
      numbers.push(isTotal ? String(total) : numberAs(format, page));
    }
    if (kind === 'close' && name === 'w:p') text += '\n';
    if (kind === 'open' && name === 'w:tab' && !token.attributes.has('w:pos')) text += '\t';
  }
  return { text, numbers };
}

const numberAs = (format: string, value: number): string => {
  if (format !== 'lowerRoman' && format !== 'upperRoman') return String(value);
  const letters = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ] as const;
  let [left, own] = [value, ''];
  for (const [size, one] of letters) for (; left >= size; left -= size) own += one;
  return format === 'lowerRoman' ? own.toLowerCase() : own;
};
