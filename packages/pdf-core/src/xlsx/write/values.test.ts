import { describe, expect, test } from 'vitest';
import { valuesIn, valuesOfFile, type CellText } from './values.ts';

/** Columns of a table without a head, as "value | format", or the text itself where it stays text. */
function read(...columns: readonly (readonly string[])[]): string[][] {
  const cells = columns.flatMap((own, column) =>
    own.map((text, row): CellText => ({ text, row, column, isHead: false, isEven: true })),
  );
  const values = valuesIn(cells);
  return columns.map((own, column) =>
    own.map((text, row) => {
      const at = cells.findIndex((cell) => cell.row === row && cell.column === column);
      const value = values[at];
      return value === undefined ? text : `${value.value} | ${value.format}`;
    }),
  );
}
const column = (...texts: readonly string[]) => read(texts)[0];
const one = (text: string) => column(text)?.[0];

test('the Arabic sign for thousands is none in a table that has it before decimals', () => {
  expect(column('١٬٢٣٤', '٤٦٣٬٧')).toEqual(['١٬٢٣٤', '463.7 | 0.0']);
  expect(read(['١٬٢٣٤'], ['٤٦٣٬٧'])).toEqual([['١٬٢٣٤'], ['463.7 | 0.0']]);
  expect(column('١٬٢٣٤', '٤٦٣')).toEqual(['1234 | #,##0', '463 | 0']);
});

test('a first row of numbers is no head, whatever its letters look like', () => {
  const valuesOf = (rows: readonly (readonly string[])[]) =>
    valuesIn(
      rows.flatMap((own, row) =>
        own.map((text, at) => ({ text, row, column: at, isHead: row === 0, isEven: true })),
      ),
    ).map((value) => value?.value);
  expect(
    valuesOf([
      ['Oil', '8,945.9', '0.3'],
      ['Gas', '512.8', '1.6'],
    ]),
  ).toEqual([undefined, '8945.9', '0.3', undefined, '512.8', '1.6']);
  // Years and the names of a few columns are.
  expect(valuesOf([['Item', '2025', '2026']])).toEqual([undefined, undefined, undefined]);
  expect(valuesOf([['Class', 'sd', '2.50%', '97.50%', 'P']]).filter(Boolean)).toEqual([]);
});

