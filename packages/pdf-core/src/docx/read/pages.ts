import { strFromU8 } from 'fflate';
import { Counter } from './counting.ts';
import { tokensOf } from './tags.ts';
import { xmlIn, type XmlFiles } from './unzip.ts';

export interface ReadParagraph {
  /** What Word counts before it. Undefined for a paragraph of no list. */
  readonly label?: { readonly text: string; readonly isNumber: boolean };
  readonly text: string;
}

/**
 * The text of a Word file by the pages that its bookmarks name, counted from 0. What stands before the
 * first of them is of page 0. This shares no code with what wrote the file (docs/tools/docx.md).
 */
export const readPagesOf = (bytes: Uint8Array): Map<number, ReadParagraph[]> =>
  readPagesIn(xmlIn(bytes));

export function readPagesIn(files: XmlFiles): Map<number, ReadParagraph[]> {
  const textIn = (name: string) => strFromU8(files[name] ?? new Uint8Array());
  const counter = new Counter(textIn('word/numbering.xml'));
  const pages = new Map<number, ReadParagraph[]>();
  let page = 0;
  /** Paragraphs that are open: one can hang in another, in a text box. */
  const open: { text: string; id: string; level: number; label: ReadParagraph['label'] }[] = [];
  /** Text that nobody sees: what was deleted, instructions of fields, and boxes for old programs. */
  let unseen = 0;
  let isText = false;

  const keep = () => {
    const own = open.at(-1);
    if (own === undefined || (own.text === '' && own.label === undefined)) return;
    const { text, label } = own;
    const all = pages.get(page) ?? [];
    all.push(label === undefined ? { text } : { label, text });
    pages.set(page, all);
    [own.text, own.label] = ['', undefined];
  };

  for (const token of tokensOf(textIn('word/document.xml'))) {
    const paragraph = open.at(-1);
    if (token.kind === 'text') {
      if (isText && unseen === 0 && paragraph !== undefined) paragraph.text += token.text;
      continue;
    }
    const { kind, name } = token;
    if (UNSEEN.has(name)) unseen += kind === 'open' ? 1 : -1;
    if (name === 'w:t') isText = kind === 'open';
    if (unseen > 0) continue;
    if (kind === 'close') {
      if (name === 'w:pPr' && paragraph !== undefined && paragraph.id !== '')
        paragraph.label = counter.next(paragraph.id, paragraph.level);
      if (name === 'w:p') {
        keep();
        open.pop();
      }
      continue;
    }
    const value = token.attributes.get('w:val') ?? '';
    if (name === 'w:p') open.push({ text: '', id: '', level: 0, label: undefined });
    if (name === 'w:bookmarkStart') {
      const number = /^Page_(\d+)$/.exec(token.attributes.get('w:name') ?? '')?.[1];
      if (number === undefined) continue;
      // A label stands with the text after it, also where the page begins right between them.
      if (paragraph?.text !== '') keep();
      page = Number(number) - 1;
    }
    if (paragraph === undefined) continue;
    if (name === 'w:numId') paragraph.id = value === '0' ? '' : value;
    if (name === 'w:ilvl') paragraph.level = Number(value);
    if (name === 'w:tab' && !token.attributes.has('w:pos')) paragraph.text += '\t';
    if (name === 'w:br' || name === 'w:cr') paragraph.text += '\n';
    if (name === 'w:noBreakHyphen') paragraph.text += '-';
  }
  return pages;
}

const UNSEEN = new Set(['mc:Fallback', 'w:del', 'w:instrText', 'w:delText', 'w:moveFrom']);
