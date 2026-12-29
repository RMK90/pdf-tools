import { strToU8, zipSync } from 'fflate';
import type { Block, Run, Section, TableBlock, TextBlock } from './blocks.ts';

/**
 * A Word file from blocks, as small as Word allows: six parts, no theme, no properties. What counts for
 * Arabic: "bidi" on the paragraph and on the section, "bidiVisual" on the table, "rtl" on the run, and
 * the twins for Arabic letters of bold, italic and size (bCs, iCs, szCs).
 */
const NAMESPACE = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const PART = 'application/vnd.openxmlformats-officedocument.wordprocessingml';

const RTL_LETTER = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
/** From the first letter of the other direction to its last, with what stands between. */
const LATIN =
  /\p{Script=Latin}(?:[\p{Script=Latin}\p{M}\d\s\-@._/:&'’+]*[\p{Script=Latin}\p{M}\d])?/gu;
const ARABIC = /\p{Script=Arabic}(?:[\p{Script=Arabic}\p{M}\s،؛؟]*[\p{Script=Arabic}\p{M}])?/gu;

const NOT_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;
const escaped = (text: string) =>
  text.replace(NOT_XML, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;');

/** A run holds letters of one direction. Numbers stay with the letters around them. */
export function byDirection(text: string, isRtl: boolean): { text: string; isRtl: boolean }[] {
  const parts: { text: string; isRtl: boolean }[] = [];
  let from = 0;
  for (const { 0: other, index } of text.matchAll(isRtl ? LATIN : ARABIC)) {
    if (index > from) parts.push({ text: text.slice(from, index), isRtl });
    parts.push({ text: other, isRtl: !isRtl });
    from = index + other.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), isRtl });
  return parts;
}

/** The order of the elements is that of the schema. Word calls a file with another one damaged. */
function runXml({ text, isBold, isItalic, colour, size }: Run, isRtlParagraph: boolean): string {
  const half = size === undefined ? '' : String(Math.round(size * 2));
  const look = [
    isBold === true ? '<w:b/><w:bCs/>' : '',
    isItalic === true ? '<w:i/><w:iCs/>' : '',
    colour === undefined ? '' : `<w:color w:val="${colour}"/>`,
    half === '' ? '' : `<w:sz w:val="${half}"/><w:szCs w:val="${half}"/>`,
  ].join('');
  return byDirection(text, isRtlParagraph)
    .map((part) => {
      const looks = look + (part.isRtl ? '<w:rtl/>' : '');
      const properties = looks === '' ? '' : `<w:rPr>${looks}</w:rPr>`;
      return `<w:r>${properties}<w:t xml:space="preserve">${escaped(part.text)}</w:t></w:r>`;
    })
    .join('');
}

const paragraphXml = (properties: string, isRtl: boolean, runs: readonly Run[]) => {
  const all = properties + (isRtl ? '<w:bidi/>' : '');
  return `<w:p>${all === '' ? '' : `<w:pPr>${all}</w:pPr>`}${runs.map((run) => runXml(run, isRtl)).join('')}</w:p>`;
};

const ORDERED = /^(\d+)[.)]$/;
export const BULLET = /^[•●○◦▪■–\-*·o]$/;

/** Each list that counts from its own beginning needs a number of its own. 1 is for all lists with dots. */
class Lists {
  readonly starts: number[] = [];
  #next: number | undefined;