describe('a number by itself', () => {
  test.each([
    ['0', '0 | 0'],
    ['42', '42 | 0'],
    ['2024', '2024 | 0'],
    ['12.5', '12.5 | 0.0'],
    ['12,50', '12.50 | 0.00'],
    ['0.234', '0.234 | 0.000'],
    ['1,234.56', '1234.56 | #,##0.00'],
    ['1.234,56', '1234.56 | #,##0.00'],
    ['1 234,56', '1234.56 | #,##0.00'],
    ['1\u202F234\u00A0567,8', '1234567.8 | #,##0.0'],
    ['1,234,567', '1234567 | #,##0'],
    ['1.234.567', '1234567 | #,##0'],
    ["1'234.50", '1234.50 | #,##0.00'],
    ['١٬٢٣٤٫٥٦', '1234.56 | #,##0.00'],
    ['۱٬۲۳۴٫۵', '1234.5 | #,##0.0'],
    ['١٢٫٥', '12.5 | 0.0'],
    // The World Health Organization writes the comma as a low quotation mark.
    ['١٣٢٨\u201A٩', '1328.9 | 0.0'],
    // In its Arabic budgets the sign for thousands stands before the decimals.
    ['٤٦٣٬٧', '463.7 | 0.0'],
    ['١ ٠٠٠٬٠', '1000.0 | #,##0.0'],
    ['.25', '0.25 | #.00'],
    ['1234,567', '1234.567 | 0.000'],
  ])('%s', (text, wanted) => {
    expect(one(text)).toBe(wanted);
  });

  test.each([
    ['-5.2', '-5.2 | 0.0'],
    ['−1,234.5', '-1234.5 | #,##0.0'],
    ['–7', '-7 | 0'],
    ['5.2-', '-5.2 | 0.0'],
    ['+3.1', '3.1 | +0.0;-0.0'],
    ['12.5%', '0.125 | 0.0%'],
    ['12.5 %', '0.125 | 0.0%'],
    ['٪١٢٫٥', '0.125 | 0.0%'],
    ['-3%', '-0.03 | 0%'],
    ['150%', '1.50 | 0%'],
    ['$1,234.56', '1234.56 | "$"#,##0.00'],
    ['1.234,56 €', '1234.56 | #,##0.00" €"'],
    ['-£5.00', '-5.00 | "£"0.00'],
    ['R$ 12,50', '12.50 | "R$ "0.00'],
  ])('with a sign: %s', (text, wanted) => {
    expect(one(text)).toBe(wanted);
  });

  test.each([
    ...['', '-', '—', 'n/a', '12a', '1/2', '3 of 4', '12:30', '5 kg', '1,2,3', '(a)', '5-10'],
    ...['2024-2025', '2024/25', '10.1.3', '192.168.0.1', 'A76/4', 'ISO 9001'],
    // Telephone numbers and codes.
    ...['007', '0123', '01/23', '+1 202 555 0123', '555-1234', '0800 123 456', '0501234567'],
    ...['5551234567', '+96824123456', '612 345 678', '12 34 56', '1234 5678 9012 3456'],
    // More digits than a cell can hold.
    ...['1234567890123456', '1.2345678901234567', '1,234,567,890,123,456'],
    // Which sign is which is not known.
    ...['1,234', '1.234', '1 234', '١,٢٣٤', '١.٢٣٤', '$1,234', '1,234%'],
    // A number of a list, a note, or a loss.
    ...['5-', '(5)', '(0.12)', '(1,234)'],
    // Both kinds of digits in one number.
    ...['٥3٫5', '12\n13', '1,2 3', '- 5', '--5', '%', '5%%', '$5€', '(5', '5)'],
    ...['1.234.56', '12,34,567', '0,123.4', '00.5', '1..2', '5.', '5,'],
  ])('stays text: "%s"', (text) => {
    expect(one(text)).toBe(text);
  });

  test('a small number of a note behind it makes it text', () => {
    const cell = { text: '1,234.51', row: 0, column: 0, isHead: false };
    expect(valuesIn([{ ...cell, isEven: false }])).toEqual([undefined]);
    expect(valuesIn([{ ...cell, isEven: true }])[0]?.value).toBe('1234.51');
  });

  test('the head stays text, and decides nothing', () => {
    const cell = (text: string, row: number): CellText => ({
      ...{ text, row, column: 0, isEven: true },
      isHead: row === 0,
    });
    expect(valuesIn([cell('2023', 0), cell('5', 1)]).map((own) => own?.value)).toEqual([
      undefined,
      '5',
    ]);
    expect(valuesIn([cell('1,234.5', 0), cell('1,234', 1)])).toEqual([undefined, undefined]);
  });
});

