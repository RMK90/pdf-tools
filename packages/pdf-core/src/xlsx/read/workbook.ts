import { strFromU8 } from 'fflate';
import { tokensOf } from '../../docx/read/tags.ts';
import { xmlIn, type XmlFiles } from '../../docx/read/unzip.ts';

/** What a program that opens the file finds in a cell. */
export type ReadCell =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'number'; readonly value: string; readonly format: string }
  | { readonly kind: 'formula' };

export interface ReadSheet {
  readonly name: string;
  readonly isFromRight: boolean;
  /** So many rows at the top stay in view. */
  readonly frozen: number;
  /** By their place, as "B3". */
  readonly cells: ReadonlyMap<string, ReadCell>;
  readonly bold: ReadonlySet<string>;
  /** As "A1:C1". */
  readonly merged: readonly string[];
}

/**
 * The sheets of an Excel file, in their order. This shares no code with what wrote it. The file is read at
 * once: WebKit fetches each part of a blob over the thread of the page, and there is one for every sheet.
 */
export const readXlsx = async (file: Blob): Promise<ReadSheet[]> =>
  sheetsIn(xmlIn(new Uint8Array(await file.arrayBuffer())));

function sheetsIn(files: XmlFiles): ReadSheet[] {
  const textIn = (name: string) => strFromU8(files[name] ?? new Uint8Array());
  const targets = new Map<string, string>();
  for (const token of tokensOf(textIn('xl/_rels/workbook.xml.rels')))
    if (token.kind === 'open' && token.name === 'Relationship')
      targets.set(token.attributes.get('Id') ?? '', token.attributes.get('Target') ?? '');
  const texts = textsIn(textIn('xl/sharedStrings.xml'));
  const looks = looksIn(textIn('xl/styles.xml'));
  const sheets: ReadSheet[] = [];
  for (const token of tokensOf(textIn('xl/workbook.xml'))) {
    if (token.kind !== 'open' || token.name !== 'sheet') continue;
    const target = targets.get(token.attributes.get('r:id') ?? '') ?? '';
    const xml = textIn(target.startsWith('/') ? target.slice(1) : `xl/${target}`);
    sheets.push({ name: token.attributes.get('name') ?? '', ...sheetIn(xml, texts, looks) });
  }
  return sheets;
}

/** "_x0041_" stands for a sign by its number. */
const signsIn = (text: string) =>
  text.replace(/_x([0-9a-f]{4})_/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)));

function textsIn(xml: string): string[] {
  const texts: string[] = [];
  let isText = false;
  for (const token of tokensOf(xml)) {
    if (token.kind === 'text') {
      if (isText) texts.push((texts.pop() ?? '') + token.text);
    } else if (token.name === 't') isText = token.kind === 'open';
    else if (token.name === 'si' && token.kind === 'open') texts.push('');
  }
  return texts.map(signsIn);
}

interface ReadLook {
  readonly format: string;
  readonly isBold: boolean;
}

function looksIn(xml: string): ReadLook[] {
  const formats = new Map<string, string>([['0', 'General']]);
  const bold: boolean[] = [];
  const looks: ReadLook[] = [];
  let part = '';
  for (const token of tokensOf(xml)) {
    if (token.kind === 'text') continue;
    const { name } = token;
    if (['fonts', 'cellXfs', 'cellStyleXfs'].includes(name))
      part = token.kind === 'open' ? name : '';
    if (token.kind !== 'open') continue;
    const say = (key: string) => token.attributes.get(key) ?? '';
    if (name === 'numFmt') formats.set(say('numFmtId'), say('formatCode'));
    if (part === 'fonts' && name === 'font') bold.push(false);
    if (part === 'fonts' && name === 'b') bold[bold.length - 1] = true;
    if (part === 'cellXfs' && name === 'xf')
      looks.push({
        format: formats.get(say('numFmtId')) ?? '',
        isBold: bold[Number(say('fontId'))] === true,
      });
  }
  return looks;
}