  propertiesOf(block: TextBlock): string {
    const label = block.label ?? '';
    const ordered = ORDERED.exec(label);
    if (ordered !== null) {
      const own = Number(ordered[1]);
      if (own !== this.#next) this.starts.push(own);
      this.#next = own + 1;
      return numbering(this.starts.length + 1);
    }
    return BULLET.test(label) ? numbering(1) : '<w:pStyle w:val="ListParagraph"/>';
  }

  interrupt() {
    this.#next = undefined;
  }
}
const numbering = (id: number) =>
  `<w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${String(id)}"/></w:numPr>`;

function textXml(block: TextBlock, lists: Lists): string {
  if (block.kind === 'heading')
    return paragraphXml(
      `<w:pStyle w:val="Heading${String(block.level ?? 1)}"/>`,
      block.isRtl,
      block.runs,
    );
  if (block.kind === 'paragraph') return paragraphXml('', block.isRtl, block.runs);
  const properties = lists.propertiesOf(block);
  // A label that Word cannot count, such as "14-2", stays text.
  const isCounted = properties.includes('numPr') || (block.label ?? '') === '';
  const runs = isCounted ? block.runs : [{ text: `${block.label ?? ''} ` }, ...block.runs];
  return paragraphXml(properties, block.isRtl, runs);
}

function tableXml({ rows, isRtl }: TableBlock): string {
  const count = Math.max(...rows.map((cells) => cells.length));
  const width = Math.floor(9000 / count);
  const borders = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
    .map((side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`)
    .join('');
  const cell = (text: string) =>
    `<w:tc><w:tcPr><w:tcW w:w="${String(width)}" w:type="dxa"/></w:tcPr>${paragraphXml('', isRtl, text === '' ? [] : [{ text }])}</w:tc>`;
  const row = (cells: readonly string[]) =>
    `<w:tr>${Array.from({ length: count }, (_, at) => cell(cells[at] ?? '')).join('')}</w:tr>`;
  return `<w:tbl><w:tblPr>${isRtl ? '<w:bidiVisual/>' : ''}<w:tblW w:w="0" w:type="auto"/><w:tblBorders>${borders}</w:tblBorders></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${String(width)}"/>`.repeat(count)}</w:tblGrid>${rows.map(row).join('')}</w:tbl>`;
}

const isRtlSection = (blocks: readonly Block[]) =>
  blocks.filter(({ isRtl }) => isRtl).length > blocks.length / 2;

/** The columns of a section that is marked "bidi" run from the right. */
const sectionXml = ({ columns, blocks, startsPage }: Section) =>
  `<w:sectPr><w:type w:val="${startsPage === true ? 'nextPage' : 'continuous'}"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1417" w:bottom="1417" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/><w:cols w:num="${String(columns)}" w:space="567"/>${isRtlSection(blocks) ? '<w:bidi/>' : ''}</w:sectPr>`;

function bodyXml(sections: readonly Section[], lists: Lists): string {
  return sections
    .map((section, at) => {
      const blocks = section.blocks.map((block) => {
        if (block.kind !== 'item') lists.interrupt();
        // Word joins two tables that touch.
        return block.kind === 'table' ? `${tableXml(block)}<w:p/>` : textXml(block, lists);
      });
      const end = sectionXml(section);
      return (
        blocks.join('') + (at === sections.length - 1 ? end : `<w:p><w:pPr>${end}</w:pPr></w:p>`)
      );
    })
    .join('');
}

const STYLES = `${HEAD}<w:styles ${NAMESPACE}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${[
  1, 2, 3, 4, 5, 6,
]
  .map((level) => {
    const size = String([36, 28, 26, 24, 22, 22][level - 1]);
    return `<w:style w:type="paragraph" w:styleId="Heading${String(level)}"><w:name w:val="heading ${String(level)}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="${String(level - 1)}"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr></w:style>`;
  })
  .join(
    '',
  )}<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="720"/></w:pPr></w:style></w:styles>`;

function numberingXml(starts: readonly number[]): string {
  const level = (format: string, text: string) =>
    `<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl>`;
  const counted = starts
    .map(
      (start, at) =>
        `<w:num w:numId="${String(at + 2)}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="${String(start)}"/></w:lvlOverride></w:num>`,
    )
    .join('');
  return `${HEAD}<w:numbering ${NAMESPACE}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>${level('bullet', '•')}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/>${level('decimal', '%1.')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${counted}</w:numbering>`;
}

export function writeDocx(sections: readonly Section[]): Uint8Array {
  const lists = new Lists();
  const body = bodyXml(sections, lists);
  const relation = (id: number, type: string, target: string) =>
    `<Relationship Id="rId${String(id)}" Type="${OFFICE}/${type}" Target="${target}"/>`;
  const relations = (...all: string[]) =>
    `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${all.join('')}</Relationships>`;
  const override = (name: string, type: string) =>
    `<Override PartName="/word/${name}.xml" ContentType="${PART}.${type}+xml"/>`;
  const parts = {
    '[Content_Types].xml': `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${override('document', 'document.main')}${override('styles', 'styles')}${override('numbering', 'numbering')}</Types>`,
    '_rels/.rels': relations(relation(1, 'officeDocument', 'word/document.xml')),
    'word/_rels/document.xml.rels': relations(
      relation(1, 'styles', 'styles.xml'),
      relation(2, 'numbering', 'numbering.xml'),
    ),
    'word/document.xml': `${HEAD}<w:document ${NAMESPACE}><w:body>${body}</w:body></w:document>`,
    'word/styles.xml': STYLES,
    'word/numbering.xml': numberingXml(lists.starts),
  };
  return zipSync(
    Object.fromEntries(Object.entries(parts).map(([name, text]) => [name, strToU8(text)])),
  );
}
