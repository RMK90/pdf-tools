import { HEAD, mark, paragraphProperties, WORD } from '../write/xml.ts';
import { lookProperties, runXml, type Styles } from './look.ts';
import { runProperties } from '../write/xml.ts';

const LEVELS = [1, 2, 3, 4, 5, 6];

/**
 * The styles say how letters look. The places are at every paragraph, so nothing here adds room: Word's own
 * styles would. Names are those that Word knows, so it shows them in the language of its user.
 */
export function stylesXml({ body, headings }: Styles): string {
  const style = (type: string, id: string, name: string, inside: string, isDefault = false) =>
    `<w:style w:type="${type}"${isDefault ? ' w:default="1"' : ''} w:styleId="${id}"><w:name w:val="${name}"/>${inside}</w:style>`;
  const defaults = `<w:docDefaults><w:rPrDefault>${runProperties({
    ...lookProperties(body, undefined),
    lang: '<w:lang w:bidi="ar-SA"/>',
  })}</w:rPrDefault><w:pPrDefault>${paragraphProperties({
    widowControl: mark('widowControl', '0'),
    spacing: '<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>',
  })}</w:pPrDefault></w:docDefaults>`;
  const headingStyles = LEVELS.map((level) =>
    style(
      'paragraph',
      `Heading${String(level)}`,
      `heading ${String(level)}`,
      mark('basedOn', 'Normal') +
        mark('next', 'Normal') +
        mark('uiPriority', 9) +
        mark('qFormat') +
        paragraphProperties({ outlineLvl: mark('outlineLvl', level - 1) }) +
        runXml(headings.get(level) ?? { ...body, isBold: true }, body),
    ),
  );
  const none = (side: string) => `<w:${side} w:w="0" w:type="dxa"/>`;
  return [
    `${HEAD}<w:styles xmlns:w="${WORD}">`,
    defaults,
    style('paragraph', 'Normal', 'Normal', mark('qFormat'), true),
    ...headingStyles,
    style(
      'paragraph',
      'ListParagraph',
      'List Paragraph',
      mark('basedOn', 'Normal') + mark('uiPriority', 34) + mark('qFormat'),
    ),
    style(
      'table',
      'TableNormal',
      'Normal Table',
      `${mark('uiPriority', 99)}${mark('semiHidden')}${mark('unhideWhenUsed')}<w:tblPr>${none('tblInd')}<w:tblCellMar>${['top', 'left', 'bottom', 'right'].map(none).join('')}</w:tblCellMar></w:tblPr>`,
      true,
    ),
    '</w:styles>',
  ].join('');
}
