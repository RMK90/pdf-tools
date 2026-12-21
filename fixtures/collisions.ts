import { PdfBuilder, text } from './builder.ts';

/**
 * Two documents that use the same names for different things: form fields, named destinations and
 * fonts for form text. They also cover the older ways to write a link.
 */
export function collisionPdf(which: 'first' | 'second'): Uint8Array<ArrayBuffer> {
  const isFirst = which === 'first';
  const pdf = new PdfBuilder();
  const annotations = pdf.add('');
  const front = pdf.addPage({
    text: [`The ${which} file, page 1`],
    entries: `/Annots ${annotations}`,
  });
  const back = pdf.addPage({ text: [`The ${which} file, page 2`] });

  let y = 700;
  const annotation = (subtype: string, entries: string) => {
    y -= 40;
    const rect = `/Rect [100 ${String(y)} 300 ${String(y + 24)}]`;
    return pdf.add(
      `<< /Type /Annot /Subtype /${subtype} /F 4 /P ${front} /StructParent 0 ${rect} ${entries} >>`,
    );
  };
  const value = text(`Value of the ${which} file`);
  const name = annotation('Widget', `/FT /Tx /T ${text('name')} /V ${value}`);
  // Exists only in the second file, and is the name that a careless rename would pick.
  const taken = isFirst
    ? []
    : [annotation('Widget', `/FT /Tx /T ${text('name_2')} /V ${value} /DA (0 g /F1 9 Tf)`)];
  const address = pdf.add('');
  const city = annotation('Widget', `/Parent ${address} /FT /Tx /T ${text('city')} /V ${value}`);
  pdf.set(address, `<< /T ${text('address')} /Kids [${city}] >>`);
  const signature = annotation('Widget', `/FT /Sig /T ${text('signature')} /V << /Type /Sig >>`);

  const popup = pdf.add('');
  const note = annotation('Text', `/Contents ${text(`Note of the ${which} file`)} /Popup ${popup}`);
  pdf.set(popup, `<< /Type /Annot /Subtype /Popup /Rect [300 0 400 90] /Parent ${note} >>`);

  const links = [
    `/Dest ${text('chapter')}`,
    '/A << /S /GoTo /D /old >>',
    '/A << /S /GoTo /D [1 /Fit] >>',
    '/Dest (nowhere)',
    '/A << /S /URI /URI (https://example.com/) >>',
  ].map((target) => annotation('Link', `/Border [0 0 0] ${target}`));
  const all = [name, ...taken, city, signature, note, popup, ...links];
  pdf.set(annotations, `[${all.join(' ')}]`);

  const outline = pdf.add('');
  const [closed, below] = [pdf.add(''), pdf.add('')];
  pdf.set(outline, `<< /Type /Outlines /First ${closed} /Last ${closed} /Count 1 >>`);
  pdf.set(
    closed,
    `<< /Title ${text(`Start of the ${which} file`)} /Parent ${outline} /First ${below} /Last ${below} ` +
      `/Count -1 /C [1 0 0] /F 2 /A << /S /GoTo /D [${front} /XYZ 0 700 0] >> >>`,
  );
  pdf.set(below, `<< /Title ${text('Chapter')} /Parent ${closed} /Dest ${text('chapter')} >>`);

  const font = pdf.add(
    `<< /Type /Font /Subtype /Type1 /BaseFont /${isFirst ? 'Helvetica' : 'Times-Roman'} >>`,
  );
  const fields = [name, ...taken, address, signature];
  // "nowhere" exists in the first file only, so the link of the second must stay without a target.
  const names = isFirst
    ? `${text('chapter')} [${back} /Fit] (nowhere) << /D [${back} /Fit] >>`
    : `${text('chapter')} [${back} /Fit]`;
  pdf.catalogue.push(
    `/Outlines ${outline}`,
    `/Names << /Dests << /Kids [<< /Names [${names}] >>] >> >>`,
    `/Dests << /old [${front} /Fit] >>`,
    `/AcroForm << /Fields [${fields.join(' ')}] /DR << /Font << /F1 ${font} >> >> /DA (/F1 12 Tf 0 g) /Q 1 >>`,
  );
  if (!isFirst) pdf.catalogue.push('/PageLabels << /Nums [0 << /S /D /P (B-) /St 5 >>] >>');
  pdf.setInfo({ Title: `Title of the ${which} file`, Author: 'Fixture generator' });
  return pdf.build();
}
