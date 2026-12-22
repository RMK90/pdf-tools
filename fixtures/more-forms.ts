import { PdfBuilder, text } from './builder.ts';

const flag = (bit: number) => 1 << (bit - 1);

/**
 * The parts of forms that "forms" does not have: several lines, a limit, a value that others need,
 * a choice of many, a field shown twice, one that may not be changed, and a page that is turned.
 */
export function detailedFormPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const fields: string[] = [];
  const annotations: string[] = [];
  const widget = (rect: string, entries: string) => {
    const ref = pdf.add(`<< /Type /Annot /Subtype /Widget /F 4 /Rect [${rect}] ${entries} >>`);
    annotations.push(ref);
    return ref;
  };
  const style = '/DA (/Helv 12 Tf 0 0 1 rg)';
  const field = (rect: string, entries: string) => {
    fields.push(widget(rect, entries));
  };
  field('100 640 300 720', `/FT /Tx /Ff ${String(flag(13))} /T ${text('notes')} ${style}`);
  field('100 600 300 624', `/FT /Tx /MaxLen 5 /T ${text('code')} ${style}`);
  field(
    '100 560 300 584',
    `/FT /Tx /Ff ${String(flag(2))} /T ${text('email')} /TU ${text('Your address')} ${style}`,
  );
  field(
    '100 480 300 540',
    `/FT /Ch /Ff ${String(flag(22))} /T ${text('days')} /Opt [[${text('mo')} ${text('Monday')}] [${text('tu')} ${text('الثلاثاء')}] [${text('we')} ${text('Wednesday')}]] ${style}`,
  );
  const twice = pdf.add('');
  const copies = ['100 440 300 464', '320 440 520 464'].map((rect) =>
    widget(rect, `/Parent ${twice} ${style}`),
  );
  pdf.set(twice, `<< /FT /Tx /T ${text('city')} /Kids [${copies.join(' ')}] >>`);
  fields.push(twice);
  field(
    '100 400 300 424',
    `/FT /Tx /Ff ${String(flag(1))} /T ${text('fixed')} /V ${text('Do not change')} ${style}`,
  );
  field('100 360 300 384', `/FT /Tx /T ${text('hidden')} /F 2 ${style}`.replace('/F 4 ', ''));

  pdf.addPage({
    text: ['Detailed form'],
    entries: `/Rotate 90 /Annots [${annotations.join(' ')}]`,
  });
  pdf.catalogue.push(
    `/AcroForm << /NeedAppearances true /Fields [${fields.join(' ')}] /DR << /Font << /Helv ${pdf.font} >> >> >>`,
  );
  return pdf.build();
}

/** A form made with the XML forms architecture: beside ordinary fields, or instead of them. */
export function xfaFormPdf(kind: 'with-fields' | 'only'): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const template = pdf.add('', Buffer.from('<xdp:xdp xmlns:xdp="http://ns.example/xdp/"/>'));
  const field = pdf.add(
    `<< /Type /Annot /Subtype /Widget /F 4 /Rect [100 640 300 664] /FT /Tx /T ${text('name')} /DA (/Helv 12 Tf 0 g) >>`,
  );
  const isMixed = kind === 'with-fields';
  pdf.addPage({
    text: [isMixed ? 'A form of both kinds' : 'Please wait...'],
    entries: isMixed ? `/Annots [${field}]` : '',
  });
  pdf.catalogue.push(
    `/AcroForm << /XFA ${template} /Fields [${isMixed ? field : ''}] /DR << /Font << /Helv ${pdf.font} >> >> >>`,
  );
  return pdf.build();
}
