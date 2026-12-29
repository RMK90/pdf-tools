import { lookProperties, type Looks } from './looks.ts';
import { HEAD, mark, paragraphProperties, runProperties, WORD } from './xml.ts';

const LEVELS = [1, 2, 3, 4, 5, 6];

/** No language for the Latin letters: nobody knows it, and a wrong one underlines every word. */
const FONTS = '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Arial"/>';

/** Names of the styles are those that Word knows, so it shows them in the language of its user. */
export function stylesXml({ body, headings }: Looks): string {
  const style = (type: string, id: string, name: string, inside: string, isDefault = false) =>
    `<w:style w:type="${type}"${isDefault ? ' w:default="1"' : ''} w:styleId="${id}"><w:name w:val="${name}"/>${inside}</w:style>`;
  const defaults = `<w:docDefaults><w:rPrDefault>${runProperties({
    ...lookProperties(body, undefined),
    rFonts: FONTS,
    lang: '<w:lang w:bidi="ar-SA"/>',
  })}</w:rPrDefault><w:pPrDefault>${paragraphProperties({
    spacing: '<w:spacing w:after="120" w:line="264" w:lineRule="auto"/>',
  })}</w:pPrDefault></w:docDefaults>`;
  const headingStyles = LEVELS.map((level) => {
    const look = headings.get(level) ?? { ...body, isBold: true };
    return style(
      'paragraph',
      `Heading${String(level)}`,
      `heading ${String(level)}`,
      mark('basedOn', 'Normal') +
        mark('next', 'Normal') +
        mark('uiPriority', 9) +
        mark('qFormat') +
        paragraphProperties({
          keepNext: mark('keepNext'),
          spacing: '<w:spacing w:before="240" w:after="80"/>',
          outlineLvl: mark('outlineLvl', level - 1),
        }) +
        runProperties(lookProperties(look, body)),
    );
  });
  const line = (side: string) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`;
  const margin = (side: string, width: number) =>
    `<w:${side} w:w="${String(width)}" w:type="dxa"/>`;
  const cellMargins = `<w:tblCellMar>${margin('top', 0)}${margin('left', 108)}${margin('bottom', 0)}${margin('right', 108)}</w:tblCellMar>`;
  return [
    `${HEAD}<w:styles xmlns:w="${WORD}">`,
    defaults,
    style('paragraph', 'Normal', 'Normal', mark('qFormat'), true),
    ...headingStyles,
    style(
      'paragraph',
      'ListParagraph',
      'List Paragraph',
      mark('basedOn', 'Normal') +
        mark('uiPriority', 34) +
        mark('qFormat') +
        paragraphProperties({
          ind: '<w:ind w:left="720"/>',
          contextualSpacing: mark('contextualSpacing'),
        }),
    ),
    style(
      'table',
      'TableNormal',
      'Normal Table',
      `${mark('uiPriority', 99)}${mark('semiHidden')}${mark('unhideWhenUsed')}<w:tblPr><w:tblInd w:w="0" w:type="dxa"/>${cellMargins}</w:tblPr>`,
      true,
    ),
    style(
      'table',
      'TableGrid',
      'Table Grid',
      `${mark('basedOn', 'TableNormal')}${mark('uiPriority', 39)}${paragraphProperties({ spacing: '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/>' })}<w:tblPr><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(line).join('')}</w:tblBorders></w:tblPr>`,
    ),
    '</w:styles>',
  ].join('');
}