function sheetIn(xml: string, texts: readonly string[], looks: readonly ReadLook[]) {
  const cells = new Map<string, ReadCell>();
  const bold = new Set<string>();
  const merged: string[] = [];
  let [isFromRight, frozen] = [false, 0];
  let own = { place: '', type: '', look: 0, value: '', isFormula: false };
  let isValue = false;
  for (const token of tokensOf(xml)) {
    if (token.kind === 'text') {
      if (isValue) own.value += token.text;
      continue;
    }
    const { name, kind } = token;
    if (name === 'v') isValue = kind === 'open';
    if (kind === 'close') {
      if (name !== 'c' || (own.value === '' && !own.isFormula)) continue;
      const look = looks[own.look];
      if (look?.isBold === true) bold.add(own.place);
      cells.set(
        own.place,
        own.isFormula
          ? { kind: 'formula' }
          : own.type === 's'
            ? { kind: 'text', text: texts[Number(own.value)] ?? '' }
            : { kind: 'number', value: own.value, format: look?.format ?? '' },
      );
      continue;
    }
    const say = (key: string) => token.attributes.get(key) ?? '';
    if (name === 'c')
      own = {
        place: say('r'),
        type: say('t'),
        look: Number(say('s')),
        value: '',
        isFormula: false,
      };
    if (name === 'f') own.isFormula = true;
    if (name === 'sheetView') isFromRight = say('rightToLeft') === '1';
    if (name === 'pane') frozen = Number(say('ySplit'));
    if (name === 'mergeCell') merged.push(say('ref'));
  }
  return { isFromRight, frozen, cells, bold, merged };
}

/** What a program shows for a number with one of our formats, with a point and commas. */
export function shownNumber(value: string, format: string): string {
  if (/[ymd]/.test(format)) return shownDate(Number(value), format);
  const isLess = value.startsWith('-');
  const [more = '', less] = format.split(';');
  const own = isLess && less !== undefined ? less : more;
  const shape = own.replace(/"[^"]*"/g, '');
  const decimals = /\.(0+)/.exec(shape)?.[1]?.length ?? 0;
  const [whole = '', rest = ''] = value.replace('-', '').split('.');
  const isPercent = shape.includes('%');
  // Two places to the left, by moving the point.
  const moved = isPercent ? `${rest}00`.slice(0, 2) : '';
  const left = `${whole}${moved}`.replace(/^0+(?=\d)/, '');
  const right = (isPercent ? rest.slice(2) : rest).padEnd(decimals, '0').slice(0, decimals);
  const grouped = shape.includes(',') ? left.replace(/\B(?=(\d{3})+$)/g, ',') : left;
  const first = grouped === '0' && /^[^0]*#\./.test(shape) ? '' : grouped;
  const digits = `${first}${decimals === 0 ? '' : `.${right}`}`;
  const shown = own.replace(/#,##0(\.0+)?|#\.0+|0(\.0+)?/, digits).replace(/"([^"]*)"/g, '$1');
  return isLess && less === undefined ? `-${shown}` : shown;
}

/** By the numbers that formats have for a language. */
const languages: Readonly<Record<string, string>> = {
  ...{ '409': 'en', '407': 'de', '40C': 'fr', '40A': 'es', '410': 'it', '416': 'pt' },
};

/** The name of a month, always the long one. */
const monthName = (month: string, format: string) =>
  new Intl.DateTimeFormat(languages[/\[\$-(\w+)\]/.exec(format)?.[1] ?? ''] ?? 'en', {
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2000, Number(month) - 1, 1)));

function shownDate(value: number, format: string): string {
  const [year, month, day] = new Date(Date.UTC(1899, 11, 30 + value))
    .toISOString()
    .slice(0, 10)
    .split('-') as [string, string, string];
  const parts = { y: year, m: month, d: day } as const;
  const shape = format.replace(/^\[[^\]]*\]/, '');
  return shape.replace(/"([^"]*)"|y+|m+|d+/g, (found, literal: string | undefined) => {
    if (literal !== undefined) return literal;
    if (found.startsWith('mmm')) return monthName(month, format);
    const own = parts[found[0] as 'y' | 'm' | 'd'];
    return found.length === 1 ? String(Number(own)) : own;
  });
}
