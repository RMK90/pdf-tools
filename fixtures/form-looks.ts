import { PdfBuilder, text } from './builder.ts';

const flag = (bit: number) => 1 << (bit - 1);
const [MULTILINE, SECRET, COMBO, EDIT, MULTIPLE, COMB] = [13, 14, 18, 19, 22, 25].map(flag) as [
  number,
  number,
  number,
  number,
  number,
  number,
];

/** What the code word of this form is, before anybody types. It is in the file four times, and drawn in plain letters. */
export const OLD_SECRET = 'Opensesame';

/**
 * Fields with a frame and a background, and in every style of frame. One is turned each way. Also a code word with
 * a value, one letter in each cell, and lists that store something else than they show.
 */
export function formLooksPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const fields: string[] = [];
  const annotations: string[] = [];
  const field = (name: string, rect: readonly number[], entries: string) => {
    const ref = pdf.add(
      `<< /Type /Annot /Subtype /Widget /F 4 /T ${text(name)} /Rect [${rect.join(' ')}] /DA (/Helv 12 Tf 0 g) ${entries} >>`,
    );
    fields.push(ref);
    annotations.push(ref);
  };
  const colours = '/BC [0.8 0 0] /BG [1 1 0.6]';
  const frames = {
    solid: '/BS << /W 1 /S /S >>',
    dashed: '/BS << /W 2 /S /D /D [6 4] >>',
    beveled: '/BS << /W 2 /S /B >>',
    inset: '/BS << /W 2 /S /I >>',
    underline: '/BS << /W 2 /S /U >>',
    older: '/Border [0 0 3]',
  };
  const countries = `[${[
    ['OM', 'Oman'],
    ['QA', 'قطر'],
    ['ZA', 'South Africa'],
  ]
    .map(([value = '', label = '']) => `[${text(value)} ${text(label)}]`)
    .join(' ')}]`;

  let y = 720;
  for (const [style, frame] of Object.entries(frames)) {
    field(style, [50, y, 250, y + 30], `/FT /Tx /MK << ${colours} >> ${frame}`);
    field(
      `${style} list`,
      [300, y, 500, y + 30],
      `/FT /Ch /Ff ${String(COMBO)} /Opt ${countries} /V ${text('OM')} /MK << ${colours} >> ${frame}`,
    );
    y -= 40;
  }
  for (const [at, turn] of [90, 180, 270].entries()) {
    const [x, wide, high] = [50 + at * 160, turn === 180 ? 140 : 30, turn === 180 ? 30 : 140];
    field(
      `turned ${String(turn)}`,
      [x, 350, x + wide, 350 + high],
      `/FT /Tx /MK << /R ${String(turn)} ${colours} >> ${frames.solid}`,
    );
  }
  const box = `/MK << ${colours} >> ${frames.solid}`;
  const secret = text(OLD_SECRET);
  const drawn = pdf.add(
    `/Type /XObject /Subtype /Form /BBox [0 0 200 30] /Resources << /Font << /Helv ${pdf.font} >> >>`,
    Buffer.from(`/Tx BMC q BT /Helv 12 Tf 4 10 Td (${OLD_SECRET}) Tj ET Q EMC`),
  );
  field(
    'code word',
    [50, 290, 250, 320],
    `/FT /Tx /Ff ${String(SECRET)} /V ${secret} /DV ${secret} /RV ${secret} /AP << /N ${drawn} >> ${box}`,
  );
  field('cells', [300, 290, 500, 320], `/FT /Tx /Ff ${String(COMB)} /MaxLen 8 ${box}`);
  field(
    'own country',
    [50, 250, 250, 280],
    `/FT /Ch /Ff ${String(COMBO | EDIT)} /Opt ${countries} /V ${text('Peru')} ${box}`,
  );
  field(
    'several',
    [300, 210, 500, 280],
    `/FT /Ch /Ff ${String(MULTIPLE)} /Opt ${countries} ${box}`,
  );
  field('lines', [50, 170, 250, 240], `/FT /Tx /Ff ${String(MULTILINE)} ${box}`);
  // For several lines, and only as high as one.
  field('low lines', [50, 90, 250, 102], `/FT /Tx /Ff ${String(MULTILINE)}`);
  // One field of two places, and a place without a frame.
  const twice = pdf.add('');
  const places = [
    [50, box],
    [300, ''],
  ].map(([x, entries]) => {
    const ref = pdf.add(
      `<< /Type /Annot /Subtype /Widget /F 4 /Parent ${twice} /Rect [${String(x)} 120 ${String(Number(x) + 200)} 150] /DA (/Helv 12 Tf 0 g) ${String(entries)} >>`,
    );
    annotations.push(ref);
    return ref;
  });
  pdf.set(
    twice,
    `<< /FT /Ch /Ff ${String(COMBO)} /T ${text('twice')} /Opt ${countries} /Kids [${places.join(' ')}] >>`,
  );
  fields.push(twice);

  pdf.addPage({ text: ['Frames of fields'], entries: `/Annots [${annotations.join(' ')}]` });
  pdf.catalogue.push(
    `/AcroForm << /Fields [${fields.join(' ')}] /DR << /Font << /Helv ${pdf.font} >> >> >>`,
  );
  return pdf.build();
}
