import type { PageShape } from '@pdf-tools/ui';

const [LEAST, MOST] = [3, 14_400];
const side = (length: number) => String(Number(Math.min(Math.max(length, LEAST), MOST).toFixed(3)));

/** A file with one empty page of this size, in points. It is opened like any other whose pages are added. */
export function blankPage({ width, height }: PageShape): File {
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${side(width)} ${side(height)}]/Resources<<>>>>`,
  ];
  let text = '%PDF-1.7\n';
  const places = objects.map((object, index) => {
    const at = text.length;
    text += `${String(index + 1)} 0 obj${object}endobj\n`;
    return `${String(at).padStart(10, '0')} 00000 n \n`;
  });
  const table = text.length;
  text += `xref\n0 4\n0000000000 65535 f \n${places.join('')}`;
  text += `trailer<</Size 4/Root 1 0 R>>\nstartxref\n${String(table)}\n%%EOF\n`;
  return new File([text], 'blank.pdf', { type: 'application/pdf' });
}