describe('what one cell leaves open, the others decide', () => {
  test('the column, by another number whose signs are clear', () => {
    expect(column('1,234', '12.5')).toEqual(['1234 | #,##0', '12.5 | 0.0']);
    expect(column('1.234', '12.5')).toEqual(['1.234 | 0.000', '12.5 | 0.0']);
    expect(column('1.234', '12,5')).toEqual(['1234 | #,##0', '12.5 | 0.0']);
    expect(column('1,234', '0,5')).toEqual(['1.234 | 0.000', '0.5 | 0.0']);
    expect(column('1,234', '1,234,567')).toEqual(['1234 | #,##0', '1234567 | #,##0']);
    expect(column('1.234', '1.234.567')).toEqual(['1234 | #,##0', '1234567 | #,##0']);
  });

  test('the table, where the column says nothing', () => {
    expect(read(['1,234', '5,678'], ['0.5', '0.75'])[0]).toEqual(['1234 | #,##0', '5678 | #,##0']);
    expect(read(['1.234', '5.678'], ['0,5', '0,75'])[0]).toEqual(['1234 | #,##0', '5678 | #,##0']);
  });

  test('the column comes before the table', () => {
    const [counts, shares] = read(['1,234', '0,5'], ['1.234', '0.5']);
    expect(counts).toEqual(['1.234 | 0.000', '0.5 | 0.0']);
    expect(shares).toEqual(['1.234 | 0.000', '0.5 | 0.0']);
  });

  test('numbers below a thousand without a sign beside it: then it parts thousands', () => {
    expect(column('1,234', '567', '12,345')).toEqual(['1234 | #,##0', '567 | 0', '12345 | #,##0']);
    expect(column('1.234', '567', '12.345')).toEqual(['1234 | #,##0', '567 | 0', '12345 | #,##0']);
    // A number of thousands without a sign says that the sign is another one.
    expect(column('1.234', '567', '12.345', '2024')?.[0]).toBe('1.234');
    // Nothing decides.
    expect(column('1,234', '5,678')).toEqual(['1,234', '5,678']);
  });

  test('so does a column for the others of its table, unless they say something else', () => {
    const parts = ['1,234', '567', '8,901'];
    expect(read(parts, ['4,290', '10,910'])[1]).toEqual(['4290 | #,##0', '10910 | #,##0']);
    expect(read(parts, ['4,290', '10,910'], ['1.500', '900', '2.250'])[1]?.[0]).toBe('4,290');
    expect(read(parts, ['4,290', '1,5'])[1]).toEqual(['4.290 | 0.000', '1.5 | 0.0']);
    // The column says thousands, and the table that this sign stands before decimals.
    expect(read(parts, ['0,5', '7,25'])[0]).toEqual(['1,234', '567 | 0', '8,901']);
  });

  test('spaces part thousands where numbers of several lengths stand below each other', () => {
    expect(column('1 234', '567', '12 345')).toEqual(['1234 | #,##0', '567 | 0', '12345 | #,##0']);
    expect(column('1 234', '12 345,6')).toEqual(['1234 | #,##0', '12345.6 | #,##0.0']);
    expect(column('612 345 678', '698 765 432')).toEqual(['612 345 678', '698 765 432']);
    // Numbers of another column say nothing of telephone numbers, but one with decimals does.
    expect(read(['612 345 678', '698 765 432'], ['1', '2'])[0]?.[0]).toBe('612 345 678');
    expect(read(['1 234', '5 678'], ['1 234,5', '2'])[0]?.[0]).toBe('1234 | #,##0');
  });

  test('a column of spaced thousands that all have one length, where no telephone number is likely', () => {
    // No number of its own begins with 0, so these two groups are one.
    expect(column('5 068', '3 937', '6 396')?.[1]).toBe('3937 | #,##0');
    expect(column('5 168', '3 937')).toEqual(['5 168', '3 937']);
    expect(column('612 045 678', '698 765 432')?.[0]).toBe('612 045 678');
    // Such a column speaks for those beside it, but not for what is as long as a telephone number.
    const beside = read(
      ['1 234', '567', '12 345'],
      ['5 168', '3 937'],
      ['612 345 678', '698 765 432'],
    );
    expect(beside[1]).toEqual(['5168 | #,##0', '3937 | #,##0']);
    expect(beside[2]?.[0]).toBe('612 345 678');
    // Whole numbers of five digits without a space say that a space is something else.
    expect(read(['1 234', '567', '12 345'], ['5 168', '39371'])[1]?.[0]).toBe('5 168');
  });

  test('a sign with a space behind it, where it is surely no line of a list', () => {
    expect(column('- 19,8', '+ 0,4')).toEqual(['-19.8 | 0.0', '0.4 | +0.0;-0.0']);
    expect(column('— 31 280', '— 7', '512')).toEqual(['-31280 | #,##0', '-7 | 0', '512 | 0']);
    expect(column('- 5', '- 7', '- 12')).toEqual(['- 5', '- 7', '- 12']);
    expect(column('+ 49 301 234', '+ 49 301 235')?.[0]).toBe('+ 49 301 234');
  });

  test('names of currencies in three letters', () => {
    expect(column('CHF 1.234,56', '1 000,50 EUR', '12,5 DM')).toEqual([
      '1234.56 | "CHF "#,##0.00',
      '1000.50 | #,##0.00" EUR"',
      '12.5 | 0.0" DM"',
    ]);
  });

  test('letters of several sizes, where neither the first digits nor the last can be a note', () => {
    const uneven = (text: string) =>
      valuesIn([{ text, row: 0, column: 0, isHead: false, isEven: false }])[0]?.value;
    expect(uneven('1.650.000')).toBe('1650000');
    expect(uneven('2.176,9')).toBe('2176.9');
    // The last two are 1,800,000 and 321.8 with a note before them.
    for (const text of ['1.650,25', '123', '12,51', '12,51%', '21,800,000', '1321.8'])
      expect(uneven(text)).toBeUndefined();
  });

  test('two ways in one column: the one that is there more often, and the other stays text', () => {
    expect(column('1.5', '2.5', '3.5', '1,2')).toEqual([
      '1.5 | 0.0',
      '2.5 | 0.0',
      '3.5 | 0.0',
      '1,2',
    ]);
    expect(column('1.5', '1,2')).toEqual(['1.5', '1,2']);
  });

  test('a share, and a number with two kinds of signs, can be nothing else in any column', () => {
    expect(column('12.5%', '30.4%', '23,1 %')).toEqual([
      '0.125 | 0.0%',
      '0.304 | 0.0%',
      '0.231 | 0.0%',
    ]);
    expect(column('1,250.50', '987.10', '1.118,40')?.[2]).toBe('1118.40 | #,##0.00');
    // The number of a chapter looks like this.
    expect(column('12.5', '30.4', '23,1')?.[2]).toBe('23,1');
  });

  test('codes make the column text', () => {
    expect(column('001', '102', '1234')).toEqual(['001', '102', '1234 | 0']);
    expect(column('1.2', '1.2.1', '1.3')).toEqual(['1.2', '1.2.1', '1.3']);
    expect(column('5551234', '5559876', '5550000')).toEqual(['5551234', '5559876', '5550000']);
    expect(column('5551234', '55598', '555000')?.[0]).toBe('5551234 | 0');
  });

  test('numbers among codes with letters are codes', () => {
    expect(column('6c', 'd2', '53', '7', '100')).toEqual(['6c', 'd2', '53', '7 | 0', '100 | 0']);
    const table = read(['6c', 'd2'], ['f3', 'a1'], ['53', '12']);
    expect(table[2]).toEqual(['53', '12']);
    // Names of rows say nothing of the numbers beside them, and neither does the letter of a note.
    expect(read(['A1', 'A2'], ['53', '12'], ['1', '2'])[1]).toEqual(['53 | 0', '12 | 0']);
    expect(column('25a', '250')?.[1]).toBe('250 | 0');
  });

  test('brackets are a loss in a table of money, and otherwise stay text', () => {
    expect(read(['$1,200.50', '(300.25)', '900'])[0]).toEqual([
      '1200.50 | "$"#,##0.00',
      '-300.25 | 0.00;(0.00)',
      '900 | 0',
    ]);
    expect(column('1,200.5', '(1,300.5)', '900.5')?.[1]).toBe('-1300.5 | #,##0.0;(#,##0.0)');
    // An error below each value, as in journals.
    expect(column('0.45', '(0.12)', '0.33', '(0.10)', '0.2')?.[1]).toBe('(0.12)');
    // Where a minus stands too, brackets say something else.
    expect(column('$5.50', '(3.50)', '-2.50', '7.50')?.[1]).toBe('(3.50)');
    // The numbers of the columns.
    const [first, second] = read(['$5.50', '(1)', '6.50', '7.50'], ['$5.50', '(2)', '6.50', '7.5']);
    expect([first?.[1], second?.[1]]).toEqual(['(1)', '(2)']);
  });

  test('brackets around thousands are a loss once it is known that they are thousands', () => {
    expect(column('1,234', '567', '(1,840)', '2,500')?.[2]).toBe('-1840 | #,##0;(#,##0)');
    // The error of a value stands below it, with the same three decimals.
    expect(column('1.234', '0.5', '(1.840)', '2.500')?.[2]).toBe('(1.840)');
  });

  test('brackets are a loss in a column of numbers with as many decimals', () => {
    const names = ['Rooms', 'Refund', 'Meals', 'Travel'];
    const [, values] = read(names, ['120.50', '(150.25)', '88.10', '95.00']);
    expect(values?.[1]).toBe('-150.25 | 0.00;(0.00)');
    expect(column('120.50', '(150.25)', '88.10', '95.00')?.[1]).toBe('-150.25 | 0.00;(0.00)');
    expect(read(names, ['120,50', '(150,25)', '88,10', '95,00'])[1]?.[1]).toMatch(/^-150\.25/);
    expect(read(['قاعات', 'خصم', 'وجبات'], ['١٢٠٫٥٠', '(١٥٠٫٢٥)', '٨٨٫١٠'])[1]?.[1]).toMatch(
      /^-150\.25/,
    );
    // What is taken off, and what is left.
    const steps = ['Sales', 'Goods', 'Rest', 'Tax', 'Profit'];
    expect(read(steps, ['100.00', '(20.00)', '80.00', '(30.00)', '50.00'])[1]?.[3]).toMatch(/^-30/);
  });

  test('brackets stay text where they can be an error, a share or a count', () => {
    // An error stands below its value, and its row has no name.
    const [, errors] = read(['Age', '', 'Income', 'Rooms'], ['0.45', '(0.12)', '0.33', '0.20']);
    expect(errors?.[1]).toBe('(0.12)');
    const [, named] = read(
      ['Age', 'Std. error', 'Income', 'Rooms'],
      ['0.45', '(0.12)', '0.33', '0.20'],
    );
    expect(named?.[1]).toBe('(0.12)');
    const [, twice] = read(
      ['Age', 't', 'Income', 't', 'Rooms', 'Size'],
      ['0.45', '(2.12)', '0.33', '(1.10)', '0.20', '0.10'],
    );
    expect(twice?.[1]).toBe('(2.12)');
    // Other decimals than the numbers around it, or none.
    const names = ['A b', 'C d', 'E f', 'G h'];
    expect(read(names, ['45', '(12.5)', '60', '70'])[1]?.[1]).toBe('(12.5)');
    expect(read(names, ['45', '(12)', '60', '70'])[1]?.[1]).toBe('(12)');
    // A minus elsewhere in the table.
    expect(read(names, ['4.5', '(1.5)', '6.0', '7.0'], ['1', '-2', '3', '4'])[1]?.[1]).toBe(
      '(1.5)',
    );
  });

  test('a share with a minus says nothing about the brackets of another column', () => {
    const names = ['Rooms', 'Refund', 'Meals', 'Travel'];
    const money = ['120.50', '(150.25)', '88.10', '95.00'];
    const lossOf = (...shares: string[]) => read(names, money, shares)[1]?.[1];
    expect(lossOf('4.5 %', '-2.0 %', '3.0 %', '1.0 %')).toBe('-150.25 | 0.00;(0.00)');
    expect(lossOf('4.5', '-2.0', '3.0', '1.0')).toBe('(150.25)');
    expect(read(names, ['4.5 %', '(1.5 %)', '3.0 %', '-1.0 %'])[1]?.[1]).toBe('(1.5 %)');
  });

  test('a minus behind whole numbers, where another number shows that it is one', () => {
    expect(column('1.5-', '3-')).toEqual(['-1.5 | 0.0', '-3 | 0']);
    expect(column('1-', '2-', '3-')).toEqual(['1-', '2-', '3-']);
  });
});

