import { PdfBuilder } from './builder.ts';

const xmp = (inside: string) =>
  Buffer.from(
    '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/">' +
      '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" ' +
      'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">' +
      `${inside}</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`,
  );

/**
 * What a document says about itself, in every place where it can say it: the list of properties, the
 * XML part of the file, of a page and of a picture, and the private notes of the program that made it.
 */
export function propertiesPdf(
  kind: 'list' | 'xmp',
  { isPacked = false } = {},
): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const about = pdf.add(
    '/Type /Metadata /Subtype /XML',
    xmp(
      '<dc:title><rdf:Alt><rdf:li xml:lang="x-default">Ideas &amp; plans</rdf:li></rdf:Alt></dc:title>' +
        '<dc:creator><rdf:Seq><rdf:li>Ann Example</rdf:li><rdf:li>Bo Example</rdf:li></rdf:Seq></dc:creator>' +
        '<dc:description><rdf:Alt><rdf:li xml:lang="x-default">A description</rdf:li></rdf:Alt></dc:description>' +
        '<pdf:Keywords>alpha, beta</pdf:Keywords>',
    ),
  );
  const camera = pdf.add('/Type /Metadata /Subtype /XML', xmp('<dc:source>Camera 7</dc:source>'));
  const picture = pdf.add(
    `/Type /XObject /Subtype /Image /Width 1 /Height 1 /BitsPerComponent 8 /ColorSpace /DeviceGray /Metadata ${camera}`,
    Buffer.from([128]),
  );
  pdf.addPage({
    text: ['A page with properties'],
    images: `/Im ${picture}`,
    content: 'q 100 0 0 100 50 400 cm /Im Do Q',
    entries: `/Metadata ${camera} /PieceInfo << /Example << /Private (note) >> >>`,
  });
  pdf.catalogue.push(`/Metadata ${about}`);
  if (kind === 'list') {
    pdf.setInfo({
      Title: 'Quarterly report',
      Author: 'Ann Example',
      Keywords: 'one, two',
      Creator: 'Example Writer',
      CreationDate: 'D:20200102030405Z',
    });
  }
  return isPacked ? pdf.buildPacked() : pdf.build();
}
