import { PdfBuilder, text } from './builder.ts';

/**
 * A form as large as the largest among the public files, which has 450 fields on 12 pages: two columns on each
 * page, for words and to tick (docs/TESTING.md, "The main way with a real file").
 */
export const LONG_FORM = { pages: 12, fields: 38 } as const;

export function longFormPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const drawing = (content: string) =>
    pdf.add('/Type /XObject /Subtype /Form /BBox [0 0 20 20]', Buffer.from(content));
  const states = `/AP << /N << /Yes ${drawing('0 0 20 20 re f')} /Off ${drawing('0 0 20 20 re S')} >> >>`;
  const fields: string[] = [];
  for (let page = 1; page <= LONG_FORM.pages; page++) {
    const own = Array.from({ length: LONG_FORM.fields }, (_, at) => {
      const name = text(`page ${String(page)} field ${String(at + 1)}`);
      const left = at % 2 === 0 ? 72 : 320;
      const top = 720 - Math.floor(at / 2) * 34;
      const isTick = at % 3 === 2;
      return pdf.add(
        `<< /Type /Annot /Subtype /Widget /F 4 /T ${name} ` +
          (isTick
            ? `/Rect [${String(left)} ${String(top - 20)} ${String(left + 20)} ${String(top)}] /FT /Btn /V /Off /AS /Off ${states} >>`
            : `/Rect [${String(left)} ${String(top - 24)} ${String(left + 220)} ${String(top)}] /FT /Tx /DA (/Helv 12 Tf 0 g) >>`),
      );
    });
    fields.push(...own);
    pdf.addPage({
      text: [`Form page ${String(page)}`, 'Please answer every question on this page.'],
      entries: `/Annots [${own.join(' ')}]`,
    });
  }
  pdf.catalogue.push(
    `/AcroForm << /Fields [${fields.join(' ')}] /DR << /Font << /Helv ${pdf.font} >> >> >>`,
  );
  return pdf.build();
}