describe('what a table leaves open, the whole file decides', () => {
  const sheet = (...columns: readonly (readonly string[])[]) =>
    columns.flatMap((own, at) =>
      own.map((text, row): CellText => ({ text, row, column: at, isHead: false, isEven: true })),
    );
  const open = sheet(['1,234', '5,678']);
  const shown = (...sheets: readonly (readonly CellText[])[]) =>
    valuesOfFile(sheets)[0]?.map((own) =>
      own === undefined ? undefined : [own.value, own.isByFile === true],
    );

  test('by numbers whose signs are clear', () => {
    expect(shown(open)).toEqual([undefined, undefined]);
    expect(shown(open, sheet(['1,234.50']))).toEqual([
      ['1234', true],
      ['5678', true],
    ]);
    expect(shown(open, sheet(['1.234,50']))?.[0]).toEqual(['1.234', true]);
    expect(shown(sheet(['1.234', '5.678']), sheet(['12,5%']))?.[0]).toEqual(['1234', true]);
    expect(shown(open, sheet(['0.5']))?.[0]).toEqual(['1234', true]);
    expect(shown(open, sheet(['8.25', '3.75', '4.10']))?.[0]).toEqual(['1234', true]);
  });

  test('and not where it says two things, or nothing that is sure', () => {
    expect(shown(open, sheet(['1,234.50']), sheet(['1.234,50']))?.[0]).toBeUndefined();
    expect(shown(open, sheet(['1,234.50'], ['0,5']))?.[0]).toBeUndefined();
    // The numbers of chapters are no decimals.
    expect(shown(open, sheet(['1.1', '1.2', '1.3', '2.1']))?.[0]).toBeUndefined();
    expect(shown(open, sheet(['3.4']))?.[0]).toBeUndefined();
  });

  test('and only what the column and the table leave open', () => {
    const own = sheet(['1,234', '0,5']);
    expect(shown(own, sheet(['1,234.50']))).toEqual([
      ['1.234', false],
      ['0.5', false],
    ]);
  });

  test('also whether a number in brackets is a loss', () => {
    expect(shown(sheet(['1,234', '(5,678)', '2,500']), sheet(['1,234.50']))?.[1]).toEqual([
      '-5678',
      true,
    ]);
  });
});

