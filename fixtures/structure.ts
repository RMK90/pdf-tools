import { PdfBuilder, text } from './builder.ts';

/** Four pages with everything that lives around the page content. */
export function structurePdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  // Annotations name their target pages, so they are filled in once the pages exist.
  const links = pdf.add('');
  const notes = pdf.add('');
  const page = (number: number, entries = '') =>
    pdf.addPage({ text: [`Structure page ${String(number)}`], entries });
  const first = page(1, `/Annots ${links}`);
  const second = page(2, `/Annots ${notes}`);
  const third = page(3);
  const fourth = page(4);

  const annotations = (items: readonly (readonly [string, string])[]) => {
    const written = items.map(([subtype, entries], index) => {
      const top = 630 - index * 50;
      const rect = `/Rect [100 ${String(top - 30)} 300 ${String(top)}]`;
      return `<< /Type /Annot /Subtype /${subtype} /F 4 ${rect} ${entries} >>`;
    });
    return `[${written.join(' ')}]`;
  };
  pdf.set(
    links,
    annotations([
      ['Link', `/Border [0 0 0] /Dest [${third} /Fit]`],
      ['Link', `/Border [0 0 0] /Dest ${text('last')}`],
      ['Link', '/Border [0 0 0] /A << /S /URI /URI (https://example.com/) >>'],
    ]),
  );
  pdf.set(
    notes,
    annotations([
      ['Text', `/Contents ${text('A note')}`],
      ['Highlight', '/C [1 1 0] /QuadPoints [100 580 300 580 100 550 300 550]'],
      ['Square', '/C [1 0 0]'],
      ['FreeText', `/Contents ${text('Free text')} /DA (/Helv 12 Tf 0 g)`],
      ['Ink', '/C [0 0 1] /InkList [[100 400 200 425 300 400]]'],
    ]),
  );

  // Bookmarks point at each other in every direction.
  const root = pdf.add('');
  const chapter1 = pdf.add('');
  const section = pdf.add('');
  const detail = pdf.add('');
  const chapter2 = pdf.add('');
  const bookmark = (title: string, target: string, entries: string) =>
    `<< /Title ${text(title)} /Dest [${target} /Fit] ${entries} >>`;
  const children = (from: string, to: string, count: number) =>
    `/First ${from} /Last ${to} /Count ${String(count)}`;
  pdf.set(root, `<< /Type /Outlines ${children(chapter1, chapter2, 4)} >>`);
  pdf.set(
    chapter1,
    bookmark(
      'Chapter 1',
      first,
      `/Parent ${root} /Next ${chapter2} ${children(section, section, 2)}`,
    ),
  );
  pdf.set(
    section,
    bookmark('Section 1.1', second, `/Parent ${chapter1} ${children(detail, detail, 1)}`),
  );
  pdf.set(detail, bookmark('Detail 1.1.1', third, `/Parent ${section}`));
  pdf.set(chapter2, bookmark('الفصل الثاني', fourth, `/Parent ${root} /Prev ${chapter1}`));

  const attachment = pdf.add('/Type /EmbeddedFile', Buffer.from('Attached text'));
  const file = pdf.add(
    `<< /Type /Filespec /F (notes.txt) /UF ${text('notes.txt')} /EF << /F ${attachment} >> >>`,
  );
  pdf.catalogue.push(
    `/Outlines ${root}`,
    '/PageLabels << /Nums [0 << /S /r >> 2 << /S /D >>] >>',
    `/Names << /Dests << /Names [${text('last')} [${fourth} /Fit]] >> ` +
      `/EmbeddedFiles << /Names [(notes.txt) ${file}] >> >>`,
  );
  pdf.setInfo({
    Title: 'Structure sample',
    Author: 'Fixture generator',
    Producer: 'fixtures/structure.ts',
    CreationDate: 'D:20200102030405Z',
    ModDate: 'D:20210102030405Z',
  });
  return pdf.build();
}
