import { escaped, HEAD } from '../../docx/write/xml.ts';

export const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';

export interface CellLook {
  /** Of a number. Undefined for text. */
  readonly format?: string | undefined;
  readonly isBold: boolean;
  /** Breaks lines. */
  readonly wraps: boolean;
  /** Begins like a formula. It is none, and stays none when somebody edits it. */
  readonly isQuoted: boolean;
}

/** The first number that is free for a format of one's own. */
const FIRST = 164;

/** Every look that a cell has, once. The number of one stands in its cells. */
export class Styles {
  readonly #looks = new Map<string, number>();
  readonly #formats = new Map<string, number>();
  readonly #cells: string[] = [];

  constructor() {
    this.numberOf({ isBold: false, wraps: false, isQuoted: false });
  }

  numberOf({ format, isBold, wraps, isQuoted }: CellLook): number {
    const key = JSON.stringify([format, isBold, wraps, isQuoted]);
    const known = this.#looks.get(key);
    if (known !== undefined) return known;
    const number = this.#looks.size;
    this.#looks.set(key, number);
    const formatId = format === undefined ? 0 : this.#formatId(format);
    const alignment = wraps ? '<alignment vertical="top" wrapText="1"/>' : '';
    this.#cells.push(
      `<xf numFmtId="${String(formatId)}" fontId="${isBold ? '1' : '0'}" fillId="0" borderId="0" xfId="0"` +
        (format === undefined ? '' : ' applyNumberFormat="1"') +
        (isBold ? ' applyFont="1"' : '') +
        (wraps ? ' applyAlignment="1"' : '') +
        (isQuoted ? ' quotePrefix="1"' : '') +
        (alignment === '' ? '/>' : `>${alignment}</xf>`),
    );
    return number;
  }

  #formatId(format: string): number {
    const known = this.#formats.get(format) ?? FIRST + this.#formats.size;
    this.#formats.set(format, known);
    return known;
  }

  xml(): string {
    const formats = [...this.#formats].map(
      ([format, id]) => `<numFmt numFmtId="${String(id)}" formatCode="${escaped(format)}"/>`,
    );
    const font = (bold: string) =>
      `<font>${bold}<sz val="11"/><name val="Calibri"/><family val="2"/></font>`;
    const list = (name: string, all: readonly string[]) =>
      all.length === 0 ? '' : `<${name} count="${String(all.length)}">${all.join('')}</${name}>`;
    return `${HEAD}<styleSheet xmlns="${MAIN}">${[
      list('numFmts', formats),
      list('fonts', [font(''), font('<b/>')]),
      list(
        'fills',
        ['none', 'gray125'].map((kind) => `<fill><patternFill patternType="${kind}"/></fill>`),
      ),
      list('borders', ['<border><left/><right/><top/><bottom/><diagonal/></border>']),
      list('cellStyleXfs', ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>']),
      list('cellXfs', this.#cells),
      list('cellStyles', ['<cellStyle name="Normal" xfId="0" builtinId="0"/>']),
    ].join('')}</styleSheet>`;
  }
}
