import { strToU8, zipSync } from 'fflate';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { deflateSync, crc32 } from 'node:zlib';
import { files } from './paths.mjs';

/**
 * Makes the Office files of the study from raw XML, so that everything in them is known.
 * "words.mjs" looks for their words in the PDF. Usage: node scripts/spikes/office/make.mjs
 */
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006';
const esc = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

/** A picture of 120 by 60 pixels: orange with a blue frame. */
function picture() {
  const [width, height] = [120, 60];
  const rows = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const edge = x < 6 || y < 6 || x >= width - 6 || y >= height - 6;
      rows.set(edge ? [31, 78, 121] : [237, 125, 49], y * (width * 3 + 1) + 1 + x * 3);
    }
  }
  const chunk = (name, data) => {
    const body = Buffer.concat([Buffer.from(name), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width);
  head.writeUInt32BE(height, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const relations = (list) =>
  `${XML}<Relationships xmlns="${PACKAGE}/relationships">${list
    .map(
      ([id, type, target]) =>
        `<Relationship Id="${id}" Type="${OFFICE}/relationships/${type}" Target="${target}"/>`,
    )
    .join('')}</Relationships>`;
const contentTypes = (parts) =>
  `${XML}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${Object.entries(
    parts,
  )
    .map(
      ([name, type]) =>
        `<Override PartName="/${name}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`,
    )
    .join('')}</Types>`;

/** The colours and fonts that every file of Office carries. Automatic colours of charts need them. */
function theme() {
  const colours = {
    dk1: '000000',
    lt1: 'FFFFFF',
    dk2: '1F4E79',
    lt2: 'E7E6E6',
    accent1: '4472C4',
    accent2: 'ED7D31',
    accent3: 'A5A5A5',
    accent4: 'FFC000',
    accent5: '5B9BD5',
    accent6: '70AD47',
    hlink: '0563C1',
    folHlink: '954F72',
  };
  const fonts = '<a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/>';
  const plain = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  const line = `<a:ln w="6350">${plain}</a:ln>`;
  const effect = '<a:effectStyle><a:effectLst/></a:effectStyle>';
  return `${XML}<a:theme xmlns:a="${DRAWING}/main" name="Plain"><a:themeElements><a:clrScheme name="Plain">${Object.entries(
    colours,
  )
    .map(([key, value]) => `<a:${key}><a:srgbClr val="${value}"/></a:${key}>`)
    .join(
      '',
    )}</a:clrScheme><a:fontScheme name="Plain"><a:majorFont>${fonts}</a:majorFont><a:minorFont>${fonts}</a:minorFont></a:fontScheme><a:fmtScheme name="Plain"><a:fillStyleLst>${plain.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${line.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${effect.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${plain.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
}

function pack(name, parts) {
  // One date for all, so that the same script makes the same bytes.
  const options = { mtime: new Date(2026, 0, 1) };
  const entries = Object.entries(parts).map(([file, data]) => [
    file,
    [typeof data === 'string' ? strToU8(data) : new Uint8Array(data), options],
  ]);
  writeFileSync(path.join(files, 'made', name), zipSync(Object.fromEntries(entries)));
}

// Word -----------------------------------------------------------------------------------------

const run = (text, { font, size, bold, italic, colour, rtl, underline } = {}) =>
  `<w:r><w:rPr>${font ? `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/>` : ''}${bold ? '<w:b/><w:bCs/>' : ''}${italic ? '<w:i/><w:iCs/>' : ''}${colour ? `<w:color w:val="${colour}"/>` : ''}${size ? `<w:sz w:val="${size * 2}"/><w:szCs w:val="${size * 2}"/>` : ''}${underline ? '<w:u w:val="single"/>' : ''}${rtl ? '<w:rtl/>' : ''}</w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
const paragraph = (content, { style, list, align, bidi, breakBefore } = {}) =>
  `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${breakBefore ? '<w:pageBreakBefore/>' : ''}${list ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${list}"/></w:numPr>` : ''}${bidi ? '<w:bidi/>' : ''}${align ? `<w:jc w:val="${align}"/>` : ''}</w:pPr>${content}</w:p>`;
const table = (rows, { bidi, option = {} } = {}) => {
  const width = Math.floor(9000 / rows[0].length);
  const border = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
    .map((side) => `<w:${side} w:val="single" w:sz="8" w:space="0" w:color="1F4E79"/>`)
    .join('');
  return `<w:tbl><w:tblPr>${bidi ? '<w:bidiVisual/>' : ''}<w:tblW w:w="${width * rows[0].length}" w:type="dxa"/><w:tblBorders>${border}</w:tblBorders></w:tblPr><w:tblGrid>${rows[0].map(() => `<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>${rows
    .map(
      (cells, index) =>
        `<w:tr>${cells.map((cell) => `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${index === 0 ? '<w:shd w:val="clear" w:color="auto" w:fill="DDEBF7"/>' : ''}</w:tcPr>${paragraph(run(cell, { ...option, bold: index === 0 }), { bidi })}</w:tc>`).join('')}</w:tr>`,
    )
    .join('')}</w:tbl>`;
};
const inlinePicture = `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="1828800" cy="914400"/><wp:docPr id="1" name="Picture"/><a:graphic xmlns:a="${DRAWING}/main"><a:graphicData uri="${DRAWING}/picture"><pic:pic xmlns:pic="${DRAWING}/picture"><pic:nvPicPr><pic:cNvPr id="1" name="p.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId3"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1828800" cy="914400"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;

function word(name, body, { font, bidi, header, footer }) {
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const space = `xmlns:w="${W}" xmlns:r="${OFFICE}/relationships" xmlns:wp="${DRAWING}/wordprocessingDrawing"`;
  const level = (id, format, text) =>
    `<w:abstractNum w:abstractNumId="${id}"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>`;
  const heading = (id, size, colour) =>
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="heading ${id.at(-1)}"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/></w:pPr><w:rPr><w:rFonts w:ascii="${bidi ? font : 'Cambria'}" w:hAnsi="${bidi ? font : 'Cambria'}" w:cs="${font}"/><w:b/><w:bCs/><w:color w:val="${colour}"/><w:sz w:val="${size * 2}"/><w:szCs w:val="${size * 2}"/></w:rPr></w:style>`;
  const field =
    '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>';
  pack(name, {
    '[Content_Types].xml': contentTypes({
      'word/document.xml': 'wordprocessingml.document.main',
      'word/styles.xml': 'wordprocessingml.styles',
      'word/numbering.xml': 'wordprocessingml.numbering',
      'word/header1.xml': 'wordprocessingml.header',
      'word/footer1.xml': 'wordprocessingml.footer',
      'word/theme/theme1.xml': 'theme',
    }),
    'word/theme/theme1.xml': theme(),
    '_rels/.rels': relations([['rId1', 'officeDocument', 'word/document.xml']]),
    'word/_rels/document.xml.rels': relations([
      ['rId1', 'styles', 'styles.xml'],
      ['rId2', 'numbering', 'numbering.xml'],
      ['rId3', 'image', 'media/p.png'],
      ['rId4', 'header', 'header1.xml'],
      ['rId5', 'footer', 'footer1.xml'],
      ['rId6', 'theme', 'theme/theme1.xml'],
    ]),
    'word/media/p.png': picture(),
    'word/document.xml': `${XML}<w:document ${space}><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="rId4"/><w:footerReference w:type="default" r:id="rId5"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/>${bidi ? '<w:bidi/>' : ''}</w:sectPr></w:body></w:document>`,
    'word/styles.xml': `${XML}<w:styles ${space}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/><w:sz w:val="${bidi ? 28 : 22}"/><w:szCs w:val="${bidi ? 28 : 22}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>${heading('Heading1', 20, '1F4E79')}${heading('Heading2', 14, '2E74B5')}</w:styles>`,
    'word/numbering.xml': `${XML}<w:numbering ${space}>${level(0, 'bullet', '•')}${level(1, 'decimal', '%1.')}<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>`,
    'word/header1.xml': `${XML}<w:hdr ${space}>${paragraph(run(header, { rtl: bidi }), { bidi })}</w:hdr>`,
    'word/footer1.xml': `${XML}<w:ftr ${space}>${paragraph(run(footer, { rtl: bidi }) + field, { bidi, align: 'center' })}</w:ftr>`,
  });
}

const WORDS =
  'the report shows how a small team plans its work over one year and what each month costs in time money and care when nothing goes as first agreed because people change their minds and every change needs a reason that others can read later without asking again'.split(
    ' ',
  );
/** Sentences that are always the same: a small generator with a fixed start. */
function prose(seed, count) {
  let state = seed;
  // "mulberry32", a known small generator.
  const next = (limit) => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % limit;
  };
  return Array.from({ length: count }, () => {
    const words = Array.from({ length: 9 + next(9) }, () => WORDS[next(WORDS.length)]);
    words[0] = words[0][0].toUpperCase() + words[0].slice(1);
    return `${words.join(' ')}.`;
  }).join(' ');
}

const english = [
  paragraph(run('Quarterly report'), { style: 'Heading1' }),
  paragraph(
    run('This paragraph is set in Calibri. It has ') +
      run('bold words', { bold: true }) +
      run(', ') +
      run('italic words', { italic: true }) +
      run(', ') +
      run('red words', { colour: 'C00000' }) +
      run(' and ') +
      run('underlined words', { underline: true }) +
      run(`. ${prose(1, 4)}`),
  ),
  paragraph(run(`Cambria: ${prose(2, 3)}`, { font: 'Cambria' }), { align: 'both' }),
  paragraph(run(`Arial: ${prose(3, 3)}`, { font: 'Arial' })),
  paragraph(run(`Times New Roman: ${prose(4, 3)}`, { font: 'Times New Roman' }), { align: 'both' }),
  paragraph(run('What we did'), { style: 'Heading2' }),
  ...['First bullet', 'Second bullet', 'Third bullet'].map((text) =>
    paragraph(run(text), { list: 1 }),
  ),
  ...['Numbered one', 'Numbered two', 'Numbered three'].map((text) =>
    paragraph(run(text), { list: 2 }),
  ),
  paragraph(run('Costs by month'), { style: 'Heading1', breakBefore: true }),
  table([
    ['Month', 'Planned', 'Spent', 'Left'],
    ['January', '1,200.00', '1,150.50', '49.50'],
    ['February', '1,300.00', '1,420.75', '-120.75'],
    ['March', '1,250.00', '990.00', '260.00'],
  ]),
  paragraph(run('The picture below is two inches wide.')),
  paragraph(inlinePicture, { align: 'center' }),
  paragraph(run(prose(5, 5))),
].join('');

const arabicOption = { rtl: true };
const arabic =
  (font) =>
  (text, more = {}) =>
    run(text, { ...arabicOption, font, ...more });
const traditional = arabic('Traditional Arabic');
const simplified = arabic('Simplified Arabic');
const sakkal = arabic('Sakkal Majalla');
const arial = arabic('Arial');
const arabicBody = [
  paragraph(traditional('تقرير الربع الأول'), { style: 'Heading1', bidi: true }),
  paragraph(
    traditional(
      'اجتمع الفريق في 15/06/2026 واتفق على خطة العمل، وبلغت النسبة 12.5% من الميزانية. أرسل قسم ',
    ) +
      run('Finance', { font: 'Traditional Arabic' }) +
      traditional(' الملف إلى المدير في الساعة 10:30 صباحًا.'),
    { bidi: true },
  ),
  paragraph(
    simplified(
      'هذه الفقرة بخط آخر، وفيها كلمات مثل الأعلى والإدارة والمسؤولية ولا بد من قراءتها كاملة.',
    ),
    { bidi: true },
  ),
  paragraph(
    sakkal('فقرة ثالثة فيها ') +
      sakkal('كلمات بارزة', { bold: true }) +
      sakkal(' وكلمات ') +
      sakkal('حمراء', { colour: 'C00000' }) +
      sakkal(' ورقم الهاتف 04 123 4567.'),
    { bidi: true },
  ),
  paragraph(arial('وهذه فقرة بخط Arial، فيها تشكيل: مُحَمَّدٌ كَتَبَ الدَّرْسَ.'), {
    bidi: true,
    align: 'both',
  }),
  ...['البند الأول', 'البند الثاني', 'البند الثالث'].map((text) =>
    paragraph(traditional(text), { list: 2, bidi: true }),
  ),
  table(
    [
      ['الشهر', 'المخطط', 'المصروف'],
      ['يناير', '1200', '1150'],
      ['فبراير', '1300', '1420'],
    ],
    { bidi: true, option: { rtl: true, font: 'Traditional Arabic' } },
  ),
].join('');

// Excel ----------------------------------------------------------------------------------------

function excel(name) {
  const S = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  /** A formula carries its last result, as Excel saves it. */
  const cell = (column, row, value, style = 0, last = undefined) => {
    const at = `${String.fromCharCode(65 + column)}${row}`;
    if (typeof value === 'number') return `<c r="${at}" s="${style}"><v>${value}</v></c>`;
    if (value.startsWith('='))
      return `<c r="${at}" s="${style}"><f>${value.slice(1)}</f><v>${last}</v></c>`;
    return `<c r="${at}" s="${style}" t="inlineStr"><is><t>${esc(value)}</t></is></c>`;
  };
  const row = (number, cells) => `<row r="${number}">${cells.join('')}</row>`;
  const months = ['January', 'February', 'March', 'April', 'May', 'June'];
  const north = months.map((_, i) => 1000 + i * 137.5);
  const south = months.map((_, i) => 900 + i * 81.25);
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  const all = sum(north) + sum(south);
  const rows = [
    row(1, [cell(0, 1, 'Sales by month', 4)]),
    row(
      2,
      ['Month', 'North', 'South', 'Total', 'Share', 'Date'].map((text, i) => cell(i, 2, text, 1)),
    ),
    ...months.map((month, i) =>
      row(i + 3, [
        cell(0, i + 3, month, 5),
        cell(1, i + 3, north[i], 2),
        cell(2, i + 3, south[i], 2),
        cell(3, i + 3, `=B${i + 3}+C${i + 3}`, 2, north[i] + south[i]),
        cell(4, i + 3, `=D${i + 3}/SUM(D3:D8)`, 3, (north[i] + south[i]) / all),
        cell(5, i + 3, 46023 + i * 31, 6),
      ]),
    ),
    row(9, [
      cell(0, 9, 'Sum', 1),
      ...[1, 2, 3].map((c) =>
        cell(c, 9, `=SUM(${'ABCD'[c]}3:${'ABCD'[c]}8)`, 2, [sum(north), sum(south), all][c - 1]),
      ),
    ]),
  ];
  // 90 more lines, so that the sheet needs a second and a third page.
  for (let i = 0; i < 90; i++)
    rows.push(row(i + 30, [cell(0, i + 30, `Line ${i + 1}`), cell(1, i + 30, i * 3, 2)]));
  const sheet = (body, more = '', view = '') =>
    `${XML}<worksheet xmlns="${S}" xmlns:r="${OFFICE}/relationships"><sheetViews><sheetView workbookViewId="0"${view}/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="6" width="14" customWidth="1"/></cols><sheetData>${body}</sheetData>${more}</worksheet>`;
  const font = (more = '') => `<font>${more}<sz val="11"/><name val="Calibri"/></font>`;
  const edge =
    '<left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/>';
  const format = (number, fontId, fill, border) =>
    `<xf numFmtId="${number}" fontId="${fontId}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>`;
  const series = (index, column, title) =>
    `<c:ser><c:idx val="${index}"/><c:order val="${index}"/><c:tx><c:strRef><c:f>Sales!$${column}$2</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>${title}</c:v></c:pt></c:strCache></c:strRef></c:tx><c:cat><c:strRef><c:f>Sales!$A$3:$A$8</c:f></c:strRef></c:cat><c:val><c:numRef><c:f>Sales!$${column}$3:$${column}$8</c:f></c:numRef></c:val></c:ser>`;
  pack(name, {
    '[Content_Types].xml': contentTypes({
      'xl/workbook.xml': 'spreadsheetml.sheet.main',
      'xl/styles.xml': 'spreadsheetml.styles',
      'xl/worksheets/sheet1.xml': 'spreadsheetml.worksheet',
      'xl/worksheets/sheet2.xml': 'spreadsheetml.worksheet',
      'xl/drawings/drawing1.xml': 'drawing',
      'xl/charts/chart1.xml': 'drawingml.chart',
      'xl/theme/theme1.xml': 'theme',
    }),
    'xl/theme/theme1.xml': theme(),
    '_rels/.rels': relations([['rId1', 'officeDocument', 'xl/workbook.xml']]),
    'xl/_rels/workbook.xml.rels': relations([
      ['rId1', 'worksheet', 'worksheets/sheet1.xml'],
      ['rId2', 'worksheet', 'worksheets/sheet2.xml'],
      ['rId3', 'styles', 'styles.xml'],
      ['rId4', 'theme', 'theme/theme1.xml'],
    ]),
    'xl/workbook.xml': `${XML}<workbook xmlns="${S}" xmlns:r="${OFFICE}/relationships"><sheets><sheet name="Sales" sheetId="1" r:id="rId1"/><sheet name="المبيعات" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    'xl/styles.xml': `${XML}<styleSheet xmlns="${S}"><fonts count="3">${font()}${font('<b/>')}<font><b/><sz val="16"/><color rgb="FF1F4E79"/><name val="Cambria"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDDEBF7"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${edge}</border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">${format(0, 0, 0, 0)}${format(0, 1, 2, 1)}${format(4, 0, 0, 1)}${format(10, 0, 0, 1)}${format(0, 2, 0, 0)}${format(0, 0, 0, 1)}${format(14, 0, 0, 1)}</cellXfs></styleSheet>`,
    'xl/worksheets/sheet1.xml': sheet(
      rows.join(''),
      '<mergeCells count="1"><mergeCell ref="A1:F1"/></mergeCells><pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait"/><drawing r:id="rId1"/>',
    ),
    'xl/worksheets/_rels/sheet1.xml.rels': relations([
      ['rId1', 'drawing', '../drawings/drawing1.xml'],
    ]),
    'xl/worksheets/sheet2.xml': sheet(
      [
        row(1, [cell(0, 1, 'الشهر', 1), cell(1, 1, 'المبلغ', 1)]),
        row(2, [cell(0, 2, 'يناير', 5), cell(1, 2, 1250.5, 2)]),
        row(3, [cell(0, 3, 'فبراير', 5), cell(1, 3, 980, 2)]),
      ].join(''),
      '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait"/>',
      ' rightToLeft="1"',
    ),
    'xl/drawings/drawing1.xml': `${XML}<xdr:wsDr xmlns:xdr="${DRAWING}/spreadsheetDrawing" xmlns:a="${DRAWING}/main"><xdr:twoCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>10</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>5</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>27</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Chart"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${DRAWING}/chart"><c:chart xmlns:c="${DRAWING}/chart" xmlns:r="${OFFICE}/relationships" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>`,
    'xl/drawings/_rels/drawing1.xml.rels': relations([['rId1', 'chart', '../charts/chart1.xml']]),
    'xl/charts/chart1.xml': `${XML}<c:chartSpace xmlns:c="${DRAWING}/chart" xmlns:a="${DRAWING}/main"><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:p><a:r><a:rPr lang="en-US"/><a:t>North and South</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/>${series(0, 'B', 'North')}${series(1, 'C', 'South')}<c:axId val="1"/><c:axId val="2"/></c:barChart><c:catAx><c:axId val="1"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:crossAx val="2"/></c:catAx><c:valAx><c:axId val="2"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:crossAx val="1"/></c:valAx></c:plotArea><c:legend><c:legendPos val="r"/></c:legend></c:chart></c:chartSpace>`,
  });
}

// PowerPoint -----------------------------------------------------------------------------------

function powerpoint(name) {
  const P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
  const space = `xmlns:p="${P}" xmlns:a="${DRAWING}/main" xmlns:r="${OFFICE}/relationships"`;
  const INCH = 914400;
  const box = (x, y, w, h) =>
    `<a:xfrm><a:off x="${x * INCH}" y="${y * INCH}"/><a:ext cx="${w * INCH}" cy="${h * INCH}"/></a:xfrm>`;
  let id = 2;
  const text = (
    lines,
    place,
    { size, bold, font = 'Calibri', rtl, bullets, fill, shape = 'rect', colour = '000000' },
  ) =>
    `<p:sp><p:nvSpPr><p:cNvPr id="${++id}" name="Text ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${box(...place)}<a:prstGeom prst="${shape}"><a:avLst/></a:prstGeom>${fill ? `<a:solidFill><a:srgbClr val="${fill}"/></a:solidFill>` : '<a:noFill/>'}</p:spPr><p:txBody><a:bodyPr wrap="square" anchor="ctr"/>${lines
      .map(
        (line) =>
          `<a:p><a:pPr${rtl ? ' algn="r" rtl="1"' : ''}${bullets ? ' marL="342900" indent="-342900"' : ''}>${bullets ? '<a:buFont typeface="Arial"/><a:buChar char="•"/>' : '<a:buNone/>'}</a:pPr><a:r><a:rPr lang="${rtl ? 'ar-SA' : 'en-US'}" sz="${size * 100}"${bold ? ' b="1"' : ''}><a:solidFill><a:srgbClr val="${colour}"/></a:solidFill><a:latin typeface="${font}"/><a:cs typeface="${font}"/></a:rPr><a:t>${esc(line)}</a:t></a:r></a:p>`,
      )
      .join('')}</p:txBody></p:sp>`;
  const image = (place) =>
    `<p:pic><p:nvPicPr><p:cNvPr id="${++id}" name="Picture"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${box(...place)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
  const tree = (content) =>
    `<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>${content}</p:spTree></p:cSld>`;
  const slides = [
    text(['Plan for the year'], [1, 0.5, 11.3, 1.2], {
      size: 40,
      bold: true,
      font: 'Cambria',
      colour: '1F4E79',
    }) +
      text(['Start with one team', 'Measure every month', 'Decide in June'], [1, 2, 7, 3.5], {
        size: 28,
        bullets: true,
      }) +
      image([9, 2.5, 3, 1.5]),
    text(['Three steps'], [1, 0.5, 11.3, 1.2], { size: 40, bold: true, font: 'Cambria' }) +
      ['Ask', 'Build', 'Check']
        .map((word, i) =>
          text([word], [1 + i * 4, 3, 3, 1.5], {
            size: 24,
            fill: ['1F4E79', 'ED7D31', '70AD47'][i],
            shape: ['rect', 'roundRect', 'ellipse'][i],
            colour: 'FFFFFF',
          }),
        )
        .join(''),
    text(['خطة السنة'], [1, 0.5, 11.3, 1.2], { size: 40, bold: true, rtl: true, font: 'Arial' }) +
      text(
        ['البداية بفريق واحد', 'نقيس النتيجة كل شهر بنسبة 25%', 'القرار في 30/06/2026'],
        [2, 2, 10.3, 3.5],
        { size: 28, rtl: true, bullets: true, font: 'Traditional Arabic' },
      ),
  ];
  pack(name, {
    '[Content_Types].xml': contentTypes({
      'ppt/presentation.xml': 'presentationml.presentation.main',
      'ppt/slideMasters/slideMaster1.xml': 'presentationml.slideMaster',
      'ppt/slideLayouts/slideLayout1.xml': 'presentationml.slideLayout',
      'ppt/theme/theme1.xml': 'theme',
      ...Object.fromEntries(
        slides.map((_, i) => [`ppt/slides/slide${i + 1}.xml`, 'presentationml.slide']),
      ),
    }),
    '_rels/.rels': relations([['rId1', 'officeDocument', 'ppt/presentation.xml']]),
    'ppt/_rels/presentation.xml.rels': relations([
      ['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'],
      ...slides.map((_, i) => [`rId${i + 2}`, 'slide', `slides/slide${i + 1}.xml`]),
      ['rId9', 'theme', 'theme/theme1.xml'],
    ]),
    'ppt/presentation.xml': `${XML}<p:presentation ${space}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
    'ppt/slideMasters/slideMaster1.xml': `${XML}<p:sldMaster ${space}>${tree('')}<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" ${['accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'].map((each) => `${each}="${each}"`).join(' ')}/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`,
    'ppt/slideMasters/_rels/slideMaster1.xml.rels': relations([
      ['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'],
      ['rId2', 'theme', '../theme/theme1.xml'],
    ]),
    'ppt/slideLayouts/slideLayout1.xml': `${XML}<p:sldLayout ${space} type="blank">${tree('')}<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`,
    'ppt/slideLayouts/_rels/slideLayout1.xml.rels': relations([
      ['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml'],
    ]),
    'ppt/theme/theme1.xml': theme(),
    'ppt/media/p.png': picture(),
    ...Object.fromEntries(
      slides.flatMap((content, i) => [
        [
          `ppt/slides/slide${i + 1}.xml`,
          `${XML}<p:sld ${space}>${tree(content)}<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`,
        ],
        [
          `ppt/slides/_rels/slide${i + 1}.xml.rels`,
          relations([
            ['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'],
            ['rId2', 'image', '../media/p.png'],
          ]),
        ],
      ]),
    ),
  });
}

mkdirSync(path.join(files, 'made'), { recursive: true });
const running = { header: 'Header of the report', footer: 'Page ' };
word('two-pages.docx', english, { font: 'Calibri', ...running });
// Long and without forced breaks: where a page ends depends on every line before it.
const long = Array.from({ length: 654 }, (_, i) => {
  const heading =
    i % 20 === 0 ? paragraph(run(`Chapter ${i / 20 + 1}`), { style: 'Heading1' }) : '';
  const font = ['Calibri', 'Cambria', 'Arial', 'Times New Roman'][Math.floor(i / 20) % 4];
  return (
    heading +
    paragraph(run(`Paragraph ${i + 1}. ${prose(i + 10, 8)}`, { font }), {
      align: i % 2 ? 'both' : undefined,
    })
  );
}).join('');
word('hundred-pages.docx', long, { font: 'Calibri', ...running });
word('arabic.docx', arabicBody, {
  font: 'Traditional Arabic',
  bidi: true,
  header: 'رأس الصفحة',
  footer: 'صفحة ',
});
excel('sheet.xlsx');
powerpoint('slides.pptx');
console.log(`Made five files in ${path.join(files, 'made')}`);
