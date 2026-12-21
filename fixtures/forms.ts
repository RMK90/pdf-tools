import { PdfBuilder, text } from './builder.ts';

const RADIO = 1 << 15;
const COMBO = 1 << 17;

/** One page with a form field of every type. */
export function formPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const annotations: string[] = [];
  const fields: string[] = [];
  const style = '/DA (/Helv 12 Tf 0 g)';
  let y = 700;

  const widget = (entries: string) => {
    y -= 40;
    const rect = `/Rect [100 ${String(y)} 300 ${String(y + 24)}]`;
    const ref = pdf.add(`<< /Type /Annot /Subtype /Widget /F 4 ${rect} ${entries} >>`);
    annotations.push(ref);
    return ref;
  };
  const field = (entries: string) => {
    fields.push(widget(entries));
  };
  const drawing = (content: string) =>
    pdf.add('/Type /XObject /Subtype /Form /BBox [0 0 200 24]', Buffer.from(content));
  const on = drawing('0 0 24 24 re f');
  const off = drawing('0 0 24 24 re S');
  const states = (name: string) => `/AP << /N << /${name} ${on} /Off ${off} >> >>`;
  const options = (...names: string[]) => `/Opt [${names.map(text).join(' ')}]`;

  field(`/FT /Tx /T ${text('name')} /V ${text('Sample value')} ${style}`);
  field(`/FT /Tx /T ${text('الاسم')} /V ${text('قيمة')} ${style}`);
  field(`/FT /Btn /T ${text('agree')} /V /Yes /AS /Yes ${states('Yes')}`);

  // Radio buttons are separate widgets below one field.
  const group = pdf.add('');
  const choices = ['Small', 'Large'].map((name) =>
    widget(`/Parent ${group} /AS /${name === 'Small' ? name : 'Off'} ${states(name)}`),
  );
  pdf.set(
    group,
    `<< /FT /Btn /Ff ${String(RADIO)} /T ${text('size')} /V /Small /Kids [${choices.join(' ')}] >>`,
  );
  fields.push(group);

  field(
    `/FT /Ch /Ff ${String(COMBO)} /T ${text('country')} ${options('Oman', 'Qatar')} /V ${text('Oman')} ${style}`,
  );
  field(`/FT /Ch /T ${text('colours')} ${options('Red', 'Blue')} /V ${text('Blue')} ${style}`);
  field(`/FT /Sig /T ${text('signature')}`);

  pdf.addPage({ text: ['Form page 1'], entries: `/Annots [${annotations.join(' ')}]` });
  pdf.catalogue.push(
    `/AcroForm << /Fields [${fields.join(' ')}] /DR << /Font << /Helv ${pdf.font} >> >> ${style} >>`,
  );
  return pdf.build();
}
