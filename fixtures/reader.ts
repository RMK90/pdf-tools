import { arabicLines, visualGlyphs, type Line } from './arabic.ts';
import { PdfBuilder, text, type Ref } from './builder.ts';

/** Four pages to be read in the editor: text in two languages, links of every kind and an outline. */
export const readerText = {
  english: ['Reading this page takes a minute.', 'Every word of it can be found.'],
  /** Lines of the third page and of the fourth, as they are typed. */
  arabic: [
    // The line with vowel signs comes first: the engine gives a sign that begins a line to the one before.
    [...arabicLines.slice(2, 3), ...arabicLines.slice(0, 2)],
    arabicLines.slice(3, 6),
  ] as readonly (readonly Line[])[],
};

const hex4 = (value: number) => value.toString(16).toUpperCase().padStart(4, '0');

/** A font that says which letters its signs are, and draws none: only the text counts here. */
function arabicFont(pdf: PdfBuilder, glyphs: readonly string[]): Ref {
  const letters = (glyph: string) => glyph.normalize('NFKC');
  const entries = glyphs.map((glyph, at) => {
    const codes = Array.from({ length: letters(glyph).length }, (_, letter) =>
      hex4(letters(glyph).charCodeAt(letter)),
    );
    return `<${hex4(at + 1)}> <${codes.join('')}>`;
  });
  if (entries.length > 100) throw new Error('A bfchar block holds at most 100 entries');
  const cmap = pdf.add(
    '',
    Buffer.from(`/CIDInit /ProcSet findresource begin 12 dict begin begincmap
/CMapName /Adobe-Identity-UCS def /CMapType 2 def
1 begincodespacerange <0000> <FFFF> endcodespacerange
${String(entries.length)} beginbfchar\n${entries.join('\n')}\nendbfchar
endcmap end end`),
  );
  const marks = glyphs.flatMap((glyph, at) =>
    /^\p{Mn}$/u.test(glyph) ? [`${String(at + 1)} [0]`] : [],
  );
  const descriptor = pdf.add(
    '<< /Type /FontDescriptor /FontName /Synthetic /Flags 4 /FontBBox [0 -200 1000 800] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 700 /StemV 80 >>',
  );
  const own = pdf.add(
    `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /Synthetic /FontDescriptor ${descriptor} /DW 500 ` +
      `/W [${marks.join(' ')}] /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> >>`,
  );
  return pdf.add(
    `<< /Type /Font /Subtype /Type0 /BaseFont /Synthetic /Encoding /Identity-H /DescendantFonts [${own}] /ToUnicode ${cmap} >>`,
  );
}

export function readerPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const links = pdf.add('');
  const first = pdf.addPage({ text: readerText.english, entries: `/Annots ${links}` });
  const second = pdf.addPage({
    mediaBox: [0, 0, 842, 595],
    text: ['A wide page between the others.'],
  });

  const visual = readerText.arabic.map((lines) => lines.map(visualGlyphs));
  const glyphs = [...new Set(visual.flat(2))];
  const font = arabicFont(pdf, glyphs);
  const arabic = visual.map((lines) => {
    const shows = lines.map((line, at) => {
      const codes = line.map((glyph) => hex4(glyphs.indexOf(glyph) + 1)).join('');
      return `1 0 0 1 60 ${String(720 - at * 40)} Tm <${codes}> Tj`;
    });
    const content = pdf.add('', Buffer.from(`BT /F 18 Tf ${shows.join('\n')} ET`));
    return pdf.add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${content} /Resources << /Font << /F ${font} >> >> >>`,
    );
  });
  pdf.setPages(arabic);
  const [third = '', fourth = ''] = arabic;

  const link = (y: number, entries: string) =>
    `<< /Type /Annot /Subtype /Link /F 4 /Border [0 0 0] /Rect [100 ${String(y)} 300 ${String(y + 24)}] ${entries} >>`;
  const action = (entries: string) => `/A << ${entries} >>`;
  pdf.set(
    links,
    `[${[
      link(600, `/Dest [${third} /XYZ 0 442 null]`),
      link(560, action(`/S /GoTo /D ${text('second')}`)),
      link(520, action('/S /URI /URI (https://example.com/a?b=1)')),
      link(480, action('/S /URI /URI (mailto:someone@example.com)')),
      // None of these is ever offered.
      link(440, action('/S /URI /URI (javascript:alert\\(1\\))')),
      link(400, action('/S /JavaScript /JS (app.alert\\(1\\))')),
      link(360, action('/S /Launch /F (calc.exe)')),
      link(320, action('/S /URI /URI (file:///C:/secret.txt)')),
      link(280, action('/S /GoToR /F (other.pdf) /D [0 /Fit]')),
    ].join(' ')}]`,
  );

  const [root, start, chapter, section, web] = Array.from({ length: 5 }, () => pdf.add(''));
  pdf.set(root ?? '', `<< /Type /Outlines /First ${start ?? ''} /Last ${web ?? ''} /Count 4 >>`);
  pdf.set(
    start ?? '',
    `<< /Title ${text('Introduction')} /Parent ${root ?? ''} /Next ${chapter ?? ''} /Dest [${first} /Fit] >>`,
  );
  pdf.set(
    chapter ?? '',
    `<< /Title ${text('الفصل الأول')} /Parent ${root ?? ''} /Prev ${start ?? ''} /Next ${web ?? ''} ` +
      `/First ${section ?? ''} /Last ${section ?? ''} /Count 1 /Dest [${third} /XYZ 0 442 null] >>`,
  );
  pdf.set(
    section ?? '',
    `<< /Title ${text('القسم الأول')} /Parent ${chapter ?? ''} /Dest [${fourth} /Fit] >>`,
  );
  pdf.set(
    web ?? '',
    `<< /Title ${text('On the web')} /Parent ${root ?? ''} /Prev ${chapter ?? ''} /A << /S /URI /URI (https://example.com/) >> >>`,
  );
  pdf.catalogue.push(
    `/Outlines ${root ?? ''}`,
    `/Dests << /second [${second} /Fit] >>`,
    `/Names << /Dests << /Names [${text('second')} [${second} /Fit]] >> >>`,
  );
  return pdf.build();
}
