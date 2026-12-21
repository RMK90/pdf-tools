/** Excel uses semicolons where the comma is the decimal separator. */
export function delimiterOf(text: string): ',' | ';' {
  const [header = ''] = text.split(/\r?\n/, 1);
  return header.split(';').length > header.split(',').length ? ';' : ',';
}

/** Reads CSV as described in RFC 4180, with commas or semicolons. */
export function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, '');
  const delimiter = delimiterOf(input);
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let isQuoted = false;

  for (let at = 0; at < input.length; at++) {
    const character = input[at] ?? '';
    if (isQuoted) {
      if (character !== '"') value += character;
      else if (input[at + 1] === '"') value += input[++at] ?? '';
      else isQuoted = false;
    } else if (character === '"' && value === '') {
      isQuoted = true;
    } else if (character === delimiter) {
      row.push(value);
      value = '';
    } else if (character === '\n') {
      rows.push([...row, value.replace(/\r$/, '')]);
      row = [];
      value = '';
    } else {
      value += character;
    }
  }
  if (value !== '' || row.length > 0) rows.push([...row, value]);
  return rows;
}

/** The mark at the start makes Excel read Arabic correctly. */
export function formatCsv(rows: readonly (readonly string[])[], delimiter = ','): string {
  const quote = (value: string) =>
    /[",;\r\n]|^\s|\s$/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  return `\uFEFF${rows.map((row) => `${row.map(quote).join(delimiter)}\r\n`).join('')}`;
}
