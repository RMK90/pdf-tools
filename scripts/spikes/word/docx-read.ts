import { strFromU8, unzipSync } from 'fflate';
import type { Block, Run } from './blocks.ts';

/** An element of XML, or a piece of text. Enough for a Word file, no more. */
interface Node {
  readonly name: string;
  readonly attributes: string;
  readonly children: (Node | string)[];
}

const ENTITIES: Readonly<Record<string, string>> = {
  lt: '<',
  gt: '>',
  amp: '&',
  quot: '"',
  apos: "'",
};
const plain = (text: string) =>
  text.replace(
    /&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi,
    (whole, hex?: string, number?: string, name = '') =>
      hex !== undefined
        ? String.fromCodePoint(parseInt(hex, 16))
        : number !== undefined
          ? String.fromCodePoint(Number(number))
          : (ENTITIES[String(name)] ?? whole),
  );

function parse(xml: string): Node {
  const top: Node = { name: '', attributes: '', children: [] };
  const open = [top];
  for (const { 0: whole, 1: name, 2: attributes = '' } of xml.matchAll(
    /<\/?([\w:]+)([^>]*)>|[^<]+|<[?!][^>]*>/g,
  )) {
    const parent = open.at(-1) ?? top;
    if (name === undefined) {
      if (!whole.startsWith('<')) parent.children.push(plain(whole));
    } else if (whole.startsWith('</')) open.pop();
    else {
      const node: Node = { name, attributes, children: [] };
      parent.children.push(node);
      if (!whole.endsWith('/>')) open.push(node);
    }
  }
  return top;
}

const elements = (node: Node | undefined) =>
  (node?.children ?? []).filter((child): child is Node => typeof child !== 'string');
const child = (node: Node | undefined, name: string) =>
  elements(node).find((own) => own.name === name);
const value = (node: Node | undefined) => /w:val="([^"]*)"/.exec(node?.attributes ?? '')?.[1];
const isOn = (node: Node | undefined) =>
  node !== undefined && !['0', 'false', 'off'].includes(value(node) ?? '');

export interface ReadRun extends Run {
  readonly isRtl: boolean;
}

/** All runs of a paragraph, also those in links and in boxes that another program placed. */
function runsOf(node: Node): ReadRun[] {
  return elements(node).flatMap((own) => {
    if (own.name === 'w:r') {
      const look = child(own, 'w:rPr');
      const text = elements(own)
        .map(({ name, children }) => {
          if (name === 'w:t') return children.filter((part) => typeof part === 'string').join('');
          return name === 'w:br' || name === 'w:cr' ? '\n' : name === 'w:tab' ? '\t' : '';
        })
        .join('');
      return [{ text, isRtl: isOn(child(look, 'w:rtl')), isBold: isOn(child(look, 'w:b')) }].filter(
        ({ text: found }) => found !== '',
      );
    }
    return own.name === 'w:p' || own.name === 'w:pPr' ? [] : runsOf(own);
  });
}

/** Paragraphs that stand in a text box, which hangs in a run of another paragraph. */
function boxesIn(node: Node): Block[] {
  return elements(node).flatMap((own) => {
    // Word files hold each box twice: the second is for old programs.
    if (own.name === 'mc:Fallback') return [];
    return own.name === 'w:txbxContent' ? blocksIn(own) : boxesIn(own);
  });
}

function paragraph(node: Node): Block[] {
  const properties = child(node, 'w:pPr');
  const style = value(child(properties, 'w:pStyle')) ?? '';
  // Reamkit names no style, but the level alone (reamkit.ts).
  const outline = value(child(properties, 'w:outlineLvl'));
  const heading =
    /^Heading(\d)$/.exec(style)?.[1] ??
    (outline === undefined || outline === '9' ? undefined : String(Number(outline) + 1));
  const isItem = child(properties, 'w:numPr') !== undefined || style === 'ListParagraph';
  const runs = runsOf(node);
  const isRtl = isOn(child(properties, 'w:bidi'));
  const own: Block = {
    kind: heading !== undefined ? 'heading' : isItem ? 'item' : 'paragraph',
    isRtl,
    runs,
    ...(heading === undefined ? {} : { level: Number(heading) }),
  };
  return [...(runs.some(({ text }) => text.trim() !== '') ? [own] : []), ...boxesIn(node)];
}

function blocksIn(node: Node): Block[] {
  return elements(node).flatMap((own): Block[] => {
    if (own.name === 'w:p') return paragraph(own);
    if (own.name !== 'w:tbl') return own.name === 'w:sdt' ? blocksIn(own) : [];
    const rows = elements(own)
      .filter(({ name }) => name === 'w:tr')
      .map((row) =>
        elements(row)
          .filter(({ name }) => name === 'w:tc')
          .flatMap((cell) => [
            blocksIn(cell)
              .map((block) =>
                block.kind === 'table'
                  ? block.rows.flat().join(' ')
                  : block.runs.map(({ text }) => text).join(''),
              )
              .join('\n')
              .trim(),
            // The places that a wide cell covers.
            ...Array.from(
              { length: Number(value(child(child(cell, 'w:tcPr'), 'w:gridSpan')) ?? 1) - 1 },
              () => '',
            ),
          ]),
      );
    return [{ kind: 'table', isRtl: isOn(child(child(own, 'w:tblPr'), 'w:bidiVisual')), rows }];
  });
}

/** The body of a Word file. It shares nothing with the code that writes one but the shape of a block. */
export function readDocx(bytes: Uint8Array): Block[] {
  const part = unzipSync(bytes, { filter: ({ name }) => name === 'word/document.xml' });
  const xml = strFromU8(part['word/document.xml'] ?? new Uint8Array());
  return blocksIn(child(child(parse(xml), 'w:document'), 'w:body') ?? parse(''));
}
