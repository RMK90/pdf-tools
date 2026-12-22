import { PdfBuilder, text } from './builder.ts';

const RADIO = 1 << 15;

/**
 * Three pages whose form, links, bookmarks and labels cross from page to page, to test what stays
 * when only some pages are kept. The radio field "size" has a widget on page 1 and on page 2.
 */
export function formPagesPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const style = '/DA (/Helv 12 Tf 0 g)';
  const pages = [pdf.add(''), pdf.add(''), pdf.add('')];
  const [first = '', second = '', third = ''] = pages;
  const rect = (y: number) => `/Rect [100 ${String(y)} 300 ${String(y + 24)}]`;
  const annotation = (page: string, y: number, entries: string) =>
    pdf.add(`<< /Type /Annot /F 4 /P ${page} ${rect(y)} ${entries} >>`);
  const drawing = (content: string) =>
    pdf.add('/Type /XObject /Subtype /Form /BBox [0 0 24 24]', Buffer.from(content));
  const on = drawing('0 0 24 24 re f');
  const off = drawing('0 0 24 24 re S');
  const states = (name: string) => `/AP << /N << /${name} ${on} /Off ${off} >> >>`;

  const agree = annotation(
    first,
    700,
    `/Subtype /Widget /FT /Btn /T ${text('agree')} /V /Yes /AS /Yes ${states('Yes')}`,
  );
  const size = pdf.add('');
  const small = annotation(
    first,
    650,
    `/Subtype /Widget /Parent ${size} /AS /Small ${states('Small')}`,
  );
  const large = annotation(
    second,
    650,
    `/Subtype /Widget /Parent ${size} /AS /Off ${states('Large')}`,
  );
  pdf.set(
    size,
    `<< /FT /Btn /Ff ${String(RADIO)} /T ${text('size')} /V /Small /Kids [${small} ${large}] >>`,
  );
  const name = annotation(second, 600, `/Subtype /Widget /FT /Tx /T ${text('name')} ${style}`);
  const notes = annotation(third, 600, `/Subtype /Widget /FT /Tx /T ${text('notes')} ${style}`);
  const toThird = annotation(first, 550, `/Subtype /Link /Border [0 0 0] /Dest [${third} /Fit]`);
  const toSecond = annotation(
    third,
    550,
    `/Subtype /Link /Border [0 0 0] /A << /S /GoTo /D ${text('second')} >>`,
  );
  const outside = annotation(
    second,
    550,
    '/Subtype /Link /Border [0 0 0] /A << /S /URI /URI (https://example.com/) >>',
  );

  const annots = [
    [agree, small, toThird],
    [large, name, outside],
    [notes, toSecond],
  ];
  for (const [index, page] of pages.entries()) {
    const content = pdf.add(
      '',
      Buffer.from(`BT /F 11 Tf 50 780 Td (Form page ${String(index + 1)}) Tj ET`),
    );
    pdf.set(
      page,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${content} ` +
        `/Resources << /Font << /F ${pdf.font} >> >> /Annots [${(annots[index] ?? []).join(' ')}] >>`,
    );
  }
  pdf.setPages(pages);

  const root = pdf.add('');
  const group = pdf.add('');
  const toPage2 = pdf.add('');
  const toPage3 = pdf.add('');
  pdf.set(root, `<< /Type /Outlines /First ${group} /Last ${toPage3} /Count 3 >>`);
  pdf.set(
    group,
    `<< /Title ${text('Group')} /Parent ${root} /Next ${toPage3} /First ${toPage2} /Last ${toPage2} /Count 1 >>`,
  );
  pdf.set(toPage2, `<< /Title ${text('Page 2')} /Parent ${group} /Dest [${second} /Fit] >>`);
  pdf.set(
    toPage3,
    `<< /Title ${text('Page 3')} /Parent ${root} /Prev ${group} /Dest [${third} /Fit] >>`,
  );

  pdf.catalogue.push(
    `/Outlines ${root}`,
    '/PageLabels << /Nums [0 << /S /D /P (X-) /St 5 >>] >>',
    `/Names << /Dests << /Names [${text('second')} [${second} /Fit]] >> >>`,
    `/AcroForm << /Fields [${agree} ${size} ${name} ${notes}] /DR << /Font << /Helv ${pdf.font} >> >> ${style} >>`,
  );
  return pdf.build();
}