describe('dates', () => {
  test('are dates only where day and month are certain', () => {
    expect(one('2026-12-30')).toBe('46386 | yyyy"-"mm"-"dd');
    expect(one('2026/1/5')).toBe('46027 | yyyy"/"m"/"d');
    expect(one('30/12/2026')).toBe('46386 | dd"/"mm"/"yyyy');
    expect(one('12/30/2026')).toBe('46386 | mm"/"dd"/"yyyy');
    expect(one('٣٠/١٢/٢٠٢٦')).toBe('46386 | dd"/"mm"/"yyyy');
    expect(one('5.6.2026')).toBe('46178 | d"."m"."yyyy');
    for (const text of ['03/04/2026', '3-4-2026', '31/02/2026', '2026-13-01', '30/12/26'])
      expect(one(text)).toBe(text);
    // Another calendar, and days that the format counts wrong.
    for (const text of ['15/06/1447', '01/13/1900']) expect(one(text)).toBe(text);
  });

  test('are dates with the name of a month, in the language of the page', () => {
    expect(one('15 Jan 2026')).toBe('46037 | [$-409]dd" "mmm" "yyyy');
    expect(one('05 January 2026')).toBe('46027 | [$-409]dd" "mmmm" "yyyy');
    expect(one('Jan. 15, 2026')).toBe('46037 | [$-409]mmm". "dd", "yyyy');
    expect(one('15-Jan-2026')).toBe('46037 | [$-409]dd"-"mmm"-"yyyy');
    expect(one('15. März 2026')).toBe('46096 | [$-407]dd". "mmmm" "yyyy');
    expect(one('1 août 2026')).toBe('46235 | [$-40C]d" "mmmm" "yyyy');
    expect(one('3 dic 2026')).toBe('46359 | [$-40A]d" "mmm" "yyyy');
    for (const text of [
      '15 Jan',
      'Jan 2026',
      '31 Feb 2026',
      '15 Jam 2026',
      '15 Jan 26',
      'May 2026',
    ])
      expect(one(text)).toBe(text);
  });

  test('another date of the column can make it certain', () => {
    expect(column('03/04/2026', '30/12/2026')?.[0]).toBe('46115 | dd"/"mm"/"yyyy');
    expect(column('03/04/2026', '12/30/2026')?.[0]).toBe('46085 | mm"/"dd"/"yyyy');
    expect(column('03/04/2026', '30/12/2026', '12/30/2026')).toEqual([
      '03/04/2026',
      '30/12/2026',
      '12/30/2026',
    ]);
  });
});
